"use client";

import React from "react";
import { Clock, ExternalLink, MapPin, MessageCircle, ShieldAlert } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { VerifiedShopMediaGallery } from "@/components/VerifiedShopMediaGallery";
import { buildWhatsAppUrl, COMPANY_NAME, STORE_INFO } from "@/lib/config";

export default function ContactPage() {
  const { t } = useApp();
  const mapSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${COMPANY_NAME}, ${STORE_INFO.mapQuery}`
  )}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-r from-[#1256A4] via-[#0D9488] to-[#16A34A] p-6 text-white shadow-md">
        <h1 className="text-3xl font-black">{t.contact.title}</h1>
        <p className="mt-2 text-sm text-[#E1F4FF]">
          All product inquiries, repair problems, and quotations are handled exclusively on{" "}
          <strong>WhatsApp</strong> — please do not place voice calls so we can serve every
          customer faster with photos &amp; written quotations.
        </p>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-2xl border-2 border-[#FFDC43] bg-[#FFFBEB] p-4 text-sm text-[#0B1F3A]">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]" aria-hidden="true" />
        <p className="font-semibold">{t.contact.verifyReminder}</p>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="space-y-5 rounded-2xl border-2 border-[#6EE7B7] bg-white p-6 shadow-xs">
          <h2 className="text-lg font-extrabold text-[#1256A4]">{COMPANY_NAME}</h2>

          <div className="rounded-2xl border-2 border-[#16A34A] bg-[#ECFDF5] p-4 space-y-2">
            <p className="flex items-center gap-2 text-xs font-extrabold uppercase text-[#065F46]">
              <MessageCircle className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
              WhatsApp-Only Customer Service (No Calls)
            </p>
            <p className="text-xs text-[#065F46]">
              Send your appliance photo, complaint, or product question on WhatsApp to get a quick
              written reply and quotation.
            </p>
            <a
              href={buildWhatsAppUrl(
                "Namaste RAMESH ELECTRONICS AND HOME APPLIANCES, I have a question / repair request."
              )}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="contact-whatsapp-btn"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#15803D]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Message on WhatsApp ({STORE_INFO.phoneDisplay})
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="flex items-start gap-3">
            <MapPin className="mt-1 h-5 w-5 text-[#6D28D9]" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold uppercase text-[#5A6D82]">{t.contact.addressLabel}</p>
              <p className="text-sm font-semibold text-[#0F2238]">{STORE_INFO.address}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="mt-1 h-5 w-5 text-[#EA580C]" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold uppercase text-[#5A6D82]">{t.contact.hoursLabel}</p>
              <p className="text-sm text-[#0F2238]">{t.contact.hoursValue}</p>
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl border-2 border-[#93C5FD] bg-white p-6 shadow-xs">
          <div>
            <h2 className="text-lg font-extrabold text-[#1256A4]">{t.contact.mapTitle}</h2>
            <div className="mt-3 overflow-hidden rounded-xl border border-[#C9DFEE] bg-[#E1F4FF]">
              <iframe
                title={t.contact.mapTitle}
                src="https://www.openstreetmap.org/export/embed.html?bbox=75.28%2C15.90%2C75.38%2C15.98&layer=mapnik&marker=15.944%2C75.329"
                className="h-56 w-full border-0"
                loading="lazy"
              />
            </div>
          </div>
          <a
            href={mapSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1256A4] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0B3D7A]"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            {t.contact.openInMaps}
          </a>
        </section>
      </div>

      <div className="mt-8">
        <VerifiedShopMediaGallery
          title={t.contact.mediaSectionTitle}
          emptyNotice={t.contact.mediaPendingNotice}
        />
      </div>
    </div>
  );
}
