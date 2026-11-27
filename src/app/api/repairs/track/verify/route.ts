import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, mutateSandboxDb } from "@/lib/db";
import {
  hashOtpCode,
  hashPhone,
  hashTrackingToken,
  normalizeIndianPhone,
  timingSafeEqualHex,
} from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { createScopedAccessToken } from "@/lib/security/session";

const verifyOtpSchema = z.object({
  trackingToken: z.string().min(8).max(64),
  phone: z.string().regex(/^(?:\+91|91)?[6-9]\d{9}$/),
  otpCode: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`repair_otp_verify:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = verifyOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid tracking token, phone, or 6-digit OTP." }, { status: 400 });
  }

  const tokenHash = hashTrackingToken(parsed.data.trackingToken);
  const normalizedPhone = normalizeIndianPhone(parsed.data.phone);
  const phoneHash = hashPhone(normalizedPhone);

  const result = mutateSandboxDb((db) => {
    const booking = db.repair_bookings.find(
      (r) =>
        r.tracking_token_hash === tokenHash &&
        normalizeIndianPhone(r.customer_phone) === normalizedPhone
    );
    if (!booking) {
      return { ok: false as const, status: 401, error: "Invalid tracking token or mobile number." };
    }

    const challenge = db.otp_challenges.find(
      (c) => c.scope === "repair_track" && c.target_ref === booking.id && c.phone_hash === phoneHash
    );
    if (!challenge) {
      return { ok: false as const, status: 401, error: "No active OTP challenge found. Request a new OTP." };
    }
    if (challenge.verified_at) {
      return { ok: false as const, status: 401, error: "OTP already used. Request a new OTP." };
    }
    if (new Date(challenge.expires_at).getTime() < Date.now()) {
      return { ok: false as const, status: 401, error: "OTP expired. Please request a new OTP." };
    }
    if (challenge.attempts >= challenge.max_attempts) {
      return { ok: false as const, status: 429, error: "Maximum OTP attempts exceeded. Request a new OTP." };
    }

    const submittedHash = hashOtpCode(parsed.data.otpCode, booking.id);
    if (!timingSafeEqualHex(submittedHash, challenge.code_hash)) {
      challenge.attempts += 1;
      return { ok: false as const, status: 401, error: "Incorrect OTP code." };
    }

    challenge.verified_at = new Date().toISOString();
    appendAuditLog(db, {
      actor_id: booking.customer_id,
      actor_role: "customer",
      action: "repair.otp_verified",
      entity_type: "repair_booking",
      entity_id: booking.id,
      ip_address: ip,
      metadata: {},
    });

    const repairAccessToken = createScopedAccessToken(
      "repair_track",
      booking.id,
      normalizedPhone,
      60 * 30
    );

    return {
      ok: true as const,
      repairAccessToken,
      booking: {
        ...booking,
        tracking_token_hash: undefined,
      },
    };
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    verified: true,
    repairAccessToken: result.repairAccessToken,
    booking: result.booking,
  });
}
