import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, mutateSandboxDb, readSandboxDb } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";
import { getAdminSessionFromRequest } from "@/lib/security/session";

const anonymizeSchema = z.object({
  customerId: z.string().min(1),
});

export async function GET(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }
  const db = readSandboxDb();
  return NextResponse.json({
    customers: db.customers,
    deletionRequests: db.data_deletion_requests,
  });
}

export async function PATCH(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin || admin.role !== "owner") {
    return NextResponse.json({ error: "Owner privileges required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = anonymizeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "customerId is required." }, { status: 400 });
  }

  const updated = mutateSandboxDb((db) => {
    const customer = db.customers.find((c) => c.id === parsed.data.customerId);
    if (!customer) return null;
    const nowIso = new Date().toISOString();
    customer.full_name = "Anonymized Customer";
    customer.email = null;
    customer.address_line = null;
    customer.marketing_consent = false;
    customer.anonymized_at = nowIso;
    customer.updated_at = nowIso;

    for (const req of db.data_deletion_requests) {
      if (req.customer_phone === customer.phone && req.status === "pending") {
        req.status = "completed";
        req.completed_at = nowIso;
        req.handled_by = admin.userId;
      }
    }

    appendAuditLog(db, {
      actor_id: admin.userId,
      actor_role: admin.role,
      action: "customer.anonymize",
      entity_type: "customer",
      entity_id: customer.id,
      ip_address: getClientIp(request),
      metadata: {},
    });
    return customer;
  });

  if (!updated) {
    return NextResponse.json({ error: "Customer not found." }, { status: 404 });
  }
  return NextResponse.json({ customer: updated });
}
