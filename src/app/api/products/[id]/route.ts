import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, mutateSandboxDb, readSandboxDb } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/security/session";
import { getClientIp } from "@/lib/security/rate-limit";
import { isSupportedLanguage } from "@/lib/i18n/translations";

const updateProductSchema = z.object({
  name_en: z.string().min(3).max(200).optional(),
  name_hi: z.string().min(1).max(200).optional(),
  name_kn: z.string().min(1).max(200).optional(),
  mrp_paise: z.number().int().positive().optional(),
  price_paise: z.number().int().positive().optional(),
  gst_rate_pct: z.number().min(0).max(28).optional(),
  stock_qty: z.number().int().min(0).optional(),
  owner_verified: z.boolean().optional(),
  is_published: z.boolean().optional(),
  has_authorized_3d_or_imagery: z.boolean().optional(),
  verified_specs: z.record(z.string(), z.string()).optional(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const langParam = url.searchParams.get("lang");
  const lang = isSupportedLanguage(langParam) ? langParam : "en-IN";
  const admin = getAdminSessionFromRequest(request);

  const db = readSandboxDb();
  const product = db.products.find(
    (p) => p.id === id || p.slug === id || p.sku.toLowerCase() === id.toLowerCase()
  );

  if (!product || (!product.is_published && !admin)) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const presenterVideo =
    db.presenter_videos.find(
      (v) => v.product_id === product.id && v.language === lang && v.status === "published"
    ) || null;

  return NextResponse.json({
    product,
    presenterVideo: presenterVideo
      ? {
          id: presenterVideo.id,
          sku: presenterVideo.sku,
          language: presenterVideo.language,
          character_ref_id: presenterVideo.character_ref_id,
          duration_sec: presenterVideo.duration_sec,
          aspect_ratio: presenterVideo.aspect_ratio,
          mp4_url: presenterVideo.mp4_storage_path
            ? `/api/media/presenter/${encodeURIComponent(presenterVideo.mp4_storage_path)}`
            : null,
          vtt_url: presenterVideo.vtt_storage_path
            ? `/api/media/presenter/${encodeURIComponent(presenterVideo.vtt_storage_path)}`
            : null,
          script_hook_0_4s: presenterVideo.script_hook_0_4s,
          script_intro_4_9s: presenterVideo.script_intro_4_9s,
          script_features_9_19s: presenterVideo.script_features_9_19s,
          script_cta_19_25s: presenterVideo.script_cta_19_25s,
        }
      : null,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = mutateSandboxDb((db) => {
    const product = db.products.find((p) => p.id === id);
    if (!product) return null;
    const nextMrp = parsed.data.mrp_paise ?? product.mrp_paise;
    const nextPrice = parsed.data.price_paise ?? product.price_paise;
    if (nextPrice > nextMrp) {
      throw new Error("PRICE_EXCEEDS_MRP");
    }
    Object.assign(product, parsed.data, { updated_at: new Date().toISOString() });
    appendAuditLog(db, {
      actor_id: admin.userId,
      actor_role: admin.role,
      action: "product.update",
      entity_type: "product",
      entity_id: product.id,
      ip_address: getClientIp(request),
      metadata: parsed.data,
    });
    return product;
  });

  if (!updated) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  return NextResponse.json({ product: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin || admin.role !== "owner") {
    return NextResponse.json({ error: "Owner privileges required to delete products." }, { status: 403 });
  }
  const { id } = await context.params;

  const removed = mutateSandboxDb((db) => {
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const [prod] = db.products.splice(idx, 1);
    appendAuditLog(db, {
      actor_id: admin.userId,
      actor_role: admin.role,
      action: "product.delete",
      entity_type: "product",
      entity_id: prod.id,
      ip_address: getClientIp(request),
      metadata: { sku: prod.sku },
    });
    return prod;
  });

  if (!removed) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, id: removed.id });
}
