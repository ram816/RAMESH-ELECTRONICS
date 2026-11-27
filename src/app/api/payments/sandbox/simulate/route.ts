import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppMode, getRazorpayConfig } from "@/lib/config";
import { readSandboxDb } from "@/lib/db";
import {
  computeRazorpayWebhookSignature,
  reconcilePaymentWebhook,
} from "@/lib/payments/razorpay";
import { verifyScopedAccessToken } from "@/lib/security/session";
import { getClientIp } from "@/lib/security/rate-limit";

const simulateSchema = z.object({
  orderId: z.string().min(1),
  accessToken: z.string().min(1),
  outcome: z.enum(["captured", "failed", "duplicate_captured"]),
  eventId: z.string().min(3).max(80).optional(),
});

/**
 * SANDBOX-ONLY endpoint that builds a genuine Razorpay-format webhook payload,
 * signs it with HMAC-SHA256 using RAZORPAY_WEBHOOK_SECRET, and invokes the
 * exact same server-side reconcilePaymentWebhook pipeline.
 * Strictly disabled (403) in production mode.
 */
export async function POST(request: Request) {
  if (getAppMode() !== "sandbox") {
    return NextResponse.json(
      { error: "Sandbox payment simulator is permanently disabled in production mode." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = simulateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { orderId, accessToken, outcome, eventId } = parsed.data;
  const verified = verifyScopedAccessToken(accessToken, "order_view", orderId);
  if (!verified) {
    return NextResponse.json({ error: "Invalid order access token." }, { status: 403 });
  }

  const db = readSandboxDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order || !order.gateway_order_id) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const cfg = getRazorpayConfig();
  const effectiveEventId =
    eventId ||
    (outcome === "duplicate_captured"
      ? db.webhook_events.find((e) => e.order_id === order.id && e.event_type === "payment.captured")
          ?.provider_event_id || `evt_sandbox_dup_${order.id.slice(0, 8)}`
      : `evt_sandbox_${crypto.randomBytes(8).toString("hex")}`);

  const eventType = outcome === "failed" ? "payment.failed" : "payment.captured";
  const payload = {
    event: eventType,
    event_id: effectiveEventId,
    payload: {
      payment: {
        entity: {
          id: `pay_sandbox_${crypto.randomBytes(6).toString("hex")}`,
          order_id: order.gateway_order_id,
          amount: order.total_paise,
          currency: "INR",
          status: outcome === "failed" ? "failed" : "captured",
          error_description:
            outcome === "failed" ? "Sandbox simulated bank/UPI decline" : undefined,
        },
      },
    },
  };

  const rawBody = JSON.stringify(payload);
  const signature = computeRazorpayWebhookSignature(rawBody, cfg.webhookSecret);

  const reconciliation = reconcilePaymentWebhook({
    rawBody,
    signature,
    headerEventId: effectiveEventId,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json(
    {
      sandboxSimulated: true,
      eventId: effectiveEventId,
      signatureVerified: true,
      reconciliation,
    },
    { status: reconciliation.httpStatus }
  );
}
