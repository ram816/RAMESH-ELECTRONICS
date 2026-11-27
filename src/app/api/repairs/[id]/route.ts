import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, mutateSandboxDb } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";
import { getAdminSessionFromRequest } from "@/lib/security/session";
import { REPAIR_STATUSES, type RepairStatus } from "@/lib/types";

const adminUpdateRepairSchema = z.object({
  status: z.enum(REPAIR_STATUSES as unknown as [RepairStatus, ...RepairStatus[]]).optional(),
  technician_notes: z.string().max(1500).optional(),
  estimate_parts_paise: z.number().int().min(0).optional(),
  estimate_labor_paise: z.number().int().min(0).optional(),
  include_gst: z.boolean().optional(),
  estimate_notes: z.string().max(1000).optional(),
  owner_approve_estimate: z.boolean().optional(),
});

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

  const parsed = adminUpdateRepairSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.owner_approve_estimate && admin.role !== "owner") {
    return NextResponse.json(
      { error: "Only the store owner role may issue owner estimate approval." },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const updated = mutateSandboxDb((db) => {
    const booking = db.repair_bookings.find((r) => r.id === id);
    if (!booking) return null;

    const nowIso = new Date().toISOString();
    if (data.status) booking.status = data.status;
    if (data.technician_notes !== undefined) booking.technician_notes = data.technician_notes;
    if (data.estimate_notes !== undefined) booking.estimate_notes = data.estimate_notes;

    if (data.estimate_parts_paise !== undefined || data.estimate_labor_paise !== undefined) {
      const parts = data.estimate_parts_paise ?? booking.estimate_parts_paise ?? 0;
      const labor = data.estimate_labor_paise ?? booking.estimate_labor_paise ?? 0;
      const applyGst = data.include_gst !== false;
      const gst = applyGst ? Math.round((parts + labor) * 0.18) : 0;
      booking.estimate_parts_paise = parts;
      booking.estimate_labor_paise = labor;
      booking.estimate_gst_paise = gst;
      booking.estimate_total_paise = parts + labor + gst;
    }

    if (data.owner_approve_estimate && booking.estimate_total_paise !== null) {
      booking.owner_approved_estimate_at = nowIso;
    }

    booking.updated_at = nowIso;

    appendAuditLog(db, {
      actor_id: admin.userId,
      actor_role: admin.role,
      action: "repair.admin_update",
      entity_type: "repair_booking",
      entity_id: booking.id,
      ip_address: ip,
      metadata: data,
    });

    return { ...booking, tracking_token_hash: undefined };
  });

  if (!updated) {
    return NextResponse.json({ error: "Repair booking not found." }, { status: 404 });
  }
  return NextResponse.json({ booking: updated });
}
