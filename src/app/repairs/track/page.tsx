"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MessageCircle, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { buildWhatsAppUrl } from "@/lib/config";
import { formatInr } from "@/lib/commerce/pricing";
import { REPAIR_STATUSES, type RepairBooking } from "@/lib/types";

function RepairTrackInner() {
  const searchParams = useSearchParams();
  const { t } = useApp();

  const [trackingToken, setTrackingToken] = useState(searchParams.get("token") || "");
  const [phone, setPhone] = useState(searchParams.get("phone") || "");
  const [booking, setBooking] = useState<RepairBooking | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const lookupRepair = async (tok: string, ph: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/repairs/track?token=${encodeURIComponent(tok.trim())}&phone=${encodeURIComponent(
          ph.trim()
        )}`
      );
      const data = await res.json();
      if (!res.ok) {
        setBooking(null);
        setErrorMsg(data.error || "Could not find repair record. Check token and mobile number.");
      } else {
        setBooking(data.booking as RepairBooking);
      }
    } catch {
      setErrorMsg(t.errors.networkError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialToken = searchParams.get("token");
    const initialPhone = searchParams.get("phone");
    if (initialToken && initialPhone) {
      void lookupRepair(initialToken, initialPhone);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await lookupRepair(trackingToken, phone);
  };

  const handleApproveQuotation = async () => {
    setErrorMsg(null);
    try {
      const res = await fetch("/api/repairs/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingToken,
          phone,
          decision: "approve",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || t.errors.serverError);
        return;
      }
      setBooking(data.booking as RepairBooking);
      setStatusMsg(t.repairs.estimateApprovedMsg);
    } catch {
      setErrorMsg(t.errors.networkError);
    }
  };

  const currentIdx = booking ? REPAIR_STATUSES.indexOf(booking.status) : -1;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-[#6D28D9] via-[#1256A4] to-[#0D9488] p-6 text-white shadow-md">
        <h1 className="text-3xl font-black">Easy Repair Status &amp; Quotation</h1>
        <p className="mt-1 text-sm text-[#E1F4FF]">
          No OTP needed — simply enter your Repair Token and Registered Mobile Number to view live
          status and your Repair Charge + Service Charge quotation.
        </p>
      </div>

      {!booking ? (
        <div className="rounded-3xl border-2 border-[#C9DFEE] bg-white p-6 shadow-xs space-y-5">
          <form onSubmit={handleLookupSubmit} className="space-y-4">
            <div>
              <label htmlFor="track-token" className="block text-xs font-bold text-[#0B3D7A]">
                {t.repairs.enterTokenLabel} *
              </label>
              <input
                id="track-token"
                required
                value={trackingToken}
                onChange={(e) => setTrackingToken(e.target.value)}
                data-testid="track-token-input"
                placeholder="REHA-XXXX-XXXX-XXXX-XXXX"
                className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label htmlFor="track-phone" className="block text-xs font-bold text-[#0B3D7A]">
                {t.repairs.enterPhoneLabel} *
              </label>
              <input
                id="track-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                data-testid="track-phone-input"
                placeholder="9876543210"
                className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              data-testid="track-check-btn"
              className="rounded-xl bg-[#1256A4] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#0B3D7A] disabled:opacity-50"
            >
              {loading ? "Checking..." : "Check Status & Quotation"}
            </button>
          </form>

          {errorMsg && (
            <p role="alert" data-testid="track-error" className="text-xs font-bold text-red-700">
              {errorMsg}
            </p>
          )}
        </div>
      ) : (
        <section
          data-testid="repair-record-unlocked"
          className="rounded-3xl border-2 border-[#0D9488] bg-white p-6 shadow-sm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase text-[#6D28D9]">
                {booking.appliance_category} • {booking.brand}
              </p>
              <h2 className="text-xl font-black text-[#0B3D7A]">{booking.customer_name}</h2>
              <p className="text-xs text-[#425466]">
                {booking.service_type === "home" ? t.repairs.homeService : t.repairs.shopService} •{" "}
                Token: <code>{booking.tracking_code_hint}</code>
              </p>
            </div>
            <span
              data-testid="repair-current-status"
              className="rounded-full bg-[#FFDC43] px-3.5 py-1.5 text-xs font-extrabold text-[#0B1F3A]"
            >
              {t.repairs.statuses[booking.status]}
            </span>
          </div>

          <p className="rounded-xl bg-[#F8FBFF] p-3 text-xs text-[#1F344D]">
            <strong>Complaint:</strong> {booking.fault_description}
          </p>

          {/* 8-Stage Lifecycle Progress */}
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-[11px]">
            {REPAIR_STATUSES.map((st, idx) => {
              const reached =
                booking.status !== "cancelled" && idx <= currentIdx && st !== "cancelled";
              const isCurrent = booking.status === st;
              return (
                <li
                  key={st}
                  className={`rounded-lg border px-2.5 py-2 font-bold ${
                    isCurrent
                      ? "border-[#1256A4] bg-[#1256A4] text-white"
                      : reached
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                      : "border-[#E1EEF8] bg-white text-[#5A6D82]"
                  }`}
                >
                  {t.repairs.statuses[st]}
                </li>
              );
            })}
          </ol>

          {/* Repair Charge + Service Charge Quotation */}
          {booking.estimate_total_paise !== null ? (
            <div
              data-testid="repair-quotation-card"
              className="rounded-2xl border-2 border-[#FDBA74] bg-[#FFF7ED] p-5 space-y-2 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#9A3412]">
                  Repair &amp; Service Charge Quotation
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-bold text-[#1256A4]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {booking.owner_approved_estimate_at
                    ? t.repairs.ownerApprovedBadge
                    : t.repairs.ownerPendingBadge}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Repair / Spare Parts Charge</span>
                <strong>{formatInr(booking.estimate_parts_paise || 0)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Service / Technician Visit Charge</span>
                <strong>{formatInr(booking.estimate_labor_paise || 0)}</strong>
              </div>
              {(booking.estimate_gst_paise || 0) > 0 && (
                <div className="flex justify-between">
                  <span>GST (18%)</span>
                  <strong>{formatInr(booking.estimate_gst_paise || 0)}</strong>
                </div>
              )}
              <div className="flex justify-between border-t border-[#FDBA74] pt-2 text-base font-black text-[#0B3D7A]">
                <span>Total Quotation</span>
                <span data-testid="quotation-total-amount">
                  {formatInr(booking.estimate_total_paise)}
                </span>
              </div>
              {booking.estimate_notes && <p className="text-[#431407]">{booking.estimate_notes}</p>}

              <div className="flex flex-wrap gap-2 pt-2">
                {booking.owner_approved_estimate_at && !booking.customer_approved_estimate_at && (
                  <button
                    type="button"
                    onClick={() => void handleApproveQuotation()}
                    data-testid="approve-estimate-btn"
                    className="rounded-xl bg-[#1256A4] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#0B3D7A]"
                  >
                    Approve Quotation &amp; Start Repair
                  </button>
                )}
                <a
                  href={buildWhatsAppUrl(
                    `Namaste! Regarding my Repair Quotation (${booking.tracking_code_hint}, Total: ${formatInr(
                      booking.estimate_total_paise
                    )}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Discuss on WhatsApp
                </a>
              </div>

              {booking.customer_approved_estimate_at && (
                <p className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {t.repairs.estimateApprovedMsg}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#C9DFEE] bg-[#F8FBFF] p-4 text-xs text-[#334B63]">
              Quotation pending inspection. Need faster update? Message us directly on{" "}
              <a
                href={buildWhatsAppUrl(
                  `Namaste! Please share the Repair & Service Charge quotation for token ${booking.tracking_code_hint}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="font-extrabold text-[#16A34A] underline"
              >
                WhatsApp
              </a>
              .
            </div>
          )}

          {statusMsg && (
            <p role="status" className="text-xs font-bold text-emerald-800">
              {statusMsg}
            </p>
          )}
          {errorMsg && (
            <p role="alert" className="text-xs font-bold text-red-700">
              {errorMsg}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

export default function RepairTrackPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-10 text-sm">Loading...</div>}>
      <RepairTrackInner />
    </Suspense>
  );
}
