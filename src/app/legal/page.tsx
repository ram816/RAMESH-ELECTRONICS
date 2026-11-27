"use client";

import React, { useState } from "react";
import { ShieldAlert, CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { COMPANY_NAME, STORE_INFO } from "@/lib/config";

export default function LegalPage() {
  const { t } = useApp();
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const handleDeletionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/legal/deletion-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, email, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrMsg(data.error || t.errors.invalidPhone);
      } else {
        setStatusMsg(`${data.message} (Ref: ${data.requestId})`);
        setPhone("");
        setEmail("");
        setReason("");
      }
    } catch {
      setErrMsg(t.errors.networkError);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <h1 className="text-3xl font-black text-[#0B3D7A]">{t.legal.title}</h1>

      <div className="flex items-start gap-3 rounded-2xl border-2 border-[#FFDC43] bg-[#FFFBEB] p-4 text-sm text-[#0B1F3A]">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#1256A4]" aria-hidden="true" />
        <p className="font-semibold">{t.banners.legalReviewNotice}</p>
      </div>

      <section id="privacy" className="rounded-2xl border border-[#C9DFEE] bg-white p-6 space-y-2 text-sm text-[#1F344D]">
        <h2 className="text-xl font-extrabold text-[#1256A4]">{t.legal.privacy}</h2>
        <p>
          <strong>{COMPANY_NAME}</strong> collects only the minimum personal data strictly required to fulfill orders, issue GST-compliant invoices, and coordinate appliance repairs (name, mobile number, delivery/service address, and optional fault photos with explicit consent).
        </p>
        <p>
          <strong>No Card or UPI PIN Storage:</strong> Online payments are processed exclusively through an RBI-compliant Indian payment gateway (Razorpay). We never collect, view, or store card numbers, CVV, or UPI PINs.
        </p>
        <p>
          <strong>Optional Marketing Consent:</strong> Promotional messages are strictly opt-in (unchecked by default) and revocable at any time.
        </p>
        <p>
          <strong>Retention &amp; Deletion (DPDP Act 2023):</strong> Operational repair photos are purged after service completion and warranty closure; tax invoices are retained strictly for statutory GST periods; all other personal data can be deleted or anonymized upon request below.
        </p>
      </section>

      <section id="terms" className="rounded-2xl border border-[#C9DFEE] bg-white p-6 space-y-2 text-sm text-[#1F344D]">
        <h2 className="text-xl font-extrabold text-[#1256A4]">{t.legal.terms}</h2>
        <p>
          All product listings display actual SKUs, model numbers, MRP, and GST-inclusive selling prices. Orders are confirmed only after server-verified payment gateway confirmation. We prohibit fake reviews and publish only licensed/authorized product and showroom media.
        </p>
      </section>

      <section id="shipping" className="rounded-2xl border border-[#C9DFEE] bg-white p-6 space-y-2 text-sm text-[#1F344D]">
        <h2 className="text-xl font-extrabold text-[#1256A4]">{t.legal.shipping}</h2>
        <p>
          Local Ramdurg (PIN 591123) delivery is coordinated directly by store staff; outstation Karnataka/India shipping timelines and charges are disclosed clearly before payment. Heavy appliances require safe delivery inspection at receipt.
        </p>
      </section>

      <section id="returns" className="rounded-2xl border border-[#C9DFEE] bg-white p-6 space-y-2 text-sm text-[#1F344D]">
        <h2 className="text-xl font-extrabold text-[#1256A4]">{t.legal.returns}</h2>
        <p>
          Orders may be cancelled prior to dispatch. Damaged-on-arrival or incorrect SKU deliveries must be reported within 48 hours of delivery with invoice and unboxing evidence. Verified refunds are processed back to the original payment method per RBI/gateway timelines (typically 5–7 business days).
        </p>
      </section>

      <section id="warranty" className="rounded-2xl border border-[#C9DFEE] bg-white p-6 space-y-2 text-sm text-[#1F344D]">
        <h2 className="text-xl font-extrabold text-[#1256A4]">{t.legal.warranty}</h2>
        <p>
          New appliances carry standard manufacturer warranty as stated on the official brand warranty card and GST invoice. We never promise unverified extended warranties.
        </p>
      </section>

      <section id="repair-terms" className="rounded-2xl border border-[#C9DFEE] bg-white p-6 space-y-2 text-sm text-[#1F344D]">
        <h2 className="text-xl font-extrabold text-[#1256A4]">{t.legal.repairTerms}</h2>
        <p>
          Repairs proceed only after technician physical diagnosis, itemized Repair Charge + Service Charge quotation approval, and customer confirmation via our tracking portal (tracking token + registered mobile number, no OTP required) or WhatsApp. Customers should never attempt hazardous electrical or refrigerant repairs themselves.
        </p>
      </section>

      <section id="compliance" className="rounded-2xl border border-[#C9DFEE] bg-white p-6 space-y-2 text-sm text-[#1F344D]">
        <h2 className="text-xl font-extrabold text-[#1256A4]">{t.legal.compliance}</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Legal Entity Name: <strong>{COMPANY_NAME}</strong></li>
          <li>Principal Place of Business: {STORE_INFO.address} (Owner verification required before launch)</li>
          <li>GSTIN: <code>{STORE_INFO.gstin}</code></li>
          <li>Legal Metrology (Packaged Commodities) disclosures: MRP (inclusive of all taxes), HSN code, net quantity, and country of origin are displayed on every product detail page.</li>
          <li>Grievance Officer Contact: Owner / Store Manager, {COMPANY_NAME}, {STORE_INFO.address}, Phone: {STORE_INFO.phoneDisplay}. Acknowledgement within 48 hours, resolution within 30 days under Consumer Protection (E-Commerce) Rules, 2020.</li>
        </ul>
      </section>

      <section id="deletion" className="rounded-2xl border border-[#1256A4] bg-[#F8FBFF] p-6">
        <h2 className="text-xl font-extrabold text-[#0B3D7A]">{t.legal.deletionRequest}</h2>
        <p className="mt-1 text-xs text-[#425466]">
          Submit a request to anonymize or delete your personal contact records (excluding statutory GST invoice records mandated by Indian tax law).
        </p>
        <form onSubmit={handleDeletionSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="del-phone" className="block text-xs font-bold text-[#0B3D7A]">
              {t.cart.phone} *
            </label>
            <input
              id="del-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 9876543210"
              className="mt-1 w-full rounded-lg border border-[#C9DFEE] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="del-email" className="block text-xs font-bold text-[#0B3D7A]">
              {t.cart.emailOptional}
            </label>
            <input
              id="del-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C9DFEE] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="del-reason" className="block text-xs font-bold text-[#0B3D7A]">
              Details / Reason (Optional)
            </label>
            <textarea
              id="del-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C9DFEE] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-xl bg-[#1256A4] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0B3D7A]"
            >
              Submit Deletion Request
            </button>
          </div>
        </form>
        {statusMsg && (
          <p role="status" className="mt-3 flex items-center gap-2 text-sm font-bold text-green-800">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {statusMsg}
          </p>
        )}
        {errMsg && (
          <p role="alert" className="mt-3 text-sm font-bold text-red-700">
            {errMsg}
          </p>
        )}
      </section>
    </div>
  );
}
