"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle, Search, ShoppingCart } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { buildWhatsAppUrl } from "@/lib/config";
import { computeDiscountPercent, formatInr } from "@/lib/commerce/pricing";
import { getProductLocalizedText } from "@/lib/i18n/translations";
import { getCategoryTheme } from "@/lib/ui/category-colors";
import type { Product } from "@/lib/types";

export default function CataloguePage() {
  const { language, t, addToCart } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [brand, setBrand] = useState("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState("featured");

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category !== "all") params.set("category", category);
    if (brand !== "all") params.set("brand", brand);
    if (inStockOnly) params.set("inStock", "true");
    if (sort !== "featured") params.set("sort", sort);

    setLoading(true);
    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        setProducts(Array.isArray(data.products) ? data.products : []);
        if (data.facets) {
          setCategories(data.facets.categories || []);
          setBrands(data.facets.brands || []);
        }
      })
      .finally(() => setLoading(false));
  }, [q, category, brand, inStockOnly, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-r from-[#1256A4] via-[#0D9488] to-[#6D28D9] p-6 text-white shadow-md">
        <h1 className="text-3xl font-black">{t.catalogue.title}</h1>
        <p className="mt-1 text-xs font-semibold text-[#E1F4FF]">
          {t.catalogue.sampleRecordNotice}
        </p>
        {/* Quick Colorful Category Chips */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
              category === "all"
                ? "bg-[#FFDC43] text-[#0B1F3A]"
                : "bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            {t.catalogue.allCategories}
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                category === c
                  ? "bg-[#FFDC43] text-[#0B1F3A]"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <section
        aria-label="Catalogue filters"
        className="mt-6 grid gap-3 rounded-2xl border-2 border-[#C9DFEE] bg-white p-4 shadow-2xs sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="relative lg:col-span-2">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#5A6D82]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.catalogue.searchPlaceholder}
            aria-label={t.a11y.searchProducts}
            data-testid="catalogue-search"
            className="w-full rounded-lg border border-[#C9DFEE] py-2 pl-9 pr-3 text-sm text-[#0F2238]"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label={t.catalogue.allCategories}
          data-testid="catalogue-category-filter"
          className="rounded-lg border border-[#C9DFEE] bg-white px-3 py-2 text-sm text-[#0F2238]"
        >
          <option value="all">{t.catalogue.allCategories}</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          aria-label={t.catalogue.allBrands}
          className="rounded-lg border border-[#C9DFEE] bg-white px-3 py-2 text-sm text-[#0F2238]"
        >
          <option value="all">{t.catalogue.allBrands}</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label={t.catalogue.sortLabel}
          className="rounded-lg border border-[#C9DFEE] bg-white px-3 py-2 text-sm text-[#0F2238]"
        >
          <option value="featured">{t.catalogue.sortFeatured}</option>
          <option value="price_asc">{t.catalogue.sortPriceAsc}</option>
          <option value="price_desc">{t.catalogue.sortPriceDesc}</option>
        </select>

        <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0B3D7A] sm:col-span-2 lg:col-span-5">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="h-4 w-4 accent-[#1256A4]"
          />
          {t.catalogue.inStockOnly}
        </label>
      </section>

      {/* Product Grid */}
      {loading ? (
        <p className="mt-8 text-sm font-semibold text-[#425466]">Loading catalogue...</p>
      ) : products.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-[#C9DFEE] bg-white p-8 text-center text-sm font-semibold text-[#425466]">
          {t.catalogue.noProducts}
        </p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const loc = getProductLocalizedText(product, language);
            const disc = computeDiscountPercent(product.mrp_paise, product.price_paise);
            const theme = getCategoryTheme(product.category);

            return (
              <article
                key={product.id}
                data-testid={`product-card-${product.sku}`}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border-2 bg-white shadow-xs ${theme.borderAccent}`}
              >
                <div>
                  {product.primary_image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.primary_image_url}
                      alt={loc.name}
                      data-testid={`product-img-${product.sku}`}
                      className="h-52 w-full object-cover"
                    />
                  ) : (
                    <div
                      className={`flex h-36 flex-col justify-between bg-gradient-to-br p-4 text-white ${theme.gradientBg}`}
                    >
                      <span className="self-start rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-extrabold">
                        {theme.shortLabel} • {product.brand}
                      </span>
                      <p className="text-xs font-bold text-[#FFDC43]">
                        {product.sku} • {product.model_number}
                      </p>
                    </div>
                  )}

                  <div className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                      <span className={`rounded-md px-2.5 py-0.5 ${theme.badgeBg} ${theme.badgeText}`}>
                        {product.brand} • {product.category}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 ${
                          product.stock_qty > 0
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-red-100 text-red-900"
                        }`}
                      >
                        {product.stock_qty > 0
                          ? `${t.catalogue.inStock} (${product.stock_qty})`
                          : t.catalogue.outOfStock}
                      </span>
                    </div>

                    <h2 className="mt-3 text-base font-extrabold text-[#0F2238]">
                      <Link
                        href={`/catalogue/${product.slug}`}
                        className="hover:text-[#1256A4] hover:underline"
                      >
                        {loc.name}
                      </Link>
                    </h2>

                    <p className="mt-1.5 text-xs text-[#425466]">
                      {t.catalogue.skuLabel}: <code>{product.sku}</code> | {t.catalogue.modelLabel}:{" "}
                      <strong>{product.model_number}</strong>
                    </p>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#334B63]">
                      {loc.description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-baseline gap-2">
                      <span className="text-xl font-black text-[#1256A4]">
                        {formatInr(product.price_paise)}
                      </span>
                      {product.mrp_paise > product.price_paise && (
                        <>
                          <span className="text-xs text-[#5A6D82] line-through">
                            {t.catalogue.mrpLabel} {formatInr(product.mrp_paise)}
                          </span>
                          <span className="rounded bg-[#FFDC43] px-1.5 py-0.5 text-[11px] font-extrabold text-[#0B1F3A]">
                            {disc}% {t.catalogue.offLabel}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-[#425466]">
                      {t.catalogue.gstIncluded} ({product.gst_rate_pct}%)
                    </p>
                  </div>
                </div>

                <div className="space-y-2 px-5 pb-5">
                  <div className="flex gap-2">
                    <Link
                      href={`/catalogue/${product.slug}`}
                      data-testid={`view-product-${product.sku}`}
                      className="flex-1 rounded-xl border border-[#1256A4] px-3 py-2.5 text-center text-xs font-bold text-[#1256A4] hover:bg-[#E1F4FF]"
                    >
                      {t.catalogue.viewDetails}
                    </Link>
                    <button
                      type="button"
                      disabled={product.stock_qty <= 0}
                      onClick={() => addToCart(product, 1)}
                      data-testid={`add-to-cart-${product.sku}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1256A4] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#0B3D7A] disabled:opacity-50"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.catalogue.addToCart}
                    </button>
                  </div>
                  <a
                    href={buildWhatsAppUrl(
                      `Namaste, I am interested in ${product.name_en} (SKU: ${product.sku}, Price: ${formatInr(
                        product.price_paise
                      )}).`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#15803D]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Ask on WhatsApp
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
