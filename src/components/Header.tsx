"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, MessageCircle, ShoppingCart, X } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { BrandLogo } from "@/components/BrandLogo";
import { buildWhatsAppUrl } from "@/lib/config";
import { SUPPORTED_LANGUAGES } from "@/lib/i18n/translations";

export function Header() {
  const { language, setLanguage, t, cartCount, appMode } = useApp();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navItems = [
    { href: "/", label: t.nav.home, exact: true },
    { href: "/catalogue", label: t.nav.catalogue, exact: false },
    { href: "/repairs", label: t.nav.repairs, exact: true },
    { href: "/repairs/track", label: t.nav.trackRepair, exact: true },
    { href: "/about", label: t.nav.about, exact: true },
    { href: "/contact", label: t.nav.contact, exact: true },
    { href: "/admin", label: t.nav.admin, exact: false },
  ];

  const isActive = (item: { href: string; exact: boolean }) => {
    if (!pathname) return false;
    return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#B7DDF5] bg-[#E1F4FF] shadow-xs">
      {/* Explicit Sandbox Mode Banner (never hidden in sandbox) */}
      {appMode === "sandbox" && (
        <div
          role="status"
          data-testid="sandbox-banner"
          className="bg-[#0B3D7A] px-3 py-1.5 text-center text-xs font-medium text-white"
        >
          <span className="mr-2 inline-block rounded bg-[#FFDC43] px-1.5 py-0.5 font-extrabold text-[#0B1F3A]">
            SANDBOX
          </span>
          {t.banners.sandboxMode}
        </div>
      )}

      {/* Top Row: Brand Lockup + Language Switcher + WhatsApp Only + Cart */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6">
        <Link
          href="/"
          className="min-w-0 flex-1 rounded-lg focus-visible:outline-2 focus-visible:outline-[#1256A4] lg:flex-none"
          aria-label={t.meta.title}
        >
          <BrandLogo />
        </Link>

        {/* Right Utility Bar */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Language Switcher */}
          <div
            role="group"
            aria-label={t.a11y.languageSwitcher}
            className="inline-flex rounded-lg border border-[#1256A4]/30 bg-white p-0.5"
          >
            {SUPPORTED_LANGUAGES.map((lang) => {
              const selected = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  aria-pressed={selected}
                  data-testid={`lang-btn-${lang.code}`}
                  className={`whitespace-nowrap rounded-md px-1.5 py-1 text-[11px] font-bold transition-colors sm:px-2.5 sm:text-xs ${
                    selected
                      ? "bg-[#1256A4] text-white"
                      : "text-[#0B2D57] hover:bg-[#E1F4FF]"
                  }`}
                  title={lang.nativeLabel}
                >
                  {lang.shortLabel}
                </button>
              );
            })}
          </div>

          <a
            href={buildWhatsAppUrl("Namaste RAMESH ELECTRONICS AND HOME APPLIANCES, I need help.")}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="header-whatsapp-btn"
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#16A34A] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#15803D] md:inline-flex"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            WhatsApp Only
          </a>

          <Link
            href="/cart"
            aria-label={`${t.a11y.openCart} (${cartCount})`}
            data-testid="nav-cart-link"
            className="relative inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-[#1256A4] px-2.5 py-1.5 text-sm font-bold text-white hover:bg-[#0B3D7A] sm:gap-1.5 sm:px-3 sm:py-2"
          >
            <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t.nav.cart}</span>
            <span
              data-testid="cart-badge"
              className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#FFDC43] px-1.5 py-0.5 text-xs font-extrabold text-[#0B1F3A]"
            >
              {cartCount}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t.a11y.closeMenu : t.a11y.openMenu}
            data-testid="mobile-menu-toggle"
            className="inline-flex items-center justify-center rounded-lg border border-[#1256A4]/30 bg-white p-1.5 text-[#0B3D7A] sm:p-2 lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Dedicated Single-Line Desktop Nav Row (Prevents clipping/wrapping in EN, HI & KN) */}
      <div className="hidden border-t border-[#B7DDF5]/80 bg-[#D6EEFF]/80 lg:block">
        <nav
          aria-label={t.a11y.mainNav}
          className="mx-auto flex max-w-7xl flex-wrap items-center gap-1.5 px-6 py-1.5"
        >
          {navItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-bold transition-colors ${
                  active
                    ? "bg-[#1256A4] text-white shadow-2xs"
                    : "text-[#0B2D57] hover:bg-[#BFE4FC]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <nav
          aria-label={t.a11y.mainNav}
          className="border-t border-[#B7DDF5] bg-[#E1F4FF] px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-lg px-3 py-2.5 text-sm font-bold ${
                    active ? "bg-[#1256A4] text-white" : "text-[#0B2D57] hover:bg-[#CBE9FC]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <a
              href={buildWhatsAppUrl("Namaste RAMESH ELECTRONICS AND HOME APPLIANCES, I need help.")}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-3 py-2.5 text-sm font-extrabold text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp Support (No Calls)
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
