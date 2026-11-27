import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSandboxUploadsDir } from "@/lib/db/sandbox-store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  // Strict single-segment filename check preventing path traversal
  if (!/^[a-zA-Z0-9_-]+\.(mp4|vtt)$/.test(filename)) {
    return NextResponse.json({ error: "Invalid media filename." }, { status: 400 });
  }

  const dir = getSandboxUploadsDir("presenter-media");
  const fullPath = path.join(dir, filename);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "Media file not found." }, { status: 404 });
  }

  const data = fs.readFileSync(fullPath);
  const contentType = filename.endsWith(".mp4") ? "video/mp4" : "text/vtt; charset=utf-8";

  return new NextResponse(data, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
