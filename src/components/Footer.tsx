"use client";

import React from "react";
import Link from "next/link";
import { MapPin, MessageCircle, ShieldAlert } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { buildWhatsAppUrl, COMPANY_NAME, STORE_INFO } from "@/lib/config";

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="mt-16 border-t-4 border-[#FFDC43] bg-[#0B2D57] text-[#E8F4FD]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-[#FFDC43]/50 bg-[#1256A4]/50 p-3.5 text-xs text-white">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#FFDC43]" aria-hidden="true" />
          <p>{t.banners.ownerVerifyNotice}</p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-[#FFDC43]">
              {COMPANY_NAME}
            </h2>
            <p className="mt-2 text-sm text-[#D5E9FA]">{t.meta.tagline}</p>
            <div className="mt-4 space-y-2 text-sm">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#FFDC43]" aria-hidden="true" />
                <span>{STORE_INFO.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                <a
                  href={buildWhatsAppUrl("Namaste RAMESH ELECTRONICS AND HOME APPLIANCES, I have a query.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#86EFAC] underline hover:text-[#FFDC43]"
                >
                  WhatsApp Only Support (No Phone Calls)
                </a>
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#FFDC43]">
              {t.nav.catalogue} &amp; {t.nav.repairs}
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/catalogue" className="hover:text-[#FFDC43] hover:underline">
                  {t.nav.catalogue}
                </Link>
              </li>
              <li>
                <Link href="/repairs" className="hover:text-[#FFDC43] hover:underline">
                  {t.nav.repairs}
                </Link>
              </li>
              <li>
                <Link href="/repairs/track" className="hover:text-[#FFDC43] hover:underline">
                  {t.nav.trackRepair}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#FFDC43] hover:underline">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#FFDC43] hover:underline">
                  {t.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#FFDC43]">
              {t.legal.title}
            </h3>
            <ul className="mt-3 space-y-1.5 text-sm">
              <li>
                <Link href="/legal#privacy" className="hover:text-[#FFDC43] hover:underline">
                  {t.legal.privacy}
                </Link>
              </li>
              <li>
                <Link href="/legal#terms" className="hover:text-[#FFDC43] hover:underline">
                  {t.legal.terms}
                </Link>
              </li>
              <li>
                <Link href="/legal#shipping" className="hover:text-[#FFDC43] hover:underline">
                  {t.legal.shipping}
                </Link>
              </li>
              <li>
                <Link href="/legal#returns" className="hover:text-[#FFDC43] hover:underline">
                  {t.legal.returns}
                </Link>
              </li>
              <li>
                <Link href="/legal#warranty" className="hover:text-[#FFDC43] hover:underline">
                  {t.legal.warranty}
                </Link>
              </li>
              <li>
                <Link href="/legal#repair-terms" className="hover:text-[#FFDC43] hover:underline">
                  {t.legal.repairTerms}
                </Link>
              </li>
              <li>
                <Link href="/legal#compliance" className="hover:text-[#FFDC43] hover:underline">
                  {t.legal.compliance}
                </Link>
              </li>
              <li>
                <Link href="/legal#deletion" className="hover:text-[#FFDC43] hover:underline">
                  {t.legal.deletionRequest}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-white/15 pt-5 text-xs text-[#BFD9EE] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {COMPANY_NAME}. GSTIN: {STORE_INFO.gstin}.</p>
          <p>{t.banners.legalReviewNotice}</p>
        </div>
      </div>
    </footer>
  );
}
