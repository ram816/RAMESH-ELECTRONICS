import crypto from "node:crypto";
import { getOtpHmacSecret, getSessionSecret } from "@/lib/config";

export function sha256Hex(input: string | Buffer): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function hmacSha256Hex(payload: string | Buffer, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    const bufA = Buffer.from(a, "hex");
    const bufB = Buffer.from(b, "hex");
    if (bufA.length !== bufB.length || bufA.length === 0) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export function hashPassword(password: string): { hash: string; salt: string } {
  if (password.length < 10) {
    throw new Error("Password must be at least 10 characters long.");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return { hash: derived, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  if (!password || !hash || !salt) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return timingSafeEqualHex(derived, hash);
}

export function generateRandomToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function generateTrackingToken(): { rawToken: string; tokenHash: string; hint: string } {
  const rawHex = crypto.randomBytes(12).toString("hex").toUpperCase();
  const rawToken = `REHA-${rawHex.slice(0, 4)}-${rawHex.slice(4, 8)}-${rawHex.slice(8, 12)}-${rawHex.slice(12, 16)}`;
  const tokenHash = hmacSha256Hex(rawToken, getOtpHmacSecret());
  const hint = `REHA-****-${rawToken.slice(-4)}`;
  return { rawToken, tokenHash, hint };
}

export function hashTrackingToken(rawToken: string): string {
  return hmacSha256Hex(rawToken.trim().toUpperCase(), getOtpHmacSecret());
}

export function normalizeIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+${digits}`;
  }
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  return `+${digits}`;
}

export function hashPhone(phone: string): string {
  return hmacSha256Hex(normalizeIndianPhone(phone), getOtpHmacSecret());
}

export function generateOtpCode(): string {
  const num = crypto.randomInt(100000, 1000000);
  return String(num);
}

export function hashOtpCode(code: string, targetRef: string): string {
  return hmacSha256Hex(`${targetRef}:${code.trim()}`, getOtpHmacSecret());
}

export interface SignedTokenPayload {
  sub: string;
  role: "owner" | "staff" | "customer";
  email?: string;
  name?: string;
  mfaVerified?: boolean;
  scope?: string;
  targetId?: string;
  exp: number;
  iat: number;
}

export function signPayload(payload: Omit<SignedTokenPayload, "iat" | "exp">, ttlSec: number): string {
  const now = Math.floor(Date.now() / 1000);
  const full: SignedTokenPayload = {
    ...payload,
    iat: now,
    exp: now + ttlSec,
  };
  const encoded = Buffer.from(JSON.stringify(full), "utf8").toString("base64url");
  const sig = hmacSha256Hex(encoded, getSessionSecret());
  return `${encoded}.${sig}`;
}

export function verifySignedPayload(token: string | undefined | null): SignedTokenPayload | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = hmacSha256Hex(encoded, getSessionSecret());
  if (!timingSafeEqualHex(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SignedTokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.exp || parsed.exp < now) return null;
    return parsed;
  } catch {
    return null;
  }
}

// ============================================================================
// RFC 6238 TOTP MFA Implementation (Zero External Dependencies)
// ============================================================================
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(str: string): Buffer {
  const cleaned = str.toUpperCase().replace(/=+$/g, "").replace(/\s+/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error("Invalid base32 character");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20));
}

export function computeTotpCode(secretBase32: string, timestampMs = Date.now(), stepSec = 30): string {
  const key = base32Decode(secretBase32);
  const counter = Math.floor(timestampMs / 1000 / stepSec);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  counterBuf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const codeInt =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(codeInt % 1_000_000).padStart(6, "0");
}

export function verifyTotpCode(
  secretBase32: string,
  code: string,
  timestampMs = Date.now(),
  windowSteps = 1
): boolean {
  const clean = code.trim();
  if (!/^\d{6}$/.test(clean)) return false;
  for (let delta = -windowSteps; delta <= windowSteps; delta++) {
    const expected = computeTotpCode(secretBase32, timestampMs + delta * 30_000);
    if (crypto.timingSafeEqual(Buffer.from(clean), Buffer.from(expected))) {
      return true;
    }
  }
  return false;
}

export function buildTotpUri(email: string, secretBase32: string): string {
  const issuer = encodeURIComponent("RAMESH ELECTRONICS AND HOME APPLIANCES");
  const account = encodeURIComponent(email);
  return `otpauth://totp/${issuer}:${account}?secret=${secretBase32}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}
