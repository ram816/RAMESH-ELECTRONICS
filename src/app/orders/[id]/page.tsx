"use client";

import React, { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, Lock, Printer } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { COMPANY_NAME, STORE_INFO } from "@/lib/config";
import { formatInr } from "@/lib/commerce/pricing";

interface OrderDetailResponse {
  order: {
    id: string;
    order_number: string;
    customer_name: string;
    customer_phone: string;
    shipping_address: {
      line1: string;
      city: string;
      state: string;
      pincode: string;
    };
    subtotal_paise: number;
    discount_paise: number;
    shipping_paise: number;
    tax_paise: number;
    total_paise: number;
    status: string;
    payment_status: string;
    gateway_order_id: string | null;
    gateway_payment_id: string | null;
    is_sandbox: boolean;
    items: Array<{
      id: string;
      sku: string;
      product_name: string;
      quantity: number;
      line_total_paise: number;
    }>;
  };
  webhookEvents: Array<{
    provider_event_id: string;
    event_type: string;
    signature_verified: boolean;
    processing_status: string;
    received_at: string;
  }>;
}

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { t } = useApp();

  const [data, setData] = useState<OrderDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = params?.id;
    const accessToken = searchParams.get("accessToken") || "";
    if (!id) return;

    const query = accessToken ? `?accessToken=${encodeURIComponent(accessToken)}` : "";
    fetch(`/api/orders/${encodeURIComponent(id)}${query}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || t.errors.unauthorized);
        } else {
          setData(json as OrderDetailResponse);
        }
      })
      .catch(() => setError(t.errors.networkError))
      .finally(() => setLoading(false));
  }, [params?.id, searchParams, t.errors.networkError, t.errors.unauthorized]);

  if (loading) {
    return <div className="mx-auto max-w-3xl px-4 py-12 text-sm">Loading order...</div>;
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div
          role="alert"
          data-testid="order-unauthorized-banner"
          className="rounded-2xl border-2 border-red-300 bg-red-50 p-6 text-red-950"
        >
          <p className="flex items-center gap-2 font-extrabold">
            <Lock className="h-5 w-5" aria-hidden="true" />
            {error || t.errors.unauthorized}
          </p>
          <p className="mt-2 text-xs">{t.cart.orderAccessNotice}</p>
        </div>
      </div>
    );
  }

  const { order, webhookEvents } = data;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <div className="rounded-2xl border border-[#C9DFEE] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase text-[#1256A4]">{COMPANY_NAME}</p>
            <h1 className="text-2xl font-black text-[#0B3D7A]">Order #{order.order_number}</h1>
            <p className="text-xs text-[#425466]">GSTIN: {STORE_INFO.gstin}</p>
          </div>
          <div className="text-right text-xs">
            <p className="font-bold">
              Order: <span className="text-[#1256A4]">{order.status}</span>
            </p>
            <p className="font-bold">
              Payment: <span className="text-[#0B3D7A]">{order.payment_status}</span>
            </p>
            {order.is_sandbox && (
              <span className="mt-1 inline-block rounded bg-[#FFDC43] px-2 py-0.5 font-extrabold text-[#0B1F3A]">
                SANDBOX ORDER
              </span>
            )}
          </div>
        </div>

        <div className="mt-6 border-t border-[#E1EEF8] pt-4 text-sm">
          <p className="font-bold text-[#0F2238]">{order.customer_name}</p>
          <p className="text-xs text-[#425466]">
            {order.customer_phone} • {order.shipping_address.line1}, {order.shipping_address.city},{" "}
            {order.shipping_address.state} - {order.shipping_address.pincode}
          </p>
        </div>

        <ul className="mt-4 divide-y divide-[#E1EEF8] border-y border-[#E1EEF8] py-2 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center justify-between py-2">
              <div>
                <p className="font-bold text-[#0F2238]">{item.product_name}</p>
                <p className="text-xs text-[#425466]">
                  SKU: {item.sku} × {item.quantity}
                </p>
              </div>
              <strong>{formatInr(item.line_total_paise)}</strong>
            </li>
          ))}
        </ul>

        <div className="mt-4 space-y-1 text-sm">
          <div className="flex justify-between">
            <span>Subtotal (Incl. GST)</span>
            <span>{formatInr(order.subtotal_paise)}</span>
          </div>
          <div className="flex justify-between text-xs text-[#425466]">
            <span>
              Included GST (
              {order.shipping_address.state.toLowerCase() === "karnataka"
                ? `CGST ${formatInr(Math.floor(order.tax_paise / 2))} + SGST ${formatInr(
                    order.tax_paise - Math.floor(order.tax_paise / 2)
                  )}`
                : `IGST ${formatInr(order.tax_paise)}`}
              )
            </span>
            <span>{formatInr(order.tax_paise)}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>{order.shipping_paise === 0 ? "FREE" : formatInr(order.shipping_paise)}</span>
          </div>
          <div className="flex justify-between text-base font-black text-[#0B3D7A] pt-2 border-t border-[#E1EEF8]">
            <span>Total</span>
            <span>{formatInr(order.total_paise)}</span>
          </div>
        </div>

        {webhookEvents.length > 0 && (
          <div className="mt-6 rounded-xl bg-[#F1F8FE] p-4 text-xs">
            <p className="flex items-center gap-1.5 font-extrabold text-[#0B3D7A]">
              <ShieldCheck className="h-4 w-4 text-[#1256A4]" aria-hidden="true" />
              Verified Payment Webhook Reconciliation Log
            </p>
            <ul className="mt-2 space-y-1">
              {webhookEvents.map((w) => (
                <li key={w.provider_event_id}>
                  <code>{w.provider_event_id}</code> — {w.event_type} ({w.processing_status},{" "}
                  sig={String(w.signature_verified)})
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            data-testid="print-gst-invoice-btn"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1256A4] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#0B3D7A]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print GST Invoice / Receipt
          </button>
          <Link href="/catalogue" className="text-sm font-bold text-[#1256A4] underline">
            {t.cart.continueShopping}
          </Link>
        </div>
      </div>
    </div>
  );
}
