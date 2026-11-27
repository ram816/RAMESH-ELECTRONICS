import crypto from "node:crypto";
import { getAppMode, getRazorpayConfig } from "@/lib/config";
import { hmacSha256Hex, sha256Hex, timingSafeEqualHex } from "@/lib/security/crypto";
import { appendAuditLog, mutateSandboxDb } from "@/lib/db";
import type { Order } from "@/lib/types";

export interface RazorpayWebhookPayload {
  event: "payment.captured" | "payment.failed" | "order.paid" | string;
  event_id?: string;
  payload: {
    payment?: {
      entity?: {
        id: string;
        order_id: string;
        amount: number;
        currency: string;
        status: string;
        error_description?: string;
      };
    };
  };
}

export function computeRazorpayWebhookSignature(rawBody: string, secret: string): string {
  return hmacSha256Hex(rawBody, secret);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  receivedSignature: string | null | undefined,
  secret: string
): boolean {
  if (!rawBody || !receivedSignature || !secret) return false;
  const expected = computeRazorpayWebhookSignature(rawBody, secret);
  return timingSafeEqualHex(receivedSignature.trim(), expected);
}

export async function createGatewayOrder(order: Order): Promise<{
  gatewayOrderId: string;
  mode: "live_razorpay" | "sandbox_demo";
  keyId: string | null;
}> {
  const cfg = getRazorpayConfig();
  const appMode = getAppMode();

  if (cfg.isLiveConfigured) {
    const auth = Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: order.total_paise,
        currency: "INR",
        receipt: order.order_number,
        notes: {
          order_id: order.id,
          company: "RAMESH ELECTRONICS AND HOME APPLIANCES",
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Razorpay order creation failed (${response.status}): ${errText}`);
    }

    const data = (await response.json()) as { id: string };
    return {
      gatewayOrderId: data.id,
      mode: "live_razorpay",
      keyId: cfg.keyId,
    };
  }

  // Never silently fake live payments in production!
  if (appMode === "production") {
    throw new Error(
      "PAYMENT_GATEWAY_UNCONFIGURED: Live Razorpay credentials are required in production mode."
    );
  }

  return {
    gatewayOrderId: `order_sandbox_${crypto.randomBytes(8).toString("hex")}`,
    mode: "sandbox_demo",
    keyId: null,
  };
}

export interface WebhookReconciliationResult {
  httpStatus: number;
  status:
    | "processed"
    | "duplicate_ignored"
    | "rejected_signature"
    | "unmatched_order"
    | "amount_mismatch"
    | "ignored_event";
  message: string;
  orderId?: string;
  paymentStatus?: Order["payment_status"];
  orderStatus?: Order["status"];
}

/**
 * Server-side Razorpay webhook verification, idempotency, and order reconciliation.
 * - Verifies HMAC-SHA256 signature using timingSafeEqual
 * - Records every event ID in webhook_events for strict idempotency
 * - Verifies amount & currency match the DB order before marking paid
 * - Atomically decrements stock ONCE on verified payment.captured / order.paid
 * - Never stores card details or UPI PINs
 */
export function reconcilePaymentWebhook(params: {
  rawBody: string;
  signature: string | null;
  headerEventId?: string | null;
  ipAddress?: string | null;
}): WebhookReconciliationResult {
  const cfg = getRazorpayConfig();
  if (!cfg.webhookSecret) {
    return {
      httpStatus: 503,
      status: "rejected_signature",
      message: "Webhook secret is not configured on the server.",
    };
  }

  const sigValid = verifyRazorpayWebhookSignature(
    params.rawBody,
    params.signature,
    cfg.webhookSecret
  );
  const payloadHash = sha256Hex(params.rawBody);

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(params.rawBody) as RazorpayWebhookPayload;
  } catch {
    return {
      httpStatus: 400,
      status: "rejected_signature",
      message: "Malformed JSON webhook payload.",
    };
  }

  const eventId =
    params.headerEventId?.trim() ||
    parsed.event_id?.trim() ||
    `evt_${payloadHash.slice(0, 24)}`;

  if (!sigValid) {
    mutateSandboxDb((db) => {
      appendAuditLog(db, {
        actor_id: null,
        actor_role: "webhook:razorpay",
        action: "webhook.signature_rejected",
        entity_type: "webhook_event",
        entity_id: eventId,
        ip_address: params.ipAddress ?? null,
        metadata: { event: parsed.event, payload_sha256: payloadHash },
      });
    });

    return {
      httpStatus: 401,
      status: "rejected_signature",
      message: "Invalid webhook HMAC-SHA256 signature.",
    };
  }

  return mutateSandboxDb((db): WebhookReconciliationResult => {
    // 1. Idempotency check: has this provider event ID already been processed?
    const existing = db.webhook_events.find((e) => e.provider_event_id === eventId);
    if (existing) {
      appendAuditLog(db, {
        actor_id: null,
        actor_role: "webhook:razorpay",
        action: "webhook.duplicate_ignored",
        entity_type: "webhook_event",
        entity_id: eventId,
        ip_address: params.ipAddress ?? null,
        metadata: { original_order_id: existing.order_id, event: parsed.event },
      });
      const existingOrder = existing.order_id
        ? db.orders.find((o) => o.id === existing.order_id)
        : undefined;
      return {
        httpStatus: 200,
        status: "duplicate_ignored",
        message: "Duplicate webhook event already processed (idempotent no-op).",
        orderId: existing.order_id ?? undefined,
        paymentStatus: existingOrder?.payment_status,
        orderStatus: existingOrder?.status,
      };
    }

    const paymentEntity = parsed.payload?.payment?.entity;
    const gatewayOrderId = paymentEntity?.order_id;
    const gatewayPaymentId = paymentEntity?.id || null;

    if (!gatewayOrderId) {
      db.webhook_events.push({
        id: crypto.randomUUID(),
        provider: "razorpay",
        provider_event_id: eventId,
        event_type: parsed.event,
        order_id: null,
        signature_verified: true,
        payload_sha256: payloadHash,
        processing_status: "unmatched_order",
        notes: "Missing payment.entity.order_id",
        received_at: new Date().toISOString(),
      });
      return {
        httpStatus: 200,
        status: "ignored_event",
        message: "Webhook verified but no order_id found in event payload.",
      };
    }

    const order = db.orders.find((o) => o.gateway_order_id === gatewayOrderId);
    if (!order) {
      db.webhook_events.push({
        id: crypto.randomUUID(),
        provider: "razorpay",
        provider_event_id: eventId,
        event_type: parsed.event,
        order_id: null,
        signature_verified: true,
        payload_sha256: payloadHash,
        processing_status: "unmatched_order",
        notes: `No order matching gateway_order_id=${gatewayOrderId}`,
        received_at: new Date().toISOString(),
      });
      return {
        httpStatus: 404,
        status: "unmatched_order",
        message: "No order matched gateway_order_id.",
      };
    }

    const nowIso = new Date().toISOString();

    if (parsed.event === "payment.captured" || parsed.event === "order.paid") {
      // Verify exact INR amount reconciliation
      if (
        paymentEntity.currency !== "INR" ||
        Number(paymentEntity.amount) !== order.total_paise
      ) {
        appendAuditLog(db, {
          actor_id: null,
          actor_role: "webhook:razorpay",
          action: "webhook.amount_mismatch",
          entity_type: "order",
          entity_id: order.id,
          ip_address: params.ipAddress ?? null,
          metadata: {
            expected_paise: order.total_paise,
            received_paise: paymentEntity.amount,
            currency: paymentEntity.currency,
          },
        });
        return {
          httpStatus: 400,
          status: "amount_mismatch",
          message: "Payment amount or currency does not match server order total.",
          orderId: order.id,
        };
      }

      // Only decrement stock if transitioning from non-paid to paid
      const wasAlreadyPaid = order.payment_status === "paid";
      if (!wasAlreadyPaid) {
        for (const item of order.items) {
          const prod = db.products.find((p) => p.id === item.product_id);
          if (prod) {
            prod.stock_qty = Math.max(0, prod.stock_qty - item.quantity);
            prod.updated_at = nowIso;
          }
        }
        order.payment_status = "paid";
        order.status = "confirmed";
        order.gateway_payment_id = gatewayPaymentId;
        order.updated_at = nowIso;
      }

      db.webhook_events.push({
        id: crypto.randomUUID(),
        provider: "razorpay",
        provider_event_id: eventId,
        event_type: parsed.event,
        order_id: order.id,
        signature_verified: true,
        payload_sha256: payloadHash,
        processing_status: "processed",
        notes: wasAlreadyPaid ? "Order already paid; stock not decremented again" : "Order reconciled & stock decremented",
        received_at: nowIso,
      });

      appendAuditLog(db, {
        actor_id: null,
        actor_role: "webhook:razorpay",
        action: "order.payment_reconciled",
        entity_type: "order",
        entity_id: order.id,
        ip_address: params.ipAddress ?? null,
        metadata: {
          event_id: eventId,
          gateway_payment_id: gatewayPaymentId,
          amount_paise: order.total_paise,
          sandbox: order.is_sandbox,
        },
      });

      return {
        httpStatus: 200,
        status: "processed",
        message: "Signed payment success webhook verified and reconciled.",
        orderId: order.id,
        paymentStatus: order.payment_status,
        orderStatus: order.status,
      };
    }

    if (parsed.event === "payment.failed") {
      if (order.payment_status !== "paid") {
        order.payment_status = "failed";
        order.gateway_payment_id = gatewayPaymentId;
        order.updated_at = nowIso;
      }

      db.webhook_events.push({
        id: crypto.randomUUID(),
        provider: "razorpay",
        provider_event_id: eventId,
        event_type: parsed.event,
        order_id: order.id,
        signature_verified: true,
        payload_sha256: payloadHash,
        processing_status: "processed",
        notes: paymentEntity.error_description || "Payment failed at gateway",
        received_at: nowIso,
      });

      appendAuditLog(db, {
        actor_id: null,
        actor_role: "webhook:razorpay",
        action: "order.payment_failed",
        entity_type: "order",
        entity_id: order.id,
        ip_address: params.ipAddress ?? null,
        metadata: { event_id: eventId, reason: paymentEntity.error_description ?? null },
      });

      return {
        httpStatus: 200,
        status: "processed",
        message: "Signed payment failure webhook recorded.",
        orderId: order.id,
        paymentStatus: order.payment_status,
        orderStatus: order.status,
      };
    }

    db.webhook_events.push({
      id: crypto.randomUUID(),
      provider: "razorpay",
      provider_event_id: eventId,
      event_type: parsed.event,
      order_id: order.id,
      signature_verified: true,
      payload_sha256: payloadHash,
      processing_status: "processed",
      notes: "Unhandled event type logged",
      received_at: nowIso,
    });

    return {
      httpStatus: 200,
      status: "ignored_event",
      message: `Verified event ${parsed.event} logged.`,
      orderId: order.id,
      paymentStatus: order.payment_status,
      orderStatus: order.status,
    };
  });
}
