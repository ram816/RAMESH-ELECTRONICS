import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSandboxUploadsDir } from "@/lib/db/sandbox-store";
import { readSandboxDb } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/security/session";

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
};

export async function GET(
  request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp|mp4)$/.test(filename)) {
    return NextResponse.json({ error: "Invalid media filename." }, { status: 400 });
  }

  const db = readSandboxDb();
  const record = db.shop_media.find((m) => m.storage_path === filename);
  const admin = getAdminSessionFromRequest(request);

  // Never serve unverified showroom media publicly
  if (!record || (!record.is_owner_verified && !admin)) {
    return NextResponse.json({ error: "Media not found or not verified." }, { status: 404 });
  }

  const dir = getSandboxUploadsDir("shop-media");
  const fullPath = path.join(dir, filename);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "Media file missing on disk." }, { status: 404 });
  }

  const ext = path.extname(filename).toLowerCase();
  const data = fs.readFileSync(fullPath);

  return new NextResponse(data, {
    status: 200,
    headers: {
      "Content-Type": CONTENT_TYPES[ext] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
