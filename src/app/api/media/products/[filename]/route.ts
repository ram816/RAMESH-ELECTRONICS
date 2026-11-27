import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSandboxUploadsDir } from "@/lib/db/sandbox-store";

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) {
    return NextResponse.json({ error: "Invalid product image filename." }, { status: 400 });
  }

  const dir = getSandboxUploadsDir("product-photos");
  const fullPath = path.join(dir, filename);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "Product image not found." }, { status: 404 });
  }

  const ext = path.extname(filename).toLowerCase();
  const data = fs.readFileSync(fullPath);

  return new NextResponse(data, {
    status: 200,
    headers: {
      "Content-Type": CONTENT_TYPES[ext] || "image/jpeg",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
