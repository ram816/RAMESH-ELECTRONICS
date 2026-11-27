import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminBootstrapToken } from "@/lib/config";
import { appendAuditLog, mutateSandboxDb, readSandboxDb } from "@/lib/db";
import { hashPassword, sha256Hex, timingSafeEqualHex } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  buildSessionCookieHeader,
  createAdminSessionToken,
} from "@/lib/security/session";

const bootstrapSchema = z.object({
  bootstrapToken: z.string().min(8),
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(10).max(128),
});

export async function GET() {
  const db = readSandboxDb();
  return NextResponse.json({
    initialized: db.admin_users.length > 0,
    bootstrapTokenConfigured: Boolean(getAdminBootstrapToken()),
  });
}

/**
 * Creates the very first Owner account using a server-side ADMIN_BOOTSTRAP_TOKEN.
 * Zero default admin passwords exist anywhere in code or migrations.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`admin_bootstrap:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many setup attempts." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const configuredToken = getAdminBootstrapToken();
  if (!configuredToken) {
    return NextResponse.json(
      {
        error:
          "ADMIN_BOOTSTRAP_TOKEN is not configured in server environment variables. Configure it to bootstrap the first owner account.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bootstrapSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide valid bootstrap token, name, email, and strong password (min 10 chars)." },
      { status: 400 }
    );
  }

  // Timing-safe token check
  const tokenMatches = timingSafeEqualHex(
    sha256Hex(parsed.data.bootstrapToken),
    sha256Hex(configuredToken)
  );
  if (!tokenMatches) {
    return NextResponse.json({ error: "Invalid bootstrap token." }, { status: 403 });
  }

  const existingDb = readSandboxDb();
  if (existingDb.admin_users.length > 0) {
    return NextResponse.json(
      { error: "Owner account is already initialized. Please sign in normally." },
      { status: 409 }
    );
  }

  const { hash, salt } = hashPassword(parsed.data.password);
  const nowIso = new Date().toISOString();

  const owner = mutateSandboxDb((db) => {
    const user = {
      id: crypto.randomUUID(),
      email: parsed.data.email.trim().toLowerCase(),
      full_name: parsed.data.fullName.trim(),
      role: "owner" as const,
      password_hash: hash,
      password_salt: salt,
      mfa_enabled: false,
      totp_secret: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    db.admin_users.push(user);
    appendAuditLog(db, {
      actor_id: user.id,
      actor_role: "owner",
      action: "admin.owner_bootstrapped",
      entity_type: "admin_user",
      entity_id: user.id,
      ip_address: ip,
      metadata: { email: user.email },
    });
    return user;
  });

  const token = createAdminSessionToken({
    userId: owner.id,
    email: owner.email,
    name: owner.full_name,
    role: owner.role,
    mfaVerified: false,
  });

  return NextResponse.json(
    {
      initialized: true,
      user: {
        id: owner.id,
        email: owner.email,
        full_name: owner.full_name,
        role: owner.role,
        mfa_enabled: owner.mfa_enabled,
      },
    },
    {
      status: 201,
      headers: {
        "Set-Cookie": buildSessionCookieHeader(token),
      },
    }
  );
}
