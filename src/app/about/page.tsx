"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { COMPANY_NAME, STORE_INFO } from "@/lib/config";

export default function AboutPage() {
  const { t } = useApp();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black text-[#0B3D7A]">{t.about.title}</h1>
      <p className="mt-4 text-base leading-relaxed text-[#1F344D]">{t.about.intro}</p>

      <section className="mt-8 rounded-2xl border border-[#C9DFEE] bg-white p-6 shadow-2xs">
        <h2 className="text-xl font-extrabold text-[#1256A4]">{t.about.missionTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#334B63]">{t.about.missionBody}</p>
      </section>

      <section className="mt-6 rounded-2xl border border-[#C9DFEE] bg-white p-6 shadow-2xs">
        <h2 className="text-xl font-extrabold text-[#1256A4]">{t.about.servicesTitle}</h2>
        <ul className="mt-3 space-y-2.5 text-sm text-[#1F344D]">
          {t.about.servicesList.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1256A4]" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-2xl border-2 border-[#FFDC43] bg-[#FFFBEB] p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#0B3D7A]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-extrabold text-[#0B1F3A]">
              {t.about.verifyChecklistTitle}
            </h2>
            <p className="mt-1 text-sm text-[#2D3D4E]">{t.about.verifyChecklistBody}</p>
            <p className="mt-2 text-xs font-semibold text-[#0B3D7A]">
              {COMPANY_NAME} • {STORE_INFO.address} • {STORE_INFO.phoneDisplay}
            </p>
          </div>
        </div>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/catalogue" className="rounded-xl bg-[#1256A4] px-5 py-3 text-sm font-bold text-white">
          {t.nav.catalogue}
        </Link>
        <Link href="/contact" className="rounded-xl bg-[#FFDC43] px-5 py-3 text-sm font-extrabold text-[#0B1F3A]">
          {t.nav.contact}
        </Link>
      </div>
    </div>
  );
}
