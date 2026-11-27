import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, mutateSandboxDb, readSandboxDb } from "@/lib/db";
import { verifyPassword, verifyTotpCode } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  createAdminSessionToken,
  getAdminSessionFromRequest,
} from "@/lib/security/session";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  totpCode: z.string().optional(),
});

export async function GET(request: Request) {
  const session = getAdminSessionFromRequest(request);
  const db = readSandboxDb();
  if (!session) {
    return NextResponse.json({
      authenticated: false,
      initialized: db.admin_users.length > 0,
    });
  }
  const user = db.admin_users.find((u) => u.id === session.userId);
  return NextResponse.json({
    authenticated: Boolean(user),
    initialized: db.admin_users.length > 0,
    user: user
      ? {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          mfa_enabled: user.mfa_enabled,
        }
      : null,
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`admin_login:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid email and password are required." }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const db = readSandboxDb();
  const user = db.admin_users.find((u) => u.email === email);

  if (!user || !verifyPassword(parsed.data.password, user.password_hash, user.password_salt)) {
    mutateSandboxDb((store) => {
      appendAuditLog(store, {
        actor_id: user?.id ?? null,
        actor_role: "anonymous",
        action: "admin.login_failed",
        entity_type: "admin_user",
        entity_id: user?.id ?? null,
        ip_address: ip,
        metadata: { email },
      });
    });
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  if (user.mfa_enabled && user.totp_secret) {
    if (!parsed.data.totpCode) {
      return NextResponse.json(
        { error: "MFA authenticator code required.", mfaRequired: true },
        { status: 401 }
      );
    }
    if (!verifyTotpCode(user.totp_secret, parsed.data.totpCode)) {
      return NextResponse.json(
        { error: "Invalid 6-digit MFA authenticator code.", mfaRequired: true },
        { status: 401 }
      );
    }
  }

  mutateSandboxDb((store) => {
    appendAuditLog(store, {
      actor_id: user.id,
      actor_role: user.role,
      action: "admin.login_success",
      entity_type: "admin_user",
      entity_id: user.id,
      ip_address: ip,
      metadata: { mfa_used: user.mfa_enabled },
    });
  });

  const token = createAdminSessionToken({
    userId: user.id,
    email: user.email,
    name: user.full_name,
    role: user.role,
    mfaVerified: user.mfa_enabled,
  });

  return NextResponse.json(
    {
      authenticated: true,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        mfa_enabled: user.mfa_enabled,
      },
    },
    {
      status: 200,
      headers: {
        "Set-Cookie": buildSessionCookieHeader(token),
      },
    }
  );
}

export async function DELETE(request: Request) {
  const session = getAdminSessionFromRequest(request);
  if (session) {
    mutateSandboxDb((db) => {
      appendAuditLog(db, {
        actor_id: session.userId,
        actor_role: session.role,
        action: "admin.logout",
        entity_type: "admin_user",
        entity_id: session.userId,
        ip_address: getClientIp(request),
        metadata: {},
      });
    });
  }
  return NextResponse.json(
    { signedOut: true },
    {
      headers: {
        "Set-Cookie": buildClearSessionCookieHeader(),
      },
    }
  );
}
