export const COMPANY_NAME = "RAMESH ELECTRONICS AND HOME APPLIANCES" as const;

export const STORE_INFO = {
  companyName: COMPANY_NAME,
  phoneDisplay: process.env.NEXT_PUBLIC_STORE_PHONE || "+91 9901041816",
  whatsappNumber: process.env.NEXT_PUBLIC_STORE_WHATSAPP || "919901041816",
  whatsappOnlyMode: true,
  address: process.env.NEXT_PUBLIC_STORE_ADDRESS || "Ramdurg, Karnataka 591123",
  gstin: process.env.NEXT_PUBLIC_STORE_GSTIN || "OWNER_VERIFICATION_PENDING",
  legalEntityVerified: process.env.NEXT_PUBLIC_LEGAL_ENTITY_VERIFIED === "true",
  mapQuery: "Ramdurg, Karnataka 591123",
} as const;

export function buildWhatsAppUrl(prefillMessage?: string): string {
  const base = `https://wa.me/${STORE_INFO.whatsappNumber}`;
  if (!prefillMessage) return base;
  return `${base}?text=${encodeURIComponent(prefillMessage)}`;
}

export const BRAND_COLORS = {
  headerBg: "#E1F4FF",
  royalBlue: "#1256A4",
  royalBlueDark: "#0B3D7A",
  yellowAccent: "#FFDC43",
  inkOnYellow: "#0B1F3A",
} as const;

export function getAppMode(): "sandbox" | "production" {
  return process.env.APP_MODE === "production" ? "production" : "sandbox";
}

export function getDataBackend(): "sandbox" | "supabase" {
  if (process.env.DATA_BACKEND === "supabase") return "supabase";
  if (getAppMode() === "production") return "supabase";
  return "sandbox";
}

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) {
    return secret;
  }
  if (getAppMode() === "production") {
    throw new Error("CRITICAL: SESSION_SECRET (>=32 chars) is required in production mode.");
  }
  return "sandbox-only-ephemeral-session-secret-do-not-use-in-prod-0123456789";
}

export function getOtpHmacSecret(): string {
  const secret = process.env.OTP_HMAC_SECRET;
  if (secret && secret.length >= 32) {
    return secret;
  }
  if (getAppMode() === "production") {
    throw new Error("CRITICAL: OTP_HMAC_SECRET (>=32 chars) is required in production mode.");
  }
  return "sandbox-only-ephemeral-otp-secret-do-not-use-in-prod-0123456789";
}

export function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
  const isLiveConfigured = Boolean(keyId && keySecret && webhookSecret);
  const effectiveWebhookSecret =
    webhookSecret ||
    (getAppMode() === "sandbox" ? "sandbox-webhook-secret-change-in-prod" : "");

  return {
    keyId,
    keySecret,
    webhookSecret: effectiveWebhookSecret,
    isLiveConfigured,
    isDemoAllowed: getAppMode() === "sandbox",
  };
}

export function getAiConfig() {
  const provider = (process.env.AI_PROVIDER || "disabled").toLowerCase();
  const geminiKey = process.env.GEMINI_API_KEY || "";
  const openaiKey = process.env.OPENAI_API_KEY || "";

  if (provider === "gemini" && geminiKey) {
    return {
      provider: "gemini" as const,
      enabled: true,
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      apiKey: geminiKey,
    };
  }
  if (provider === "openai" && openaiKey) {
    return {
      provider: "openai" as const,
      enabled: true,
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      apiKey: openaiKey,
    };
  }
  return {
    provider: "disabled" as const,
    enabled: false,
    model: null,
    apiKey: "",
  };
}

export function getVideoProviderConfig() {
  const provider = (process.env.VIDEO_PROVIDER || "manual").toLowerCase();
  const apiKey = process.env.VIDEO_PROVIDER_API_KEY || "";
  const endpoint = process.env.VIDEO_PROVIDER_ENDPOINT || "";
  const characterRefId =
    process.env.PRESENTER_CHARACTER_REF_ID || "REHA-PRESENTER-ROYALBLUE-SARI-V1";

  return {
    provider,
    externalRenderConfigured: Boolean(provider !== "manual" && apiKey && endpoint),
    endpoint,
    apiKey,
    characterRefId,
  };
}

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return {
    url,
    anonKey,
    serviceRoleKey,
    configured: Boolean(url && anonKey && serviceRoleKey),
  };
}

export function getAdminBootstrapToken(): string {
  return process.env.ADMIN_BOOTSTRAP_TOKEN || "";
}
