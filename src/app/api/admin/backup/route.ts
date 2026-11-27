import { NextResponse } from "next/server";
import { appendAuditLog, mutateSandboxDb, readSandboxDb, writeSandboxDb, type SandboxDatabaseSnapshot } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";
import { getAdminSessionFromRequest } from "@/lib/security/session";

function escapeCsvCell(val: unknown): string {
  const str = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsvCell(row[h])).join(","));
  }
  return lines.join("\n");
}

export async function GET(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin || admin.role !== "owner") {
    return NextResponse.json({ error: "Owner privileges required for backup & export." }, { status: 403 });
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format") || "json";
  const entity = url.searchParams.get("entity") || "full";
  const db = readSandboxDb();

  mutateSandboxDb((store) => {
    appendAuditLog(store, {
      actor_id: admin.userId,
      actor_role: admin.role,
      action: "admin.export",
      entity_type: entity,
      entity_id: null,
      ip_address: getClientIp(request),
      metadata: { format, entity },
    });
  });

  if (format === "csv") {
    let csv = "";
    if (entity === "products") {
      csv = toCsv(
        db.products.map((p) => ({
          id: p.id,
          sku: p.sku,
          model_number: p.model_number,
          brand: p.brand,
          category: p.category,
          mrp_inr: (p.mrp_paise / 100).toFixed(2),
          price_inr: (p.price_paise / 100).toFixed(2),
          gst_rate_pct: p.gst_rate_pct,
          stock_qty: p.stock_qty,
          published: p.is_published,
        }))
      );
    } else if (entity === "orders") {
      csv = toCsv(
        db.orders.map((o) => ({
          order_number: o.order_number,
          customer_name: o.customer_name,
          customer_phone: o.customer_phone,
          total_inr: (o.total_paise / 100).toFixed(2),
          status: o.status,
          payment_status: o.payment_status,
          created_at: o.created_at,
        }))
      );
    } else if (entity === "repairs") {
      csv = toCsv(
        db.repair_bookings.map((r) => ({
          id: r.id,
          tracking_hint: r.tracking_code_hint,
          customer_name: r.customer_name,
          appliance_category: r.appliance_category,
          brand: r.brand,
          model_number: r.model_number,
          service_type: r.service_type,
          status: r.status,
          created_at: r.created_at,
        }))
      );
    } else {
      csv = toCsv(
        db.audit_logs.map((a) => ({
          created_at: a.created_at,
          actor_role: a.actor_role,
          action: a.action,
          entity_type: a.entity_type,
          entity_id: a.entity_id,
          ip_address: a.ip_address,
        }))
      );
    }

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="reha-${entity}-${Date.now()}.csv"`,
      },
    });
  }

  // Full JSON backup (excluding raw OTP secrets / password hashes are preserved for restore only)
  return new NextResponse(JSON.stringify(db, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="reha-backup-${Date.now()}.json"`,
    },
  });
}

export async function POST(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin || admin.role !== "owner") {
    return NextResponse.json({ error: "Owner privileges required for restore." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON backup file." }, { status: 400 });
  }

  const candidate = body as Partial<SandboxDatabaseSnapshot>;
  if (
    candidate.version !== 1 ||
    !Array.isArray(candidate.products) ||
    !Array.isArray(candidate.orders) ||
    !Array.isArray(candidate.repair_bookings) ||
    !Array.isArray(candidate.admin_users)
  ) {
    return NextResponse.json(
      { error: "Invalid backup schema. Restore aborted without modifying data." },
      { status: 400 }
    );
  }

  const currentDb = readSandboxDb();
  const restored: SandboxDatabaseSnapshot = {
    version: 1,
    exported_at: new Date().toISOString(),
    products: candidate.products,
    customers: Array.isArray(candidate.customers) ? candidate.customers : [],
    orders: candidate.orders,
    webhook_events: Array.isArray(candidate.webhook_events) ? candidate.webhook_events : [],
    repair_bookings: candidate.repair_bookings,
    otp_challenges: [],
    presenter_videos: Array.isArray(candidate.presenter_videos) ? candidate.presenter_videos : [],
    // Keep existing admin accounts if backup omitted them so owner cannot lock themselves out
    admin_users: candidate.admin_users.length > 0 ? candidate.admin_users : currentDb.admin_users,
    shop_media: Array.isArray(candidate.shop_media) ? candidate.shop_media : [],
    audit_logs: Array.isArray(candidate.audit_logs) ? candidate.audit_logs : [],
    data_deletion_requests: Array.isArray(candidate.data_deletion_requests)
      ? candidate.data_deletion_requests
      : [],
  };

  appendAuditLog(restored, {
    actor_id: admin.userId,
    actor_role: admin.role,
    action: "admin.backup_restored",
    entity_type: "system",
    entity_id: null,
    ip_address: getClientIp(request),
    metadata: {
      products_count: restored.products.length,
      orders_count: restored.orders.length,
      repairs_count: restored.repair_bookings.length,
    },
  });

  writeSandboxDb(restored);
  return NextResponse.json({
    restored: true,
    counts: {
      products: restored.products.length,
      orders: restored.orders.length,
      repairs: restored.repair_bookings.length,
    },
  });
}
