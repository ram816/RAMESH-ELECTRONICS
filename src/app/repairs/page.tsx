"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageCircle, Upload, Wrench } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { buildWhatsAppUrl } from "@/lib/config";
import { APPLIANCE_CATEGORIES } from "@/lib/types";

interface RepairSuccessState {
  bookingId: string;
  trackingToken: string;
  status: string;
  phone: string;
  appliance: string;
  brand: string;
  fault: string;
}

export default function RepairBookingPage() {
  const { t } = useApp();

  const [serviceType, setServiceType] = useState<"shop" | "home">("shop");
  const [applianceCategory, setApplianceCategory] = useState<string>("TV");
  const [brand, setBrand] = useState("");
  const [faultDescription, setFaultDescription] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [serviceAddress, setServiceAddress] = useState("");
  const [preferredSlot, setPreferredSlot] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoConsent, setPhotoConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState<RepairSuccessState | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (photoFile && !photoConsent) {
      setErrorMsg(t.errors.photoConsentRequired);
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("service_type", serviceType);
      formData.set("appliance_category", applianceCategory);
      formData.set("brand", brand);
      formData.set("fault_description", faultDescription);
      formData.set("customer_name", customerName);
      formData.set("customer_phone", customerPhone);
      formData.set("service_address", serviceAddress);
      formData.set("preferred_slot", preferredSlot);
      formData.set("photo_consent", String(photoConsent));
      if (photoFile) {
        formData.set("fault_photo", photoFile);
      }

      const res = await fetch("/api/repairs", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || t.errors.serverError);
      } else {
        setSuccess({
          bookingId: data.bookingId,
          trackingToken: data.trackingToken,
          status: data.status,
          phone: customerPhone,
          appliance: applianceCategory,
          brand,
          fault: faultDescription,
        });
      }
    } catch {
      setErrorMsg(t.errors.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    const waText = `Namaste RAMESH ELECTRONICS AND HOME APPLIANCES! My repair request is registered.\nToken: ${success.trackingToken}\nAppliance: ${success.brand} ${success.appliance}\nProblem: ${success.fault}\nPlease send me the Repair + Service Charge quotation on WhatsApp.`;
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div
          data-testid="repair-booking-success"
          className="rounded-3xl border-2 border-[#0D9488] bg-white p-6 shadow-sm sm:p-8 space-y-4"
        >
          <p className="flex items-center gap-2 text-lg font-black text-emerald-800">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            {t.repairs.bookingSuccessTitle}
          </p>

          <div className="rounded-2xl border-2 border-[#FFDC43] bg-[#FFFBEB] p-4">
            <p className="text-xs font-bold uppercase text-[#0B3D7A]">
              {t.repairs.trackingTokenLabel}
            </p>
            <p
              data-testid="repair-tracking-token"
              className="mt-1 font-mono text-lg font-black tracking-wider text-[#0B1F3A] select-all"
            >
              {success.trackingToken}
            </p>
            <p className="mt-2 text-xs text-[#2D3D4E]">
              Easy tracking — no OTP required! Use this token and your mobile number anytime to
              check status and view your Repair Charge + Service Charge quotation.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={buildWhatsAppUrl(waText)}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="repair-whatsapp-send-btn"
              className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#15803D]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Send Problem on WhatsApp
            </a>
            <Link
              href={`/repairs/track?token=${encodeURIComponent(success.trackingToken)}&phone=${encodeURIComponent(
                success.phone
              )}`}
              data-testid="goto-repair-track-link"
              className="rounded-xl bg-[#1256A4] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#0B3D7A]"
            >
              View Status &amp; Quotation (No OTP)
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-r from-[#EA580C] via-[#E11D48] to-[#6D28D9] p-6 text-white shadow-md">
        <div className="flex items-center gap-2">
          <Wrench className="h-6 w-6 text-[#FFDC43]" aria-hidden="true" />
          <h1 className="text-3xl font-black">{t.repairs.title}</h1>
        </div>
        <p className="mt-2 text-sm text-[#FFF7ED]">
          TV, Washing Machine, Refrigerator, AC, Microwave &amp; Other Appliances — Simple booking
          (no OTP needed!) with Repair Charge + Service Charge quotation sent directly on WhatsApp.
        </p>
      </div>

      {/* Quick WhatsApp-Only Help Box */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#6EE7B7] bg-[#ECFDF5] p-4">
        <p className="text-xs font-bold text-[#065F46]">
          Prefer messaging directly? Report your appliance problem directly on WhatsApp (no phone
          calls needed).
        </p>
        <a
          href={buildWhatsAppUrl("Namaste, I have an appliance repair problem. Please help.")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#15803D]"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          WhatsApp Problem
        </a>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-3xl border-2 border-[#C9DFEE] bg-white p-6 shadow-xs space-y-5"
      >
        {/* Service Type */}
        <fieldset>
          <legend className="text-xs font-bold uppercase text-[#0B3D7A]">
            {t.repairs.serviceTypeLabel} *
          </legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {(["shop", "home"] as const).map((type) => (
              <label
                key={type}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border-2 p-3 text-sm font-bold ${
                  serviceType === type
                    ? "border-[#0D9488] bg-[#CCFBF1] text-[#115E59]"
                    : "border-[#C9DFEE] bg-white text-[#334B63]"
                }`}
              >
                <input
                  type="radio"
                  name="service_type"
                  value={type}
                  checked={serviceType === type}
                  onChange={() => setServiceType(type)}
                  className="h-4 w-4 accent-[#0D9488]"
                />
                {type === "shop" ? t.repairs.shopService : t.repairs.homeService}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Appliance details (PCB & Model Number removed per owner requirement) */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rep-cat" className="block text-xs font-bold text-[#0B3D7A]">
              {t.repairs.applianceLabel} *
            </label>
            <select
              id="rep-cat"
              value={applianceCategory}
              onChange={(e) => setApplianceCategory(e.target.value)}
              data-testid="repair-category-select"
              className="mt-1 w-full rounded-lg border border-[#C9DFEE] bg-white px-3 py-2 text-sm"
            >
              {APPLIANCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rep-brand" className="block text-xs font-bold text-[#0B3D7A]">
              {t.repairs.brandLabel} *
            </label>
            <input
              id="rep-brand"
              required
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="LG, Samsung, Voltas, Whirlpool..."
              className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="rep-fault" className="block text-xs font-bold text-[#0B3D7A]">
            {t.repairs.faultLabel} *
          </label>
          <textarea
            id="rep-fault"
            required
            minLength={8}
            rows={3}
            value={faultDescription}
            onChange={(e) => setFaultDescription(e.target.value)}
            placeholder={t.repairs.faultPlaceholder}
            className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
          />
        </div>

        {/* Optional Fault Photo + Explicit Consent */}
        <div className="rounded-2xl border border-[#C4B5FD] bg-[#F5F3FF] p-4 space-y-3">
          <label
            htmlFor="rep-photo"
            className="flex items-center gap-1.5 text-xs font-bold text-[#5B21B6]"
          >
            <Upload className="h-4 w-4 text-[#6D28D9]" aria-hidden="true" />
            {t.repairs.photoLabel}
          </label>
          <input
            id="rep-photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
            className="block w-full text-xs text-[#334B63]"
          />
          <p className="text-[11px] text-[#4C1D95]">{t.repairs.photoHelp}</p>
          <label className="flex items-start gap-2 text-xs text-[#0F2238]">
            <input
              type="checkbox"
              checked={photoConsent}
              onChange={(e) => setPhotoConsent(e.target.checked)}
              data-testid="repair-photo-consent"
              className="mt-0.5 h-4 w-4 accent-[#6D28D9]"
            />
            <span>{t.repairs.photoConsentLabel}</span>
          </label>
        </div>

        {/* Contact Details */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rep-name" className="block text-xs font-bold text-[#0B3D7A]">
              {t.repairs.customerNameLabel} *
            </label>
            <input
              id="rep-name"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="rep-phone" className="block text-xs font-bold text-[#0B3D7A]">
              WhatsApp Mobile Number (+91) *
            </label>
            <input
              id="rep-phone"
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="9876543210"
              className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="rep-address" className="block text-xs font-bold text-[#0B3D7A]">
              {t.repairs.addressLabel} {serviceType === "home" ? "*" : ""}
            </label>
            <input
              id="rep-address"
              required={serviceType === "home"}
              value={serviceAddress}
              onChange={(e) => setServiceAddress(e.target.value)}
              placeholder="House no, Street, Ramdurg 591123"
              className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="rep-slot" className="block text-xs font-bold text-[#0B3D7A]">
              {t.repairs.preferredSlotLabel}
            </label>
            <input
              id="rep-slot"
              value={preferredSlot}
              onChange={(e) => setPreferredSlot(e.target.value)}
              placeholder="e.g., Tomorrow 11:00 AM - 2:00 PM"
              className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
            />
          </div>
        </div>

        {errorMsg && (
          <p
            role="alert"
            data-testid="repair-form-error"
            className="rounded-lg bg-red-50 p-3 text-xs font-bold text-red-800"
          >
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          data-testid="repair-submit-btn"
          className="w-full rounded-xl bg-gradient-to-r from-[#1256A4] to-[#0D9488] px-6 py-3.5 text-sm font-extrabold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : t.repairs.submitBooking}
        </button>
      </form>
    </div>
  );
}
