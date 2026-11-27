import { NextResponse } from "next/server";
import { reconcilePaymentWebhook } from "@/lib/payments/razorpay";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`webhook:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Webhook rate limit exceeded." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const headerEventId = request.headers.get("x-razorpay-event-id");

  const result = reconcilePaymentWebhook({
    rawBody,
    signature,
    headerEventId,
    ipAddress: ip,
  });

  return NextResponse.json(result, { status: result.httpStatus });
}
