"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ShieldCheck, Trash2 } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { calculateOrderTotals, formatInr } from "@/lib/commerce/pricing";
import { getProductLocalizedText } from "@/lib/i18n/translations";

interface CreatedOrderState {
  order: {
    id: string;
    order_number: string;
    total_paise: number;
    status: string;
    payment_status: string;
    gateway_order_id: string;
  };
  orderAccessToken: string;
  payment: {
    mode: "live_razorpay" | "sandbox_demo";
    gatewayOrderId: string;
    keyId: string | null;
  };
}

export default function CartCheckoutPage() {
  const { language, t, cart, updateCartQty, removeFromCart, clearCart } = useApp();

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("Ramdurg");
  const [stateName, setStateName] = useState("Karnataka");
  const [pincode, setPincode] = useState("591123");
  const [marketingConsent, setMarketingConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedOrderState | null>(null);
  const [webhookStatus, setWebhookStatus] = useState<string | null>(null);
  const [lastSuccessEventId, setLastSuccessEventId] = useState<string | null>(null);

  const previewTotals = useMemo(() => {
    if (!cart.length) return null;
    try {
      return calculateOrderTotals(cart, stateName || "Karnataka", pincode || "591123");
    } catch {
      return null;
    }
  }, [cart, stateName, pincode]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName,
          customer_phone: phone,
          customer_email: email,
          shipping_address: {
            line1,
            line2,
            city,
            state: stateName,
            pincode,
          },
          marketing_consent: marketingConsent,
          items: cart.map((c) => ({ product_id: c.product.id, quantity: c.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || t.errors.serverError);
      } else {
        setCreated(data as CreatedOrderState);
        clearCart();
      }
    } catch {
      setErrorMsg(t.errors.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  const triggerSandboxWebhook = async (
    outcome: "captured" | "failed" | "duplicate_captured"
  ) => {
    if (!created) return;
    setErrorMsg(null);
    setWebhookStatus(null);
    try {
      const res = await fetch("/api/payments/sandbox/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: created.order.id,
          accessToken: created.orderAccessToken,
          outcome,
          eventId:
            outcome === "duplicate_captured" && lastSuccessEventId
              ? lastSuccessEventId
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || t.errors.serverError);
        return;
      }
      if (outcome === "captured" && data.eventId) {
        setLastSuccessEventId(data.eventId);
      }
      setCreated((prev) =>
        prev
          ? {
              ...prev,
              order: {
                ...prev.order,
                payment_status: data.reconciliation?.paymentStatus || prev.order.payment_status,
                status: data.reconciliation?.orderStatus || prev.order.status,
              },
            }
          : prev
      );
      setWebhookStatus(
        `${data.reconciliation?.status}: ${data.reconciliation?.message} (Event ID: ${data.eventId})`
      );
    } catch {
      setErrorMsg(t.errors.networkError);
    }
  };

  if (created) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
        <div className="rounded-2xl border-2 border-[#1256A4] bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-black text-[#0B3D7A]">
            Order #{created.order.order_number}
          </h1>
          <p className="mt-1 text-sm text-[#425466]">
            Gateway Order ID: <code>{created.payment.gatewayOrderId}</code> | Amount:{" "}
            <strong>{formatInr(created.order.total_paise)}</strong>
          </p>

          <div
            data-testid="order-payment-status-box"
            className="mt-4 rounded-xl border border-[#C9DFEE] bg-[#F8FBFF] p-4 text-sm"
          >
            <p>
              <strong>Order Status:</strong>{" "}
              <span data-testid="order-status-value" className="font-extrabold text-[#1256A4]">
                {created.order.status}
              </span>
            </p>
            <p className="mt-1">
              <strong>Payment Status:</strong>{" "}
              <span data-testid="payment-status-value" className="font-extrabold text-[#0B3D7A]">
                {created.order.payment_status}
              </span>
            </p>
          </div>

          {created.payment.mode === "sandbox_demo" && (
            <div
              data-testid="demo-payment-panel"
              className="mt-6 rounded-2xl border-2 border-[#FFDC43] bg-[#FFFBEB] p-5 space-y-3"
            >
              <p className="flex items-center gap-2 text-sm font-extrabold text-[#0B1F3A]">
                <AlertTriangle className="h-5 w-5 text-[#1256A4]" aria-hidden="true" />
                {t.cart.demoPaymentBanner}
              </p>
              <p className="text-xs leading-relaxed text-[#2D3D4E]">
                {t.cart.demoPaymentNotice}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void triggerSandboxWebhook("captured")}
                  data-testid="simulate-payment-success"
                  className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  {t.cart.simulateSuccess}
                </button>
                <button
                  type="button"
                  onClick={() => void triggerSandboxWebhook("failed")}
                  data-testid="simulate-payment-failure"
                  className="rounded-xl bg-red-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-800"
                >
                  {t.cart.simulateFailure}
                </button>
                <button
                  type="button"
                  onClick={() => void triggerSandboxWebhook("duplicate_captured")}
                  data-testid="simulate-payment-duplicate"
                  className="rounded-xl border border-[#1256A4] bg-white px-4 py-2.5 text-xs font-bold text-[#0B3D7A] hover:bg-[#E1F4FF]"
                >
                  {t.cart.simulateDuplicate}
                </button>
              </div>
            </div>
          )}

          {webhookStatus && (
            <div
              role="status"
              data-testid="webhook-result-banner"
              className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-bold text-emerald-950"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{webhookStatus}</span>
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="mt-3 text-xs font-bold text-red-700">
              {errorMsg}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/orders/${encodeURIComponent(created.order.id)}?accessToken=${encodeURIComponent(
                created.orderAccessToken
              )}`}
              data-testid="view-order-receipt-link"
              className="rounded-xl bg-[#1256A4] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0B3D7A]"
            >
              {t.cart.viewOrderStatus}
            </Link>
            <Link
              href="/catalogue"
              className="rounded-xl border border-[#1256A4] px-5 py-2.5 text-sm font-bold text-[#1256A4]"
            >
              {t.cart.continueShopping}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-black text-[#0B3D7A]">{t.cart.title}</h1>

      {cart.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#C9DFEE] bg-white p-10 text-center">
          <p className="text-base font-semibold text-[#425466]">{t.cart.empty}</p>
          <Link
            href="/catalogue"
            className="mt-4 inline-block rounded-xl bg-[#1256A4] px-5 py-2.5 text-sm font-bold text-white"
          >
            {t.cart.continueShopping}
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-5">
          {/* Cart Items + Totals */}
          <div className="space-y-4 lg:col-span-2">
            {cart.map(({ product, quantity }) => {
              const loc = getProductLocalizedText(product, language);
              return (
                <div
                  key={product.id}
                  className="rounded-2xl border border-[#C9DFEE] bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-extrabold text-[#0F2238]">{loc.name}</h2>
                      <p className="text-xs text-[#425466]">SKU: {product.sku}</p>
                      <p className="mt-1 text-sm font-black text-[#1256A4]">
                        {formatInr(product.price_paise)} × {quantity}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label={`${t.cart.remove} ${product.sku}`}
                      className="rounded p-1.5 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateCartQty(product.id, quantity - 1)}
                      className="rounded-lg border border-[#C9DFEE] px-2.5 py-1 text-xs font-bold"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(product.id, quantity + 1)}
                      className="rounded-lg border border-[#C9DFEE] px-2.5 py-1 text-xs font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}

            {previewTotals && (
              <div className="rounded-2xl border border-[#1256A4]/30 bg-[#E1F4FF] p-5 text-sm space-y-2">
                <div className="flex justify-between">
                  <span>{t.cart.subtotal}</span>
                  <strong>{formatInr(previewTotals.subtotal_paise)}</strong>
                </div>
                <div className="flex justify-between text-emerald-900">
                  <span>{t.cart.discount}</span>
                  <strong>-{formatInr(previewTotals.discount_paise)}</strong>
                </div>
                <div className="flex justify-between text-xs text-[#334B63]">
                  <span>{t.cart.gstBreakdown}</span>
                  <span>
                    {previewTotals.igst_paise > 0
                      ? `IGST ${formatInr(previewTotals.igst_paise)}`
                      : `CGST ${formatInr(previewTotals.cgst_paise)} + SGST ${formatInr(previewTotals.sgst_paise)}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t.cart.shipping}</span>
                  <strong>
                    {previewTotals.shipping_paise === 0
                      ? "FREE"
                      : formatInr(previewTotals.shipping_paise)}
                  </strong>
                </div>
                <div className="flex justify-between border-t border-[#1256A4]/20 pt-2 text-base font-black text-[#0B3D7A]">
                  <span>{t.cart.total}</span>
                  <span>{formatInr(previewTotals.total_paise)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Checkout Form */}
          <form
            onSubmit={handlePlaceOrder}
            className="rounded-2xl border border-[#C9DFEE] bg-white p-6 shadow-xs lg:col-span-3 space-y-4"
          >
            <h2 className="text-xl font-extrabold text-[#0B3D7A]">{t.cart.checkoutTitle}</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-name" className="block text-xs font-bold text-[#0B3D7A]">
                  {t.cart.customerName} *
                </label>
                <input
                  id="co-name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="co-phone" className="block text-xs font-bold text-[#0B3D7A]">
                  {t.cart.phone} *
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-email" className="block text-xs font-bold text-[#0B3D7A]">
                  {t.cart.emailOptional}
                </label>
                <input
                  id="co-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-line1" className="block text-xs font-bold text-[#0B3D7A]">
                  {t.cart.addressLine1} *
                </label>
                <input
                  id="co-line1"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="co-line2" className="block text-xs font-bold text-[#0B3D7A]">
                  {t.cart.addressLine2}
                </label>
                <input
                  id="co-line2"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="co-city" className="block text-xs font-bold text-[#0B3D7A]">
                  {t.cart.city} *
                </label>
                <input
                  id="co-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="co-state" className="block text-xs font-bold text-[#0B3D7A]">
                  {t.cart.state} *
                </label>
                <input
                  id="co-state"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="co-pin" className="block text-xs font-bold text-[#0B3D7A]">
                  {t.cart.pincode} *
                </label>
                <input
                  id="co-pin"
                  required
                  pattern="\d{6}"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#334B63]">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => setMarketingConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#1256A4]"
              />
              <span>{t.cart.marketingConsent}</span>
            </label>

            <p className="flex items-start gap-2 rounded-xl bg-[#F1F8FE] p-3 text-xs text-[#1F344D]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1256A4]" aria-hidden="true" />
              <span>{t.cart.privacySummary}</span>
            </p>

            {errorMsg && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs font-bold text-red-800">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              data-testid="checkout-submit-btn"
              className="w-full rounded-xl bg-[#1256A4] px-6 py-3.5 text-sm font-extrabold text-white hover:bg-[#0B3D7A] disabled:opacity-50"
            >
              {submitting ? "Creating server order..." : t.cart.placeOrder}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
