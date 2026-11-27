"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Wrench,
} from "lucide-react";
import { useApp } from "@/components/AppContext";
import { VerifiedShopMediaGallery } from "@/components/VerifiedShopMediaGallery";
import { buildWhatsAppUrl } from "@/lib/config";
import { computeDiscountPercent, formatInr } from "@/lib/commerce/pricing";
import { getProductLocalizedText } from "@/lib/i18n/translations";
import { getCategoryTheme } from "@/lib/ui/category-colors";
import type { Product } from "@/lib/types";

const TRUST_CARDS = [
  { bg: "bg-[#EFF6FF] border-[#93C5FD]", icon: "text-[#1256A4]", text: "text-[#0B3D7A]" },
  { bg: "bg-[#ECFDF5] border-[#6EE7B7]", icon: "text-[#059669]", text: "text-[#065F46]" },
  { bg: "bg-[#F5F3FF] border-[#C4B5FD]", icon: "text-[#6D28D9]", text: "text-[#4C1D95]" },
  { bg: "bg-[#FFF7ED] border-[#FDBA74]", icon: "text-[#EA580C]", text: "text-[#9A3412]" },
];

export default function HomePage() {
  const { language, t, addToCart } = useApp();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.products)) {
          setProducts(d.products.slice(0, 4));
        }
      })
      .catch(() => {});
  }, []);

  const trustLabels = [
    t.home.trustGenuine,
    t.home.trustTransparent,
    t.home.trustLocalService,
    "WhatsApp Only Support (No Calls)",
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Vibrant Multi-Color Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-[#1256A4]/20 bg-gradient-to-br from-[#1256A4] via-[#0D9488] to-[#6D28D9] p-6 text-white shadow-xl sm:p-10">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#FFDC43] px-3 py-1 text-xs font-extrabold text-[#0B1F3A]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {t.home.heroEyebrow}
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A] px-3 py-1 text-xs font-extrabold text-white">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              WhatsApp Only • No Phone Calls
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-black tracking-tight sm:text-4xl">
            {t.home.heroTitle}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#E1F4FF] sm:text-lg">
            {t.home.heroSubtitle}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/catalogue"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FFDC43] px-5 py-3 text-sm font-extrabold text-[#0B1F3A] shadow-sm hover:bg-[#F4CE25]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {t.home.shopCatalogueCta}
            </Link>
            <Link
              href="/repairs"
              className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#C2410C]"
            >
              <Wrench className="h-4 w-4 text-[#FFDC43]" aria-hidden="true" />
              {t.home.bookRepairCta}
            </Link>
            <a
              href={buildWhatsAppUrl("Namaste RAMESH ELECTRONICS AND HOME APPLIANCES, I need help with an appliance.")}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="home-whatsapp-cta"
              className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#15803D]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t.home.whatsappCta} (Only)
            </a>
          </div>
        </div>
      </section>

      {/* Colorful Trust Pillars */}
      <section aria-label="Store commitments" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {trustLabels.map((label, idx) => {
          const style = TRUST_CARDS[idx % TRUST_CARDS.length];
          return (
            <div
              key={label}
              className={`flex items-center gap-3 rounded-2xl border-2 p-4 shadow-2xs ${style.bg}`}
            >
              <ShieldCheck className={`h-6 w-6 shrink-0 ${style.icon}`} aria-hidden="true" />
              <span className={`text-sm font-extrabold ${style.text}`}>{label}</span>
            </div>
          );
        })}
      </section>

      {/* Featured Appliances */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-extrabold text-[#0B3D7A]">
              <Sparkles className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
              {t.home.featuredTitle}
            </h2>
            <p className="mt-1 text-sm text-[#425466]">{t.home.featuredSubtitle}</p>
          </div>
          <Link
            href="/catalogue"
            className="rounded-lg border-2 border-[#1256A4] px-4 py-2 text-sm font-bold text-[#1256A4] hover:bg-[#E1F4FF]"
          >
            {t.home.viewAllProducts}
          </Link>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => {
            const loc = getProductLocalizedText(product, language);
            const disc = computeDiscountPercent(product.mrp_paise, product.price_paise);
            const theme = getCategoryTheme(product.category);
            return (
              <article
                key={product.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border-2 bg-white shadow-xs ${theme.borderAccent}`}
              >
                <div>
                  {/* Real Uploaded Photo OR Colorful Category Banner */}
                  {product.primary_image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.primary_image_url}
                      alt={loc.name}
                      className="h-44 w-full object-cover"
                    />
                  ) : (
                    <div
                      className={`flex h-32 flex-col justify-between bg-gradient-to-br p-4 text-white ${theme.gradientBg}`}
                    >
                      <span className="self-start rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-extrabold backdrop-blur-xs">
                        {product.brand} • {product.category}
                      </span>
                      <span className="text-xs font-bold text-[#FFDC43]">
                        {product.model_number}
                      </span>
                    </div>
                  )}

                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span className={`rounded-md px-2 py-0.5 ${theme.badgeBg} ${theme.badgeText}`}>
                        {product.category}
                      </span>
                      {disc > 0 && (
                        <span className="rounded-md bg-[#FFDC43] px-2 py-0.5 text-[#0B1F3A]">
                          {disc}% {t.catalogue.offLabel}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2.5 text-sm font-extrabold text-[#0F2238] line-clamp-2">
                      <Link
                        href={`/catalogue/${product.slug}`}
                        className="hover:text-[#1256A4] hover:underline"
                      >
                        {loc.name}
                      </Link>
                    </h3>
                    <p className="mt-1 text-xs text-[#425466]">
                      {t.catalogue.skuLabel}: <code>{product.sku}</code>
                    </p>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-lg font-black text-[#1256A4]">
                        {formatInr(product.price_paise)}
                      </span>
                      {product.mrp_paise > product.price_paise && (
                        <span className="text-xs text-[#5A6D82] line-through">
                          {formatInr(product.mrp_paise)}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#425466]">{t.catalogue.gstIncluded}</p>
                  </div>
                </div>

                <div className="flex gap-2 px-4 pb-4">
                  <Link
                    href={`/catalogue/${product.slug}`}
                    className="flex-1 rounded-lg border border-[#1256A4] px-3 py-2 text-center text-xs font-bold text-[#1256A4] hover:bg-[#E1F4FF]"
                  >
                    {t.catalogue.viewDetails}
                  </Link>
                  <button
                    type="button"
                    disabled={product.stock_qty <= 0}
                    onClick={() => addToCart(product, 1)}
                    className="flex-1 rounded-lg bg-[#1256A4] px-3 py-2 text-xs font-bold text-white hover:bg-[#0B3D7A] disabled:opacity-50"
                  >
                    {t.catalogue.addToCart}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Colorful Repair Service Spotlight (NO PCB, NO OTP) */}
      <section className="mt-12 rounded-3xl border-2 border-[#99F6E4] bg-gradient-to-r from-[#E1F4FF] via-[#ECFDF5] to-[#FEF9C3] p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold text-[#0B3D7A]">
              {t.home.repairHighlightsTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#1A3552]">
              Easy repair booking (no OTP required) with transparent Repair Charge + Service Charge
              quotations shared directly on WhatsApp!
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["TV", "Washing Machine", "Refrigerator", "AC", "Microwave", "Other Appliances"].map(
                (cat) => {
                  const theme = getCategoryTheme(cat);
                  return (
                    <span
                      key={cat}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${theme.badgeBg} ${theme.badgeText} ${theme.borderAccent}`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {cat}
                    </span>
                  );
                }
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/repairs"
              className="rounded-xl bg-[#EA580C] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#C2410C]"
            >
              {t.nav.repairs}
            </Link>
            <Link
              href="/repairs/track"
              className="rounded-xl bg-[#6D28D9] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#5B21B6]"
            >
              {t.nav.trackRepair}
            </Link>
            <a
              href={buildWhatsAppUrl("Namaste, I need appliance repair service.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#15803D]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp Repair Desk
            </a>
          </div>
        </div>
      </section>

      {/* Honest Verified Shop Media Section */}
      <div className="mt-12">
        <VerifiedShopMediaGallery
          title={t.home.shopGalleryTitle}
          emptyNotice={t.home.shopGalleryPending}
        />
      </div>
    </div>
  );
}
