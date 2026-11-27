import { NextResponse } from "next/server";
import { readSandboxDb } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/security/session";

export async function GET(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }
  const db = readSandboxDb();
  return NextResponse.json({
    auditLogs: db.audit_logs.slice(0, 200),
    webhookEvents: db.webhook_events.slice(0, 100),
  });
}
