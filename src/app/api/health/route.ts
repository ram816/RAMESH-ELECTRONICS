import { NextResponse } from "next/server";
import {
  getAiConfig,
  getAppMode,
  getDataBackend,
  getRazorpayConfig,
  getSupabaseConfig,
  getVideoProviderConfig,
} from "@/lib/config";
import { assertBackendReady, readSandboxDb } from "@/lib/db";

export async function GET() {
  try {
    const runtime = assertBackendReady();
    const db = runtime.backend === "sandbox" ? readSandboxDb() : null;
    const razorpay = getRazorpayConfig();
    const ai = getAiConfig();
    const video = getVideoProviderConfig();
    const supabase = getSupabaseConfig();

    return NextResponse.json({
      status: "ok",
      company: "RAMESH ELECTRONICS AND HOME APPLIANCES",
      appMode: getAppMode(),
      dataBackend: getDataBackend(),
      supabaseConfigured: supabase.configured,
      razorpayLiveConfigured: razorpay.isLiveConfigured,
      aiProvider: ai.provider,
      aiEnabled: ai.enabled,
      videoProvider: video.provider,
      videoExternalRenderConfigured: video.externalRenderConfigured,
      adminInitialized: db ? db.admin_users.length > 0 : true,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "misconfigured",
        error: err instanceof Error ? err.message : "Backend configuration error",
      },
      { status: 503 }
    );
  }
}
