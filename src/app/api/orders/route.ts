import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppMode } from "@/lib/config";
import { calculateOrderTotals } from "@/lib/commerce/pricing";
import { appendAuditLog, assertBackendReady, mutateSandboxDb, readSandboxDb } from "@/lib/db";
import { createGatewayOrder } from "@/lib/payments/razorpay";
import { normalizeIndianPhone, sha256Hex } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { createScopedAccessToken, getAdminSessionFromRequest } from "@/lib/security/session";
import type { Order, OrderItem } from "@/lib/types";

const createOrderSchema = z.object({
  customer_name: z.string().min(2).max(120),
  customer_phone: z.string().regex(/^(?:\+91|91)?[6-9]\d{9}$/, "Invalid Indian mobile number"),
  customer_email: z.string().email().optional().or(z.literal("")),
  shipping_address: z.object({
    line1: z.string().min(4).max(200),
    line2: z.string().max(160).optional(),
    city: z.string().min(2).max(80),
    state: z.string().min(2).max(80),
    pincode: z.string().regex(/^\d{6}$/, "Invalid 6-digit Indian PIN code"),
  }),
  marketing_consent: z.boolean().default(false),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        quantity: z.number().int().min(1).max(10),
      })
    )
    .min(1)
    .max(20),
});

export async function GET(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required to list orders." }, { status: 401 });
  }
  const db = readSandboxDb();
  return NextResponse.json({ orders: db.orders });
}

export async function POST(request: Request) {
  try {
    assertBackendReady();
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Service unavailable" },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`order_create:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many checkout attempts. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const db = readSandboxDb();

  // Resolve products strictly from database — NEVER trust client-submitted prices!
  const calcItems = [];
  for (const reqItem of input.items) {
    const product = db.products.find((p) => p.id === reqItem.product_id && p.is_published);
    if (!product) {
      return NextResponse.json(
        { error: `Product not found or unavailable: ${reqItem.product_id}` },
        { status: 404 }
      );
    }
    if (reqItem.quantity > product.stock_qty) {
      return NextResponse.json(
        { error: `Insufficient stock for ${product.sku}. Available: ${product.stock_qty}` },
        { status: 409 }
      );
    }
    calcItems.push({ product, quantity: reqItem.quantity });
  }

  const totals = calculateOrderTotals(
    calcItems,
    input.shipping_address.state,
    input.shipping_address.pincode
  );

  const normalizedPhone = normalizeIndianPhone(input.customer_phone);
  const orderId = crypto.randomUUID();
  const orderNumber = `REHA-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const accessToken = createScopedAccessToken("order_view", orderId, normalizedPhone, 60 * 60 * 24);
  const nowIso = new Date().toISOString();

  const orderItems: OrderItem[] = totals.lines.map((line) => ({
    id: crypto.randomUUID(),
    order_id: orderId,
    product_id: line.product_id,
    sku: line.sku,
    product_name: line.product_name,
    unit_mrp_paise: line.unit_mrp_paise,
    unit_price_paise: line.unit_price_paise,
    gst_rate_pct: line.gst_rate_pct,
    quantity: line.quantity,
    line_total_paise: line.line_total_paise,
  }));

  const draftOrder: Order = {
    id: orderId,
    order_number: orderNumber,
    customer_id: null,
    auth_user_id: null,
    customer_name: input.customer_name.trim(),
    customer_phone: normalizedPhone,
    customer_email: input.customer_email?.trim() || null,
    shipping_address: input.shipping_address,
    currency: "INR",
    subtotal_paise: totals.subtotal_paise,
    discount_paise: totals.discount_paise,
    shipping_paise: totals.shipping_paise,
    tax_paise: totals.tax_paise,
    total_paise: totals.total_paise,
    status: "pending_payment",
    payment_status: "pending",
    payment_gateway: "razorpay",
    gateway_order_id: null,
    gateway_payment_id: null,
    is_sandbox: getAppMode() === "sandbox",
    access_token_hash: sha256Hex(accessToken),
    items: orderItems,
    created_at: nowIso,
    updated_at: nowIso,
  };

  let gatewayResult: { gatewayOrderId: string; mode: "live_razorpay" | "sandbox_demo"; keyId: string | null };
  try {
    gatewayResult = await createGatewayOrder(draftOrder);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment gateway unavailable." },
      { status: 503 }
    );
  }

  draftOrder.gateway_order_id = gatewayResult.gatewayOrderId;

  mutateSandboxDb((store) => {
    // Upsert minimal customer record with explicit marketing consent flag
    let customer = store.customers.find((c) => c.phone === normalizedPhone);
    if (!customer) {
      customer = {
        id: crypto.randomUUID(),
        full_name: input.customer_name.trim(),
        phone: normalizedPhone,
        email: input.customer_email?.trim() || null,
        address_line: input.shipping_address.line1,
        city: input.shipping_address.city,
        state: input.shipping_address.state,
        pincode: input.shipping_address.pincode,
        marketing_consent: input.marketing_consent,
        marketing_consent_at: input.marketing_consent ? nowIso : null,
        deletion_requested_at: null,
        anonymized_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      store.customers.unshift(customer);
    } else if (input.marketing_consent && !customer.marketing_consent) {
      customer.marketing_consent = true;
      customer.marketing_consent_at = nowIso;
      customer.updated_at = nowIso;
    }

    draftOrder.customer_id = customer.id;
    store.orders.unshift(draftOrder);
    appendAuditLog(store, {
      actor_id: customer.id,
      actor_role: "customer",
      action: "order.create",
      entity_type: "order",
      entity_id: draftOrder.id,
      ip_address: ip,
      metadata: {
        order_number: draftOrder.order_number,
        total_paise: draftOrder.total_paise,
        payment_mode: gatewayResult.mode,
      },
    });
  });

  return NextResponse.json(
    {
      order: {
        ...draftOrder,
        access_token_hash: undefined,
      },
      orderAccessToken: accessToken,
      payment: {
        gateway: "razorpay",
        mode: gatewayResult.mode,
        gatewayOrderId: gatewayResult.gatewayOrderId,
        keyId: gatewayResult.keyId,
        amountPaise: draftOrder.total_paise,
        currency: "INR",
      },
      taxBreakdown: {
        taxable_subtotal_paise: totals.taxable_subtotal_paise,
        cgst_paise: totals.cgst_paise,
        sgst_paise: totals.sgst_paise,
        igst_paise: totals.igst_paise,
      },
    },
    { status: 201 }
  );
}
