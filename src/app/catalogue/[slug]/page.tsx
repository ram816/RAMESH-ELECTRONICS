"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, MessageCircle, ShieldCheck, ShoppingCart } from "lucide-react";
import { useApp } from "@/components/AppContext";
import {
  VideoPresenterPlayer,
  type PublishedPresenterClip,
} from "@/components/VideoPresenterPlayer";
import { buildWhatsAppUrl } from "@/lib/config";
import { computeDiscountPercent, formatInr } from "@/lib/commerce/pricing";
import { getProductLocalizedText } from "@/lib/i18n/translations";
import { getCategoryTheme } from "@/lib/ui/category-colors";
import type { Product } from "@/lib/types";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "";
  const { language, t, addToCart } = useApp();

  const [product, setProduct] = useState<Product | null>(null);
  const [presenterClip, setPresenterClip] = useState<PublishedPresenterClip | null>(null);
  const [loading, setLoading] = useState(true);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(slug)}?lang=${encodeURIComponent(language)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.product) {
          setProduct(data.product);
          setPresenterClip(data.presenterVideo || null);
        } else {
          setProduct(null);
        }
      })
      .finally(() => setLoading(false));
  }, [slug, language]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm font-semibold text-[#425466]">
        Loading verified product details...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <p className="text-base font-bold text-red-700">{t.catalogue.noProducts}</p>
        <Link href="/catalogue" className="mt-4 inline-block text-sm font-bold text-[#1256A4] underline">
          {t.catalogue.title}
        </Link>
      </div>
    );
  }

  const loc = getProductLocalizedText(product, language);
  const disc = computeDiscountPercent(product.mrp_paise, product.price_paise);
  const theme = getCategoryTheme(product.category);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 pb-32">
      <Link
        href="/catalogue"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1256A4] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t.catalogue.title}
      </Link>

      <div className={`mt-5 overflow-hidden rounded-3xl border-2 bg-white shadow-xs ${theme.borderAccent}`}>
        {product.primary_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.primary_image_url}
            alt={loc.name}
            className="max-h-96 w-full bg-[#F8FBFF] object-contain"
          />
        ) : (
          <div className={`bg-gradient-to-r p-6 text-white ${theme.gradientBg}`}>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold">
              {product.brand} • {product.category}
            </span>
          </div>
        )}

        <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className={`rounded-md px-2.5 py-1 ${theme.badgeBg} ${theme.badgeText}`}>
            {product.brand} • {product.category}
          </span>
          <span className="rounded-md border border-[#C9DFEE] px-2.5 py-1 text-[#334B63]">
            {t.catalogue.skuLabel}: <code>{product.sku}</code>
          </span>
          <span className="rounded-md border border-[#C9DFEE] px-2.5 py-1 text-[#334B63]">
            {t.catalogue.modelLabel}: <strong>{product.model_number}</strong>
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-black text-[#0B3D7A] sm:text-3xl">{loc.name}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#334B63]">{loc.description}</p>

        {/* Pricing Block */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F1F8FE] p-5">
          <div>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-black text-[#1256A4]">
                {formatInr(product.price_paise)}
              </span>
              {product.mrp_paise > product.price_paise && (
                <>
                  <span className="text-sm text-[#5A6D82] line-through">
                    {t.catalogue.mrpLabel} {formatInr(product.mrp_paise)}
                  </span>
                  <span className="rounded-md bg-[#FFDC43] px-2 py-0.5 text-xs font-extrabold text-[#0B1F3A]">
                    {disc}% {t.catalogue.offLabel}
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs font-semibold text-[#425466]">
              {t.catalogue.gstIncluded} ({product.gst_rate_pct}% GST) •{" "}
              {product.stock_qty > 0
                ? `${t.catalogue.inStock}: ${product.stock_qty}`
                : t.catalogue.outOfStock}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={product.stock_qty <= 0}
              onClick={() => {
                addToCart(product, 1);
                setAddedFeedback(true);
                setTimeout(() => setAddedFeedback(false), 2500);
              }}
              data-testid="pdp-add-to-cart"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1256A4] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#0B3D7A] disabled:opacity-50"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              {t.catalogue.addToCart}
            </button>
            <Link
              href="/cart"
              className="rounded-xl bg-[#FFDC43] px-5 py-3 text-sm font-extrabold text-[#0B1F3A] hover:bg-[#F4CE25]"
            >
              {t.nav.cart}
            </Link>
            <a
              href={buildWhatsAppUrl(
                `Namaste, I want details about ${product.name_en} (SKU: ${product.sku}).`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#15803D]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp
            </a>
          </div>
        </div>
        {addedFeedback && (
          <p role="status" className="mt-2 text-xs font-bold text-emerald-800">
            Added {product.sku} to cart.
          </p>
        )}

        {/* Verified Specifications */}
        <section className="mt-8">
          <h2 className="text-lg font-extrabold text-[#0B3D7A]">
            {t.catalogue.verifiedSpecsTitle}
          </h2>
          <dl className="mt-3 divide-y divide-[#E1EEF8] rounded-xl border border-[#C9DFEE]">
            {Object.entries(product.verified_specs).map(([k, v]) => (
              <div key={k} className="grid grid-cols-1 gap-1 px-4 py-2.5 text-sm sm:grid-cols-3">
                <dt className="font-bold text-[#334B63]">{k}</dt>
                <dd className="text-[#0F2238] sm:col-span-2">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Warranty & Legal Metrology */}
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <section className="rounded-xl border border-[#C9DFEE] bg-[#F8FBFF] p-4 text-sm">
            <h2 className="flex items-center gap-1.5 font-extrabold text-[#0B3D7A]">
              <ShieldCheck className="h-4 w-4 text-[#1256A4]" aria-hidden="true" />
              {t.catalogue.warrantyTitle}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#334B63]">{loc.warranty}</p>
          </section>

          <section className="rounded-xl border border-[#C9DFEE] bg-[#F8FBFF] p-4 text-xs space-y-1 text-[#334B63]">
            <h2 className="text-sm font-extrabold text-[#0B3D7A]">
              {t.catalogue.legalMetrologyTitle}
            </h2>
            <p>
              <strong>{t.catalogue.hsnCode}:</strong> {product.hsn_code}
            </p>
            <p>
              <strong>{t.catalogue.countryOfOrigin}:</strong> {product.country_of_origin}
            </p>
            <p>
              <strong>{t.catalogue.netQuantity}:</strong> {product.net_quantity}
            </p>
          </section>
        </div>
        </div>
      </div>

      {/* Compact Bottom-Right Video Presenter Player (non-blocking, mobile safe-area) */}
      <VideoPresenterPlayer product={product} clip={presenterClip} />
    </div>
  );
}
