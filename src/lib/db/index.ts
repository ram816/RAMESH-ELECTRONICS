import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getAppMode, getDataBackend, getSupabaseConfig } from "@/lib/config";
import {
  appendAuditLog,
  mutateSandboxDb,
  readSandboxDb,
  resetSandboxDb,
  writeSandboxDb,
  type SandboxDatabaseSnapshot,
} from "@/lib/db/sandbox-store";

let cachedServiceClient: SupabaseClient | null = null;

/**
 * Returns a Supabase service-role client ONLY when Supabase env vars are configured.
 * Fails closed in production mode if credentials are missing (never silently falls back to sandbox).
 */
export function getSupabaseServiceClient(): SupabaseClient {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    throw new Error(
      "Supabase credentials (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY) are not configured."
    );
  }
  if (!cachedServiceClient) {
    cachedServiceClient = createClient(cfg.url, cfg.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedServiceClient;
}

/**
 * Ensures the active runtime backend is legally configured.
 * If APP_MODE=production and Supabase is not configured, throws immediately rather than
 * silently falling back to local sandbox storage.
 */
export function assertBackendReady(): { backend: "sandbox" | "supabase"; appMode: "sandbox" | "production" } {
  const appMode = getAppMode();
  const backend = getDataBackend();
  if (appMode === "production" || backend === "supabase") {
    const cfg = getSupabaseConfig();
    if (!cfg.configured) {
      throw new Error(
        "PRODUCTION_MISCONFIGURED: Supabase/PostgreSQL credentials are required when APP_MODE=production or DATA_BACKEND=supabase. Sandbox fallback is disabled in production."
      );
    }
    return { backend: "supabase", appMode };
  }
  return { backend: "sandbox", appMode };
}

export {
  readSandboxDb,
  writeSandboxDb,
  mutateSandboxDb,
  resetSandboxDb,
  appendAuditLog,
  type SandboxDatabaseSnapshot,
};
