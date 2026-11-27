import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, assertBackendReady, mutateSandboxDb, readSandboxDb } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/security/session";
import { getClientIp } from "@/lib/security/rate-limit";
import type { Product } from "@/lib/types";

const createProductSchema = z.object({
  sku: z.string().min(3).max(64),
  model_number: z.string().min(2).max(64),
  slug: z.string().min(3).max(120).optional(),
  name_en: z.string().min(3).max(200),
  name_hi: z.string().min(1).max(200).optional(),
  name_kn: z.string().min(1).max(200).optional(),
  description_en: z.string().min(5).max(2000),
  description_hi: z.string().max(2000).optional(),
  description_kn: z.string().max(2000).optional(),
  brand: z.string().min(1).max(80),
  category: z.string().min(1).max(80),
  hsn_code: z.string().min(4).max(12).default("8528"),
  mrp_paise: z.number().int().positive(),
  price_paise: z.number().int().positive(),
  gst_rate_pct: z.number().min(0).max(28).default(18),
  stock_qty: z.number().int().min(0).default(0),
  warranty_months: z.number().int().min(0).max(120).default(12),
  warranty_summary_en: z.string().min(3).max(400),
  warranty_summary_hi: z.string().max(400).optional(),
  warranty_summary_kn: z.string().max(400).optional(),
  verified_specs: z.record(z.string(), z.string()).default({}),
  country_of_origin: z.string().min(2).max(80).default("India"),
  net_quantity: z.string().min(1).max(200).default("1 Unit"),
  has_authorized_3d_or_imagery: z.boolean().default(false),
  owner_verified: z.boolean().default(false),
  is_published: z.boolean().default(false),
});

export async function GET(request: Request) {
  try {
    assertBackendReady();
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Service unavailable" },
      { status: 503 }
    );
  }

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const category = (url.searchParams.get("category") || "").trim();
  const brand = (url.searchParams.get("brand") || "").trim();
  const inStock = url.searchParams.get("inStock") === "true";
  const sort = url.searchParams.get("sort") || "featured";
  const includeUnpublished = url.searchParams.get("includeUnpublished") === "true";

  const admin = includeUnpublished ? getAdminSessionFromRequest(request) : null;
  if (includeUnpublished && !admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const db = readSandboxDb();
  let items = db.products.filter((p) => (includeUnpublished ? true : p.is_published));

  if (category && category !== "all") {
    items = items.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }
  if (brand && brand !== "all") {
    items = items.filter((p) => p.brand.toLowerCase() === brand.toLowerCase());
  }
  if (inStock) {
    items = items.filter((p) => p.stock_qty > 0);
  }
  if (q) {
    items = items.filter((p) => {
      const hay = [
        p.sku,
        p.model_number,
        p.brand,
        p.category,
        p.name_en,
        p.name_hi,
        p.name_kn,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  if (sort === "price_asc") {
    items = [...items].sort((a, b) => a.price_paise - b.price_paise);
  } else if (sort === "price_desc") {
    items = [...items].sort((a, b) => b.price_paise - a.price_paise);
  }

  const categories = Array.from(new Set(db.products.filter((p) => p.is_published).map((p) => p.category))).sort();
  const brands = Array.from(new Set(db.products.filter((p) => p.is_published).map((p) => p.brand))).sort();

  return NextResponse.json({
    products: items,
    facets: { categories, brands },
    total: items.length,
  });
}

export async function POST(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  if (d.price_paise > d.mrp_paise) {
    return NextResponse.json(
      { error: "Selling price cannot exceed MRP (Legal Metrology rule)." },
      { status: 400 }
    );
  }

  const slug =
    d.slug ||
    `${d.brand}-${d.model_number}-${d.sku}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

  try {
    const created = mutateSandboxDb((db): Product => {
      if (db.products.some((p) => p.sku.toLowerCase() === d.sku.toLowerCase())) {
        throw new Error("DUPLICATE_SKU");
      }
      const now = new Date().toISOString();
      const product: Product = {
        id: `prod-${crypto.randomUUID().slice(0, 8)}`,
        sku: d.sku.trim().toUpperCase(),
        model_number: d.model_number.trim(),
        slug,
        name_en: d.name_en.trim(),
        name_hi: d.name_hi?.trim() || d.name_en.trim(),
        name_kn: d.name_kn?.trim() || d.name_en.trim(),
        description_en: d.description_en.trim(),
        description_hi: d.description_hi?.trim() || d.description_en.trim(),
        description_kn: d.description_kn?.trim() || d.description_en.trim(),
        brand: d.brand.trim(),
        category: d.category.trim(),
        hsn_code: d.hsn_code.trim(),
        mrp_paise: d.mrp_paise,
        price_paise: d.price_paise,
        gst_rate_pct: d.gst_rate_pct,
        stock_qty: d.stock_qty,
        warranty_months: d.warranty_months,
        warranty_summary_en: d.warranty_summary_en.trim(),
        warranty_summary_hi: d.warranty_summary_hi?.trim() || d.warranty_summary_en.trim(),
        warranty_summary_kn: d.warranty_summary_kn?.trim() || d.warranty_summary_en.trim(),
        verified_specs: d.verified_specs,
        country_of_origin: d.country_of_origin,
        net_quantity: d.net_quantity,
        primary_image_url: null,
        gallery_urls: [],
        has_authorized_3d_or_imagery: d.has_authorized_3d_or_imagery,
        owner_verified: d.owner_verified,
        is_published: d.is_published,
        created_at: now,
        updated_at: now,
      };
      db.products.unshift(product);
      appendAuditLog(db, {
        actor_id: admin.userId,
        actor_role: admin.role,
        action: "product.create",
        entity_type: "product",
        entity_id: product.id,
        ip_address: getClientIp(request),
        metadata: { sku: product.sku, price_paise: product.price_paise, stock_qty: product.stock_qty },
      });
      return product;
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "DUPLICATE_SKU") {
      return NextResponse.json({ error: "A product with this SKU already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to create product." }, { status: 500 });
  }
}
