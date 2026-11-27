import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, mutateSandboxDb, readSandboxDb } from "@/lib/db";
import { getSandboxUploadsDir } from "@/lib/db/sandbox-store";
import { getClientIp } from "@/lib/security/rate-limit";
import { getAdminSessionFromRequest } from "@/lib/security/session";
import {
  createSafeStorageFilename,
  validateImageUpload,
  validateMp4Upload,
} from "@/lib/security/upload-validator";
import type { ShopMedia } from "@/lib/types";

const toggleVerifySchema = z.object({
  id: z.string().min(1),
  is_owner_verified: z.boolean(),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const includeUnverified = url.searchParams.get("includeUnverified") === "true";
  const admin = getAdminSessionFromRequest(request);
  if (includeUnverified && !admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const db = readSandboxDb();
  const items = db.shop_media.filter((m) => (includeUnverified ? true : m.is_owner_verified));
  return NextResponse.json({
    media: items.map((m) => ({
      ...m,
      url: `/api/media/shop/${encodeURIComponent(m.storage_path)}`,
    })),
  });
}

export async function POST(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json({ error: "multipart/form-data is required." }, { status: 400 });
  }

  const form = await request.formData();
  const titleEn = String(form.get("title_en") || "").trim();
  const titleHi = String(form.get("title_hi") || "").trim() || titleEn;
  const titleKn = String(form.get("title_kn") || "").trim() || titleEn;
  const mediaType = String(form.get("media_type") || "photo") as "photo" | "video";
  const ownerVerified = form.get("is_owner_verified") === "true" && admin.role === "owner";
  const file = form.get("file");

  if (!titleEn || !file || typeof file === "string") {
    return NextResponse.json({ error: "title_en and media file are required." }, { status: 400 });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const validation =
    mediaType === "video"
      ? validateMp4Upload(buf)
      : validateImageUpload(buf, { requireConsent: false });

  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.errorMessage, errorCode: validation.errorCode },
      { status: 400 }
    );
  }

  const uploadsDir = getSandboxUploadsDir("shop-media");
  const filename = createSafeStorageFilename(
    mediaType === "video" ? "shopvid" : "shopimg",
    validation.extension || ".jpg"
  );
  fs.writeFileSync(path.join(uploadsDir, filename), buf);

  const created = mutateSandboxDb((db): ShopMedia => {
    const item: ShopMedia = {
      id: crypto.randomUUID(),
      title_en: titleEn,
      title_hi: titleHi,
      title_kn: titleKn,
      media_type: mediaType,
      storage_path: filename,
      is_owner_verified: ownerVerified,
      uploaded_by: admin.userId,
      created_at: new Date().toISOString(),
    };
    db.shop_media.unshift(item);
    appendAuditLog(db, {
      actor_id: admin.userId,
      actor_role: admin.role,
      action: "shop_media.upload",
      entity_type: "shop_media",
      entity_id: item.id,
      ip_address: getClientIp(request),
      metadata: { media_type: mediaType, is_owner_verified: ownerVerified, filename },
    });
    return item;
  });

  return NextResponse.json(
    {
      media: {
        ...created,
        url: `/api/media/shop/${encodeURIComponent(created.storage_path)}`,
      },
    },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin || admin.role !== "owner") {
    return NextResponse.json(
      { error: "Only the store owner may verify showroom media." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = toggleVerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const updated = mutateSandboxDb((db) => {
    const item = db.shop_media.find((m) => m.id === parsed.data.id);
    if (!item) return null;
    item.is_owner_verified = parsed.data.is_owner_verified;
    appendAuditLog(db, {
      actor_id: admin.userId,
      actor_role: admin.role,
      action: "shop_media.verify_toggle",
      entity_type: "shop_media",
      entity_id: item.id,
      ip_address: getClientIp(request),
      metadata: { is_owner_verified: item.is_owner_verified },
    });
    return item;
  });

  if (!updated) {
    return NextResponse.json({ error: "Shop media item not found." }, { status: 404 });
  }
  return NextResponse.json({ media: updated });
}
