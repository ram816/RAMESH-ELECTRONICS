import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppMode } from "@/lib/config";
import { appendAuditLog, mutateSandboxDb } from "@/lib/db";
import {
  generateOtpCode,
  hashOtpCode,
  hashPhone,
  hashTrackingToken,
  normalizeIndianPhone,
} from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const requestOtpSchema = z.object({
  trackingToken: z.string().min(8).max(64),
  phone: z.string().regex(/^(?:\+91|91)?[6-9]\d{9}$/, "Invalid Indian mobile number"),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`repair_otp:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many OTP requests. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = requestOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid tracking token and 10-digit Indian mobile number." },
      { status: 400 }
    );
  }

  const tokenHash = hashTrackingToken(parsed.data.trackingToken);
  const normalizedPhone = normalizeIndianPhone(parsed.data.phone);
  const phoneHash = hashPhone(normalizedPhone);

  let sandboxOtp: string | undefined;

  mutateSandboxDb((db) => {
    const booking = db.repair_bookings.find(
      (r) =>
        r.tracking_token_hash === tokenHash &&
        normalizeIndianPhone(r.customer_phone) === normalizedPhone
    );

    // Do NOT reveal whether a token or phone exists if mismatched (anti-enumeration)
    if (!booking) return;

    const code = generateOtpCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    // Remove previous pending OTPs for this repair booking
    db.otp_challenges = db.otp_challenges.filter(
      (c) => !(c.scope === "repair_track" && c.target_ref === booking.id)
    );

    db.otp_challenges.push({
      id: crypto.randomUUID(),
      scope: "repair_track",
      target_ref: booking.id,
      phone_hash: phoneHash,
      code_hash: hashOtpCode(code, booking.id),
      attempts: 0,
      max_attempts: 5,
      expires_at: expiresAt,
      verified_at: null,
      created_at: new Date().toISOString(),
    });

    appendAuditLog(db, {
      actor_id: booking.customer_id,
      actor_role: "customer",
      action: "repair.otp_issued",
      entity_type: "repair_booking",
      entity_id: booking.id,
      ip_address: ip,
      metadata: { delivery_mode: getAppMode() === "sandbox" ? "sandbox" : "sms_provider" },
    });

    if (getAppMode() === "sandbox") {
      sandboxOtp = code;
    }
  });

  // Never expose OTP in production! Only return sandboxOtpPreview when APP_MODE=sandbox.
  return NextResponse.json({
    sent: true,
    message:
      "If the tracking token and mobile number match our records, a 6-digit verification OTP has been dispatched.",
    ...(getAppMode() === "sandbox" && sandboxOtp
      ? {
          sandboxModeNotice:
            "SANDBOX MODE: SMS provider not configured; OTP preview shown below for sandbox testing only.",
          sandboxOtpPreview: sandboxOtp,
        }
      : {}),
  });
}
