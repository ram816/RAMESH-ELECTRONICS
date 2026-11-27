import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, mutateSandboxDb, readSandboxDb } from "@/lib/db";
import { getAdminSessionFromRequest, verifyScopedAccessToken } from "@/lib/security/session";
import { getClientIp } from "@/lib/security/rate-limit";

const updateOrderStatusSchema = z.object({
  status: z.enum([
    "pending_payment",
    "confirmed",
    "packed",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
  ]),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const admin = getAdminSessionFromRequest(request);
  const url = new URL(request.url);
  const accessToken =
    url.searchParams.get("accessToken") ||
    request.headers.get("x-order-access-token");

  const db = readSandboxDb();
  const order = db.orders.find((o) => o.id === id || o.order_number === id);

  // Enforce strict authorization: NEVER allow unauthenticated public lookup
  if (!admin) {
    if (!accessToken) {
      return NextResponse.json(
        { error: "Unauthorized: Order records require authentication or a verified order access token." },
        { status: 401 }
      );
    }
    const targetId = order?.id || id;
    const verified = verifyScopedAccessToken(accessToken, "order_view", targetId);
    if (!verified) {
      return NextResponse.json(
        { error: "Forbidden: Invalid or mismatched order access token." },
        { status: 403 }
      );
    }
  }

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const webhookEvents = db.webhook_events.filter((w) => w.order_id === order.id);

  return NextResponse.json({
    order: {
      ...order,
      access_token_hash: undefined,
    },
    webhookEvents: webhookEvents.map((w) => ({
      provider_event_id: w.provider_event_id,
      event_type: w.event_type,
      signature_verified: w.signature_verified,
      processing_status: w.processing_status,
      received_at: w.received_at,
    })),
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateOrderStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
  }

  const updated = mutateSandboxDb((db) => {
    const order = db.orders.find((o) => o.id === id);
    if (!order) return null;
    const prevStatus = order.status;
    order.status = parsed.data.status;
    order.updated_at = new Date().toISOString();
    appendAuditLog(db, {
      actor_id: admin.userId,
      actor_role: admin.role,
      action: "order.status_update",
      entity_type: "order",
      entity_id: order.id,
      ip_address: getClientIp(request),
      metadata: { from: prevStatus, to: order.status },
    });
    return order;
  });

  if (!updated) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  return NextResponse.json({ order: { ...updated, access_token_hash: undefined } });
}
