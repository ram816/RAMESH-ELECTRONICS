import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, mutateSandboxDb, readSandboxDb } from "@/lib/db";
import { hashTrackingToken, normalizeIndianPhone } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { getAdminSessionFromRequest, verifyScopedAccessToken } from "@/lib/security/session";

const approveEstimateSchema = z.object({
  trackingToken: z.string().min(8),
  phone: z.string().regex(/^(?:\+91|91)?[6-9]\d{9}$/).optional(),
  repairAccessToken: z.string().min(10).optional(),
  decision: z.enum(["approve"]),
});

/**
 * Easy Repair Tracking (No OTP required per owner request):
 * Still protects customer privacy by requiring BOTH the random tracking token
 * AND the customer's registered mobile number (or an Admin session / verified token).
 */
export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`repair_track_get:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many tracking requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const url = new URL(request.url);
  const trackingToken = url.searchParams.get("token") || "";
  const phone = url.searchParams.get("phone") || "";
  const accessToken =
    url.searchParams.get("accessToken") || request.headers.get("x-repair-access-token");
  const admin = getAdminSessionFromRequest(request);

  if (!trackingToken) {
    return NextResponse.json({ error: "Tracking token is required." }, { status: 400 });
  }

  if (!admin && !phone && !accessToken) {
    return NextResponse.json(
      {
        error:
          "Unauthorized: Enter both your tracking token and registered mobile number to view your repair status.",
      },
      { status: 401 }
    );
  }

  const tokenHash = hashTrackingToken(trackingToken);
  const db = readSandboxDb();
  const booking = db.repair_bookings.find((r) => r.tracking_token_hash === tokenHash);

  if (!booking) {
    return NextResponse.json({ error: "Repair record not found." }, { status: 404 });
  }

  if (!admin) {
    let authorized = false;
    if (phone && normalizeIndianPhone(phone) === normalizeIndianPhone(booking.customer_phone)) {
      authorized = true;
    } else if (accessToken) {
      const verified = verifyScopedAccessToken(accessToken, "repair_track", booking.id);
      if (verified) authorized = true;
    }

    if (!authorized) {
      return NextResponse.json(
        { error: "Forbidden: Tracking token and registered mobile number do not match." },
        { status: 403 }
      );
    }
  }

  return NextResponse.json({
    booking: {
      ...booking,
      tracking_token_hash: undefined,
    },
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = approveEstimateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid approval request." }, { status: 400 });
  }

  const tokenHash = hashTrackingToken(parsed.data.trackingToken);
  const ip = getClientIp(request);

  const result = mutateSandboxDb((db) => {
    const booking = db.repair_bookings.find((r) => r.tracking_token_hash === tokenHash);
    if (!booking) {
      return { ok: false as const, status: 404, error: "Repair record not found." };
    }

    let authorized = false;
    if (
      parsed.data.phone &&
      normalizeIndianPhone(parsed.data.phone) === normalizeIndianPhone(booking.customer_phone)
    ) {
      authorized = true;
    } else if (parsed.data.repairAccessToken) {
      const verified = verifyScopedAccessToken(
        parsed.data.repairAccessToken,
        "repair_track",
        booking.id
      );
      if (verified) authorized = true;
    }

    if (!authorized) {
      return {
        ok: false as const,
        status: 403,
        error: "Registered mobile number verification required before approving quotation.",
      };
    }

    if (!booking.owner_approved_estimate_at || booking.estimate_total_paise === null) {
      return {
        ok: false as const,
        status: 400,
        error: "Owner quotation must be issued before customer approval.",
      };
    }

    const nowIso = new Date().toISOString();
    booking.customer_approved_estimate_at = nowIso;
    booking.status = "estimate_approved";
    booking.updated_at = nowIso;

    appendAuditLog(db, {
      actor_id: booking.customer_id,
      actor_role: "customer",
      action: "repair.customer_approved_estimate",
      entity_type: "repair_booking",
      entity_id: booking.id,
      ip_address: ip,
      metadata: { estimate_total_paise: booking.estimate_total_paise },
    });

    return {
      ok: true as const,
      booking: { ...booking, tracking_token_hash: undefined },
    };
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ booking: result.booking });
}
