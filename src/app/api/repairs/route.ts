import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, assertBackendReady, mutateSandboxDb, readSandboxDb } from "@/lib/db";
import { getSandboxUploadsDir } from "@/lib/db/sandbox-store";
import { generateTrackingToken, normalizeIndianPhone } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { getAdminSessionFromRequest } from "@/lib/security/session";
import {
  createSafeStorageFilename,
  validateImageUpload,
} from "@/lib/security/upload-validator";
import { APPLIANCE_CATEGORIES, type ApplianceCategory, type RepairBooking } from "@/lib/types";

const repairBookingSchema = z.object({
  service_type: z.enum(["shop", "home"]),
  appliance_category: z.enum(APPLIANCE_CATEGORIES as unknown as [ApplianceCategory, ...ApplianceCategory[]]),
  brand: z.string().min(1).max(80),
  model_number: z.string().max(80).optional().default(""),
  fault_description: z.string().min(8).max(1500),
  customer_name: z.string().min(2).max(120),
  customer_phone: z.string().regex(/^(?:\+91|91)?[6-9]\d{9}$/, "Invalid Indian mobile number"),
  service_address: z.string().max(300).optional().nullable(),
  preferred_slot: z.string().max(100).optional().nullable(),
  photo_consent: z.boolean().default(false),
});

export async function GET(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized: Repair records are private and require admin authentication." },
      { status: 401 }
    );
  }
  const db = readSandboxDb();
  return NextResponse.json({
    repairs: db.repair_bookings.map((r) => ({ ...r, tracking_token_hash: undefined })),
  });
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
  const rl = checkRateLimit(`repair_create:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many repair requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const contentType = request.headers.get("content-type") || "";
  let rawFields: Record<string, unknown> = {};
  let photoBuffer: Buffer | null = null;

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    rawFields = {
      service_type: String(form.get("service_type") || ""),
      appliance_category: String(form.get("appliance_category") || ""),
      brand: String(form.get("brand") || ""),
      model_number: String(form.get("model_number") || ""),
      fault_description: String(form.get("fault_description") || ""),
      customer_name: String(form.get("customer_name") || ""),
      customer_phone: String(form.get("customer_phone") || ""),
      service_address: form.get("service_address") ? String(form.get("service_address")) : "",
      preferred_slot: form.get("preferred_slot") ? String(form.get("preferred_slot")) : "",
      photo_consent: form.get("photo_consent") === "true" || form.get("photo_consent") === "on",
    };

    const file = form.get("fault_photo");
    if (file && typeof file !== "string" && file.size > 0) {
      const arrayBuf = await file.arrayBuffer();
      photoBuffer = Buffer.from(arrayBuf);
    }
  } else {
    try {
      rawFields = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }
  }

  const parsed = repairBookingSchema.safeParse(rawFields);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (input.service_type === "home" && (!input.service_address || input.service_address.trim().length < 6)) {
    return NextResponse.json(
      { error: "Service address is required for home visit repairs." },
      { status: 400 }
    );
  }

  let savedPhotoFilename: string | null = null;
  if (photoBuffer) {
    const validation = validateImageUpload(photoBuffer, {
      requireConsent: true,
      consentGiven: input.photo_consent,
    });
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errorMessage, errorCode: validation.errorCode },
        { status: 400 }
      );
    }
    const uploadsDir = getSandboxUploadsDir("fault-photos");
    savedPhotoFilename = createSafeStorageFilename("fault", validation.extension || ".jpg");
    fs.writeFileSync(path.join(uploadsDir, savedPhotoFilename), photoBuffer);
  }

  const normalizedPhone = normalizeIndianPhone(input.customer_phone);
  const { rawToken, tokenHash, hint } = generateTrackingToken();
  const nowIso = new Date().toISOString();

  const booking = mutateSandboxDb((db): RepairBooking => {
    let customer = db.customers.find((c) => c.phone === normalizedPhone);
    if (!customer) {
      customer = {
        id: crypto.randomUUID(),
        full_name: input.customer_name.trim(),
        phone: normalizedPhone,
        email: null,
        address_line: input.service_address?.trim() || null,
        city: "Ramdurg",
        state: "Karnataka",
        pincode: "591123",
        marketing_consent: false,
        marketing_consent_at: null,
        deletion_requested_at: null,
        anonymized_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      db.customers.unshift(customer);
    }

    const record: RepairBooking = {
      id: crypto.randomUUID(),
      tracking_token_hash: tokenHash,
      tracking_code_hint: hint,
      customer_id: customer.id,
      auth_user_id: null,
      customer_name: input.customer_name.trim(),
      customer_phone: normalizedPhone,
      service_type: input.service_type,
      appliance_category: input.appliance_category,
      brand: input.brand.trim(),
      model_number: input.model_number.trim(),
      fault_description: input.fault_description.trim(),
      fault_photo_path: savedPhotoFilename,
      photo_consent: Boolean(savedPhotoFilename && input.photo_consent),
      service_address: input.service_address?.trim() || null,
      preferred_slot: input.preferred_slot?.trim() || null,
      status: "requested",
      estimate_parts_paise: null,
      estimate_labor_paise: null,
      estimate_gst_paise: null,
      estimate_total_paise: null,
      estimate_notes: null,
      owner_approved_estimate_at: null,
      customer_approved_estimate_at: null,
      technician_notes: null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    db.repair_bookings.unshift(record);
    appendAuditLog(db, {
      actor_id: customer.id,
      actor_role: "customer",
      action: "repair.create",
      entity_type: "repair_booking",
      entity_id: record.id,
      ip_address: ip,
      metadata: {
        appliance_category: record.appliance_category,
        service_type: record.service_type,
        has_photo: Boolean(savedPhotoFilename),
        photo_consent: record.photo_consent,
      },
    });
    return record;
  });

  return NextResponse.json(
    {
      bookingId: booking.id,
      trackingToken: rawToken,
      trackingCodeHint: booking.tracking_code_hint,
      status: booking.status,
      privacyNotice:
        "Save your random tracking token. Viewing full repair details requires BOTH this tracking token and OTP verification on your registered mobile number.",
    },
    { status: 201 }
  );
}
