import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, mutateSandboxDb } from "@/lib/db";
import { normalizeIndianPhone } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const deletionSchema = z.object({
  phone: z.string().regex(/^(?:\+91|91)?[6-9]\d{9}$/, "Invalid Indian mobile number"),
  email: z.string().email().optional().or(z.literal("")),
  reason: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`deletion_req:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = deletionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid mobile number." }, { status: 400 });
  }

  const normalizedPhone = normalizeIndianPhone(parsed.data.phone);
  const reqRecord = mutateSandboxDb((db) => {
    const item = {
      id: crypto.randomUUID(),
      customer_phone: normalizedPhone,
      customer_email: parsed.data.email?.trim() || null,
      reason: parsed.data.reason?.trim() || null,
      status: "pending" as const,
      requested_at: new Date().toISOString(),
      completed_at: null,
      handled_by: null,
    };
    db.data_deletion_requests.unshift(item);
    appendAuditLog(db, {
      actor_id: null,
      actor_role: "customer",
      action: "legal.data_deletion_requested",
      entity_type: "data_deletion_request",
      entity_id: item.id,
      ip_address: ip,
      metadata: { phone_last4: normalizedPhone.slice(-4) },
    });
    return item;
  });

  return NextResponse.json(
    {
      requestId: reqRecord.id,
      status: reqRecord.status,
      message:
        "Your data deletion/anonymization request has been logged for owner review (statutory GST invoice retention applies where required by Indian law).",
    },
    { status: 201 }
  );
}
