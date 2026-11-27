import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, mutateSandboxDb } from "@/lib/db";
import { buildTotpUri, generateTotpSecret, verifyTotpCode } from "@/lib/security/crypto";
import { getClientIp } from "@/lib/security/rate-limit";
import { getAdminSessionFromRequest } from "@/lib/security/session";

const mfaActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("setup") }),
  z.object({ action: z.literal("verify_enable"), code: z.string().regex(/^\d{6}$/) }),
]);

export async function POST(request: Request) {
  const session = getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = mfaActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid MFA request." }, { status: 400 });
  }

  const ip = getClientIp(request);

  if (parsed.data.action === "setup") {
    const secret = generateTotpSecret();
    const uri = buildTotpUri(session.email, secret);
    mutateSandboxDb((db) => {
      const user = db.admin_users.find((u) => u.id === session.userId);
      if (user) {
        user.totp_secret = secret;
        user.updated_at = new Date().toISOString();
      }
    });
    return NextResponse.json({ secret, otpauthUri: uri });
  }

  const submittedCode = parsed.data.code;
  const result = mutateSandboxDb((db) => {
    const user = db.admin_users.find((u) => u.id === session.userId);
    if (!user || !user.totp_secret) {
      return { ok: false as const, error: "Initialize MFA setup first." };
    }
    if (!verifyTotpCode(user.totp_secret, submittedCode)) {
      return { ok: false as const, error: "Invalid 6-digit TOTP code." };
    }
    user.mfa_enabled = true;
    user.updated_at = new Date().toISOString();
    appendAuditLog(db, {
      actor_id: user.id,
      actor_role: user.role,
      action: "admin.mfa_enabled",
      entity_type: "admin_user",
      entity_id: user.id,
      ip_address: ip,
      metadata: {},
    });
    return { ok: true as const };
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ mfaEnabled: true });
}
