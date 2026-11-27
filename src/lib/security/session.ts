import { cookies } from "next/headers";
import { getAppMode } from "@/lib/config";
import { signPayload, verifySignedPayload, type SignedTokenPayload } from "@/lib/security/crypto";

export const SESSION_COOKIE_NAME = "reha_session";

export interface AdminSession {
  userId: string;
  email: string;
  name: string;
  role: "owner" | "staff";
  mfaVerified: boolean;
}

export function createAdminSessionToken(session: AdminSession, ttlSec = 60 * 60 * 8): string {
  return signPayload(
    {
      sub: session.userId,
      role: session.role,
      email: session.email,
      name: session.name,
      mfaVerified: session.mfaVerified,
      scope: "admin_session",
    },
    ttlSec
  );
}

export function parseAdminSessionToken(token: string | undefined | null): AdminSession | null {
  const payload = verifySignedPayload(token);
  if (!payload) return null;
  if (payload.scope !== "admin_session") return null;
  if (payload.role !== "owner" && payload.role !== "staff") return null;
  return {
    userId: payload.sub,
    email: payload.email || "",
    name: payload.name || "",
    role: payload.role,
    mfaVerified: Boolean(payload.mfaVerified),
  };
}

export async function getAdminSessionFromCookies(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return parseAdminSessionToken(token);
}

export function getAdminSessionFromRequest(request: Request): AdminSession | null {
  const cookieHeader = request.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!match) return null;
  const rawValue = decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
  return parseAdminSessionToken(rawValue);
}

export function buildSessionCookieHeader(token: string, maxAgeSec = 60 * 60 * 8): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSec}`,
  ];
  if (getAppMode() === "production") {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function buildClearSessionCookieHeader(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function createScopedAccessToken(
  scope: "order_view" | "repair_track",
  targetId: string,
  subjectPhone: string,
  ttlSec = 60 * 30
): string {
  return signPayload(
    {
      sub: subjectPhone,
      role: "customer",
      scope,
      targetId,
    },
    ttlSec
  );
}

export function verifyScopedAccessToken(
  token: string | null | undefined,
  expectedScope: "order_view" | "repair_track",
  expectedTargetId: string
): SignedTokenPayload | null {
  const payload = verifySignedPayload(token);
  if (!payload) return null;
  if (payload.scope !== expectedScope) return null;
  if (payload.targetId !== expectedTargetId) return null;
  return payload;
}
