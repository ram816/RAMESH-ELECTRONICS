import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { appendAuditLog, mutateSandboxDb } from "@/lib/db";
import { getSandboxUploadsDir } from "@/lib/db/sandbox-store";
import { getClientIp } from "@/lib/security/rate-limit";
import { getAdminSessionFromRequest } from "@/lib/security/session";
import {
  createSafeStorageFilename,
  validateImageUpload,
} from "@/lib/security/upload-validator";

/**
 * Admin-only endpoint to manually upload a product photo (or Canva exported PNG/JPG/WebP)
 * OR attach a verified HTTPS Canva/product image URL to a specific SKU.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const contentType = request.headers.get("content-type") || "";
  const ip = getClientIp(request);

  let imageUrl: string | null = null;
  let source = "upload";

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const file = form.get("photo");
    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "Image file ('photo') is required." }, { status: 400 });
    }
    const buf = Buffer.from(await file.arrayBuffer());
    const validation = validateImageUpload(buf, { requireConsent: false });
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errorMessage, errorCode: validation.errorCode },
        { status: 400 }
      );
    }
    const dir = getSandboxUploadsDir("product-photos");
    const filename = createSafeStorageFilename("prod", validation.extension || ".jpg");
    fs.writeFileSync(path.join(dir, filename), buf);
    imageUrl = `/api/media/products/${encodeURIComponent(filename)}`;
  } else {
    let body: { image_url?: string } = {};
    try {
      body = (await request.json()) as { image_url?: string };
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }
    const rawUrl = (body.image_url || "").trim();
    if (!rawUrl || (!rawUrl.startsWith("https://") && !rawUrl.startsWith("/api/media/"))) {
      return NextResponse.json(
        { error: "Provide a valid https:// Canva or product image URL." },
        { status: 400 }
      );
    }
    imageUrl = rawUrl;
    source = "external_url";
  }

  const updated = mutateSandboxDb((db) => {
    const product = db.products.find((p) => p.id === id);
    if (!product) return null;
    product.primary_image_url = imageUrl;
    if (imageUrl && !product.gallery_urls.includes(imageUrl)) {
      product.gallery_urls = [imageUrl, ...product.gallery_urls].slice(0, 6);
    }
    product.updated_at = new Date().toISOString();
    appendAuditLog(db, {
      actor_id: admin.userId,
      actor_role: admin.role,
      action: "product.photo_update",
      entity_type: "product",
      entity_id: product.id,
      ip_address: ip,
      metadata: { source, imageUrl },
    });
    return product;
  });

  if (!updated) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  return NextResponse.json({ product: updated });
}
