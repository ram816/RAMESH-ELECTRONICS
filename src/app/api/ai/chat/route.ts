import { NextResponse } from "next/server";
import { z } from "zod";
import { generateGroundedAiReply } from "@/lib/ai/assistant";
import { readSandboxDb } from "@/lib/db";
import { isSupportedLanguage } from "@/lib/i18n/translations";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const aiChatSchema = z.object({
  message: z.string().min(1).max(1000),
  language: z.string().optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`ai_chat:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many assistant messages. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = aiChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Message is required (1-1000 chars)." }, { status: 400 });
  }

  const language = isSupportedLanguage(parsed.data.language) ? parsed.data.language : "en-IN";
  const db = readSandboxDb();
  const approvedProducts = db.products.filter((p) => p.is_published);

  const reply = await generateGroundedAiReply({
    message: parsed.data.message,
    language,
    approvedProducts,
  });

  return NextResponse.json(reply);
}
