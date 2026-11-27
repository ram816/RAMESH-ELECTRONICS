"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Camera,
  Download,
  ExternalLink,
  ImagePlus,
  KeyRound,
  LogOut,
  MessageCircle,
  Palette,
  ShieldCheck,
  Upload,
  Video,
} from "lucide-react";
import { useApp } from "@/components/AppContext";
import { COMPANY_NAME } from "@/lib/config";
import { formatInr } from "@/lib/commerce/pricing";
import {
  REPAIR_STATUSES,
  type AuditLog,
  type CustomerRecord,
  type Order,
  type OrderStatus,
  type PresenterVideo,
  type Product,
  type RepairBooking,
  type ShopMedia,
  type SupportedLanguage,
  type VideoWorkflowStatus,
} from "@/lib/types";
import {
  buildGroundedDraftScript,
  generateWebVttFromSegments,
  PRESENTER_CHARACTER_SPEC,
} from "@/lib/video/presenter-spec";

interface AdminUserInfo {
  id: string;
  email: string;
  full_name: string;
  role: "owner" | "staff";
  mfa_enabled: boolean;
}

type AdminTab = "products" | "orders" | "repairs" | "customers" | "videos" | "audit" | "backup";

const ORDER_STATUSES: OrderStatus[] = [
  "pending_payment",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

interface RepairQuoteDraft {
  repairChargeInr: string;
  serviceChargeInr: string;
  includeGst: boolean;
  notes: string;
}

export default function AdminConsolePage() {
  const { t } = useApp();
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const [user, setUser] = useState<AdminUserInfo | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("products");

  // Auth forms
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("Store Owner");
  const [bootstrapToken, setBootstrapToken] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard data
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [repairs, setRepairs] = useState<RepairBooking[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [videos, setVideos] = useState<PresenterVideo[]>([]);
  const [shopMedia, setShopMedia] = useState<Array<ShopMedia & { url?: string }>>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // New Product form (with manual photo + Canva URL support)
  const [newSku, setNewSku] = useState("");
  const [newModel, setNewModel] = useState("");
  const [newName, setNewName] = useState("");
  const [newBrand, setNewBrand] = useState("LG");
  const [newCategory, setNewCategory] = useState("TV");
  const [newMrp, setNewMrp] = useState("40000");
  const [newPrice, setNewPrice] = useState("34990");
  const [newStock, setNewStock] = useState("5");
  const [newPhotoFile, setNewPhotoFile] = useState<File | null>(null);
  const [newCanvaUrl, setNewCanvaUrl] = useState("");

  // Per-product inline price/MRP/photo edits
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [mrpDrafts, setMrpDrafts] = useState<Record<string, string>>({});
  const [canvaUrlDrafts, setCanvaUrlDrafts] = useState<Record<string, string>>({});

  // Per-repair custom quotation drafts (Repair Charge + Service Charge)
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, RepairQuoteDraft>>({});

  // MFA Setup state
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [mfaVerifyCode, setMfaVerifyCode] = useState("");

  // Video Draft & Upload state
  const [vidProductId, setVidProductId] = useState("");
  const [vidLang, setVidLang] = useState<SupportedLanguage>("en-IN");
  const [uploadFiles, setUploadFiles] = useState<
    Record<string, { mp4: File | null; vtt: File | null }>
  >({});

  // Showroom Media upload state
  const [shopTitleEn, setShopTitleEn] = useState("");
  const [shopMediaType, setShopMediaType] = useState<"photo" | "video">("photo");
  const [shopMediaFile, setShopMediaFile] = useState<File | null>(null);
  const [shopVerifyNow, setShopVerifyNow] = useState(true);

  const refreshAuth = useCallback(async () => {
    setLoadingAuth(true);
    try {
      const res = await fetch("/api/admin/login");
      const data = await res.json();
      setInitialized(Boolean(data.initialized));
      setUser(data.authenticated ? data.user : null);
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  const loadDashboardData = useCallback(async () => {
    const [pRes, oRes, rRes, cRes, vRes, aRes, mRes] = await Promise.all([
      fetch("/api/products?includeUnpublished=true"),
      fetch("/api/orders"),
      fetch("/api/repairs"),
      fetch("/api/admin/customers"),
      fetch("/api/admin/videos"),
      fetch("/api/admin/audit"),
      fetch("/api/admin/shop-media?includeUnverified=true"),
    ]);
    if (pRes.ok) {
      const d = await pRes.json();
      const prods = (d.products || []) as Product[];
      setProducts(prods);
      setPriceDrafts((prev) => {
        const next = { ...prev };
        for (const p of prods) {
          if (next[p.id] === undefined) next[p.id] = String(Math.round(p.price_paise / 100));
        }
        return next;
      });
      setMrpDrafts((prev) => {
        const next = { ...prev };
        for (const p of prods) {
          if (next[p.id] === undefined) next[p.id] = String(Math.round(p.mrp_paise / 100));
        }
        return next;
      });
      if (prods[0]?.id && !vidProductId) setVidProductId(prods[0].id);
    }
    if (oRes.ok) setOrders((await oRes.json()).orders || []);
    if (rRes.ok) {
      const reps = ((await rRes.json()).repairs || []) as RepairBooking[];
      setRepairs(reps);
      setQuoteDrafts((prev) => {
        const next = { ...prev };
        for (const r of reps) {
          if (!next[r.id]) {
            next[r.id] = {
              repairChargeInr:
                r.estimate_parts_paise !== null ? String(Math.round(r.estimate_parts_paise / 100)) : "800",
              serviceChargeInr:
                r.estimate_labor_paise !== null ? String(Math.round(r.estimate_labor_paise / 100)) : "300",
              includeGst: (r.estimate_gst_paise || 0) > 0,
              notes: r.estimate_notes || "Genuine spare parts + service visit charge",
            };
          }
        }
        return next;
      });
    }
    if (cRes.ok) setCustomers((await cRes.json()).customers || []);
    if (vRes.ok) setVideos((await vRes.json()).videos || []);
    if (aRes.ok) setAuditLogs((await aRes.json()).auditLogs || []);
    if (mRes.ok) setShopMedia((await mRes.json()).media || []);
  }, [vidProductId]);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  useEffect(() => {
    if (user) {
      void loadDashboardData();
    }
  }, [user, loadDashboardData]);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/admin/bootstrap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bootstrapToken, fullName, email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || "Setup failed.");
    } else {
      setUser(data.user);
      setInitialized(true);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, totpCode: totpCode || undefined }),
    });
    const data = await res.json();
    if (!res.ok) {
      if (data.mfaRequired) setMfaRequired(true);
      setAuthError(data.error || "Sign in failed.");
    } else {
      setUser(data.user);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    setUser(null);
  };

  const handleUploadProductPhoto = async (productId: string, file: File) => {
    const fd = new FormData();
    fd.set("photo", file);
    const res = await fetch(`/api/products/${productId}/image`, { method: "POST", body: fd });
    const data = await res.json();
    setActionMsg(res.ok ? `Uploaded photo for ${data.product.sku}` : `Photo error: ${data.error}`);
    await loadDashboardData();
  };

  const handleAttachCanvaUrl = async (productId: string, imageUrl: string) => {
    const res = await fetch(`/api/products/${productId}/image`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_url: imageUrl }),
    });
    const data = await res.json();
    setActionMsg(res.ok ? `Attached Canva/photo URL for ${data.product.sku}` : `URL error: ${data.error}`);
    await loadDashboardData();
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMsg(null);
    const autoSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const effectiveSku =
      newSku.trim() ||
      `REHA-${newCategory.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "PRD"}-${autoSuffix}`;
    const effectiveModel = newModel.trim() || effectiveSku;
    const sellInr = Number(newPrice || "0");
    const mrpInr = Math.max(sellInr, Number(newMrp || String(sellInr)));

    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku: effectiveSku,
        model_number: effectiveModel,
        name_en: newName,
        description_en: `${newBrand} ${effectiveModel} — available at ${COMPANY_NAME}, Ramdurg.`,
        brand: newBrand,
        category: newCategory,
        mrp_paise: Math.round(mrpInr * 100),
        price_paise: Math.round(sellInr * 100),
        stock_qty: Number(newStock || "1"),
        warranty_summary_en: "Standard Manufacturer Warranty (as per brand invoice).",
        verified_specs: { Model: effectiveModel, Brand: newBrand, Category: newCategory },
        is_published: true,
        owner_verified: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionMsg(`Error: ${data.error}`);
      return;
    }

    const createdId = data.product.id as string;
    if (newPhotoFile) {
      const fd = new FormData();
      fd.set("photo", newPhotoFile);
      await fetch(`/api/products/${createdId}/image`, { method: "POST", body: fd });
    } else if (newCanvaUrl.trim()) {
      await fetch(`/api/products/${createdId}/image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_url: newCanvaUrl.trim() }),
      });
    }

    setActionMsg(`Created product ${data.product.sku}`);
    setNewSku("");
    setNewModel("");
    setNewName("");
    setNewPhotoFile(null);
    setNewCanvaUrl("");
    await loadDashboardData();
  };

  const handleQuickProductPatch = async (
    productId: string,
    patch: Partial<{ stock_qty: number; is_published: boolean; price_paise: number; mrp_paise: number }>
  ) => {
    const res = await fetch(`/api/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    setActionMsg(res.ok ? "Updated product." : `Error: ${data.error}`);
    await loadDashboardData();
  };

  const handleDeleteProduct = async (productId: string, sku: string) => {
    const res = await fetch(`/api/products/${productId}`, { method: "DELETE" });
    const data = await res.json();
    setActionMsg(res.ok ? `Deleted product ${sku}.` : `Delete error: ${data.error}`);
    await loadDashboardData();
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setActionMsg(`Order status updated to ${status}.`);
      await loadDashboardData();
    }
  };

  const handleUpdateRepairStatus = async (repairId: string, status: string) => {
    const res = await fetch(`/api/repairs/${repairId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setActionMsg(`Updated repair status to ${status}`);
      await loadDashboardData();
    }
  };

  const handleSaveQuotation = async (repairId: string) => {
    const draft = quoteDrafts[repairId];
    if (!draft) return;
    const repairPaise = Math.max(0, Math.round(Number(draft.repairChargeInr || "0") * 100));
    const servicePaise = Math.max(0, Math.round(Number(draft.serviceChargeInr || "0") * 100));

    const res = await fetch(`/api/repairs/${repairId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "diagnosis",
        estimate_parts_paise: repairPaise,
        estimate_labor_paise: servicePaise,
        include_gst: draft.includeGst,
        estimate_notes: draft.notes,
        owner_approve_estimate: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setActionMsg(
        `Saved quotation: ${formatInr(data.booking.estimate_total_paise)} (ready to share on WhatsApp)`
      );
      await loadDashboardData();
    } else {
      setActionMsg(`Quotation error: ${data.error}`);
    }
  };

  const buildCustomerWhatsAppQuoteLink = (r: RepairBooking) => {
    const digits = r.customer_phone.replace(/\D/g, "");
    const waPhone = digits.startsWith("91") ? digits : `91${digits}`;
    const repairAmt = formatInr(r.estimate_parts_paise || 0);
    const serviceAmt = formatInr(r.estimate_labor_paise || 0);
    const gstAmt = formatInr(r.estimate_gst_paise || 0);
    const totalAmt = formatInr(r.estimate_total_paise || 0);
    const text = [
      `Namaste ${r.customer_name}!`,
      `Quotation from ${COMPANY_NAME}`,
      `Appliance: ${r.brand} ${r.appliance_category}`,
      `Repair / Parts Charge: ${repairAmt}`,
      `Service / Visit Charge: ${serviceAmt}`,
      ...(r.estimate_gst_paise ? [`GST (18%): ${gstAmt}`] : []),
      `Total Quotation: ${totalAmt}`,
      ...(r.estimate_notes ? [`Notes: ${r.estimate_notes}`] : []),
      `Reply YES on WhatsApp or approve online at /repairs/track using your token.`,
    ].join("\n");
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
  };

  const handleAnonymizeCustomer = async (customerId: string) => {
    const res = await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId }),
    });
    if (res.ok) {
      setActionMsg("Customer record anonymized per DPDP workflow.");
      await loadDashboardData();
    }
  };

  const handleCreateDraftVideo = async () => {
    const prod = products.find((p) => p.id === vidProductId);
    if (!prod) return;
    const draft = buildGroundedDraftScript(prod, vidLang);
    const res = await fetch("/api/admin/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: prod.id,
        language: vidLang,
        duration_sec: draft.duration_sec,
        script_hook_0_4s: draft.script_hook_0_4s,
        script_intro_4_9s: draft.script_intro_4_9s,
        script_features_9_19s: draft.script_features_9_19s,
        script_cta_19_25s: draft.script_cta_19_25s,
        uses_3d_rotation: false,
        authorized_imagery_verified: false,
      }),
    });
    const data = await res.json();
    setActionMsg(res.ok ? `Draft created for ${prod.sku} (${vidLang})` : `Error: ${data.error}`);
    await loadDashboardData();
  };

  const handleTransitionVideo = async (v: PresenterVideo, target_status: VideoWorkflowStatus) => {
    const res = await fetch("/api/admin/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: v.product_id,
        language: v.language,
        duration_sec: v.duration_sec,
        script_hook_0_4s: v.script_hook_0_4s,
        script_intro_4_9s: v.script_intro_4_9s,
        script_features_9_19s: v.script_features_9_19s,
        script_cta_19_25s: v.script_cta_19_25s,
        uses_3d_rotation: v.uses_3d_rotation,
        authorized_imagery_verified: v.authorized_imagery_verified,
        target_status,
      }),
    });
    const data = await res.json();
    setActionMsg(
      res.ok ? `Video ${v.sku} (${v.language}) → ${target_status}` : `Error: ${data.error}`
    );
    await loadDashboardData();
  };

  const handleUploadVideoPair = async (videoId: string) => {
    const files = uploadFiles[videoId];
    if (!files?.mp4 || !files?.vtt) {
      setActionMsg("Select both a valid .mp4 video and .vtt subtitle file first.");
      return;
    }
    const fd = new FormData();
    fd.set("video_id", videoId);
    fd.set("mp4_file", files.mp4);
    fd.set("vtt_file", files.vtt);
    const res = await fetch("/api/admin/videos", { method: "POST", body: fd });
    const data = await res.json();
    setActionMsg(res.ok ? "Uploaded & validated MP4 + VTT files." : `Upload error: ${data.error}`);
    await loadDashboardData();
  };

  const handleDownloadVttTemplate = (v: PresenterVideo) => {
    const content = generateWebVttFromSegments({
      hook: v.script_hook_0_4s,
      intro: v.script_intro_4_9s,
      features: v.script_features_9_19s,
      cta: v.script_cta_19_25s,
      durationSec: v.duration_sec,
    });
    const blob = new Blob([content], { type: "text/vtt;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${v.sku}-${v.language}.vtt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadShopMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopMediaFile || !shopTitleEn.trim()) return;
    const fd = new FormData();
    fd.set("title_en", shopTitleEn.trim());
    fd.set("media_type", shopMediaType);
    fd.set("is_owner_verified", String(shopVerifyNow));
    fd.set("file", shopMediaFile);
    const res = await fetch("/api/admin/shop-media", { method: "POST", body: fd });
    const data = await res.json();
    setActionMsg(res.ok ? "Showroom media uploaded." : `Media error: ${data.error}`);
    if (res.ok) {
      setShopTitleEn("");
      setShopMediaFile(null);
      await loadDashboardData();
    }
  };

  const handleToggleShopMediaVerify = async (id: string, nextVal: boolean) => {
    const res = await fetch("/api/admin/shop-media", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, is_owner_verified: nextVal }),
    });
    if (res.ok) {
      setActionMsg(`Showroom media verification set to ${nextVal}.`);
      await loadDashboardData();
    }
  };

  const handleStartMfa = async () => {
    const res = await fetch("/api/admin/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setup" }),
    });
    const data = await res.json();
    if (res.ok) setMfaSecret(data.secret);
  };

  const handleVerifyMfa = async () => {
    const res = await fetch("/api/admin/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify_enable", code: mfaVerifyCode }),
    });
    const data = await res.json();
    if (res.ok) {
      setActionMsg("TOTP MFA enabled for your account.");
      setMfaSecret(null);
      await refreshAuth();
    } else {
      setActionMsg(`MFA Error: ${data.error}`);
    }
  };

  if (loadingAuth) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm">Checking session...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-3xl border-2 border-[#1256A4] bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-black text-[#0B3D7A]">
            {initialized ? t.admin.loginTitle : t.admin.setupTitle}
          </h1>
          {!initialized && (
            <p className="mt-2 rounded-xl bg-[#FFFBEB] p-3 text-xs font-semibold text-[#0B1F3A]">
              {t.admin.setupNotice}
            </p>
          )}

          <form onSubmit={initialized ? handleLogin : handleBootstrap} className="mt-5 space-y-4">
            {!initialized && (
              <>
                <div>
                  <label htmlFor="adm-token" className="block text-xs font-bold text-[#0B3D7A]">
                    {t.admin.bootstrapToken} *
                  </label>
                  <input
                    id="adm-token"
                    type="password"
                    required
                    value={bootstrapToken}
                    onChange={(e) => setBootstrapToken(e.target.value)}
                    data-testid="admin-bootstrap-token"
                    className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="adm-name" className="block text-xs font-bold text-[#0B3D7A]">
                    Owner Full Name *
                  </label>
                  <input
                    id="adm-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="adm-email" className="block text-xs font-bold text-[#0B3D7A]">
                {t.admin.email} *
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="admin-email-input"
                className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="adm-pass" className="block text-xs font-bold text-[#0B3D7A]">
                {t.admin.password} *
              </label>
              <input
                id="adm-pass"
                type="password"
                required
                minLength={initialized ? 1 : 10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                data-testid="admin-password-input"
                className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 text-sm"
              />
            </div>

            {mfaRequired && (
              <div>
                <label htmlFor="adm-totp" className="block text-xs font-bold text-[#0B3D7A]">
                  {t.admin.totpCode} *
                </label>
                <input
                  id="adm-totp"
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#C9DFEE] px-3 py-2 font-mono text-sm"
                />
              </div>
            )}

            {authError && (
              <p role="alert" data-testid="admin-auth-error" className="text-xs font-bold text-red-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              data-testid="admin-submit-btn"
              className="w-full rounded-xl bg-[#1256A4] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#0B3D7A]"
            >
              {initialized ? t.admin.signIn : "Create Owner Account"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#0B3D7A]">{t.admin.title}</h1>
          <p className="text-xs font-semibold text-[#425466]">
            Signed in as <strong>{user.full_name}</strong> ({user.email}) — Role:{" "}
            <span className="uppercase text-[#1256A4]">{user.role}</span> • MFA:{" "}
            {user.mfa_enabled ? "Enabled" : "Not Enabled"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#1256A4] px-4 py-2 text-xs font-bold text-[#0B3D7A] hover:bg-[#E1F4FF]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {t.admin.signOut}
        </button>
      </div>

      {/* Tabs */}
      <div role="tablist" className="flex flex-wrap gap-2 border-b border-[#C9DFEE] pb-3">
        {(Object.keys(t.admin.tabs) as AdminTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            data-testid={`admin-tab-${tab}`}
            className={`rounded-lg px-3.5 py-2 text-xs font-extrabold ${
              activeTab === tab
                ? "bg-[#1256A4] text-white"
                : "bg-[#E1F4FF] text-[#0B3D7A] hover:bg-[#CBE9FC]"
            }`}
          >
            {t.admin.tabs[tab]}
          </button>
        ))}
      </div>

      {actionMsg && (
        <p
          role="status"
          data-testid="admin-action-status"
          className="rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-900"
        >
          {actionMsg}
        </p>
      )}

      {/* PRODUCTS TAB (Manual Photo Upload + Canva Integration + Price Editing) */}
      {activeTab === "products" && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateProduct}
            className="grid gap-3 rounded-2xl border-2 border-[#C4B5FD] bg-white p-5 sm:grid-cols-4"
          >
            <div className="sm:col-span-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#0B3D7A]">
                Add Product Manually (Photo + Price + Canva Support)
              </h2>
              <a
                href="https://www.canva.com/create/product-photos/"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="open-canva-btn"
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#00C4CC] to-[#7D2AE8] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs hover:opacity-95"
              >
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                Design Photo in Canva
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>

            <input
              placeholder="SKU (Optional — auto-generated if empty)"
              value={newSku}
              onChange={(e) => setNewSku(e.target.value)}
              data-testid="admin-new-sku"
              className="rounded-lg border border-[#C9DFEE] px-3 py-2 text-xs"
            />
            <input
              placeholder="Model Number (Optional)"
              value={newModel}
              onChange={(e) => setNewModel(e.target.value)}
              data-testid="admin-new-model"
              className="rounded-lg border border-[#C9DFEE] px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="Product Name * (e.g. LG 32 inch LED TV)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              data-testid="admin-new-name"
              className="rounded-lg border border-[#C9DFEE] px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              required
              placeholder="Brand * (e.g. LG, Samsung, Voltas)"
              value={newBrand}
              onChange={(e) => setNewBrand(e.target.value)}
              className="rounded-lg border border-[#C9DFEE] px-3 py-2 text-xs"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              aria-label="Category"
              className="rounded-lg border border-[#C9DFEE] bg-white px-3 py-2 text-xs"
            >
              <option value="TV">TV</option>
              <option value="Washing Machine">Washing Machine</option>
              <option value="Refrigerator">Refrigerator</option>
              <option value="AC">AC</option>
              <option value="Microwave">Microwave</option>
              <option value="Mixer / Kitchen">Mixer / Kitchen</option>
              <option value="Fan / Cooler">Fan / Cooler</option>
              <option value="Other Appliance">Other Appliance</option>
            </select>
            <input
              required
              type="number"
              placeholder="MRP ₹ *"
              value={newMrp}
              onChange={(e) => setNewMrp(e.target.value)}
              className="rounded-lg border border-[#C9DFEE] px-3 py-2 text-xs"
            />
            <input
              required
              type="number"
              placeholder="Selling Price ₹ *"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              className="rounded-lg border border-[#C9DFEE] px-3 py-2 text-xs"
            />
            <input
              required
              type="number"
              placeholder="Stock Qty"
              value={newStock}
              onChange={(e) => setNewStock(e.target.value)}
              className="rounded-lg border border-[#C9DFEE] px-3 py-2 text-xs"
            />
            <label className="flex items-center gap-1.5 rounded-lg border border-dashed border-[#6D28D9] bg-[#F5F3FF] px-3 py-1.5 text-[11px] font-bold text-[#5B21B6] sm:col-span-2">
              <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {newPhotoFile ? newPhotoFile.name : "Upload Photo / Canva PNG"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                data-testid="admin-new-photo"
                onChange={(e) => setNewPhotoFile(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>
            <input
              type="url"
              placeholder="Or paste Canva Image URL (https://...)"
              value={newCanvaUrl}
              onChange={(e) => setNewCanvaUrl(e.target.value)}
              className="rounded-lg border border-[#C9DFEE] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              data-testid="admin-create-product-btn"
              className="sm:col-span-4 rounded-xl bg-gradient-to-r from-[#1256A4] to-[#0D9488] px-4 py-2.5 text-xs font-extrabold text-white hover:opacity-95"
            >
              Add Product with Photo &amp; Price
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-[#C9DFEE] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#E1F4FF] text-[#0B3D7A]">
                <tr>
                  <th className="p-3">Photo</th>
                  <th className="p-3">SKU / Name</th>
                  <th className="p-3">Edit Price (₹)</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Photo / Canva &amp; Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1EEF8]">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3">
                      {p.primary_image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.primary_image_url}
                          alt={p.sku}
                          className="h-12 w-16 rounded-lg border border-[#C9DFEE] object-cover"
                        />
                      ) : (
                        <span className="inline-block rounded bg-[#F1F5F9] px-2 py-1 text-[10px] text-[#64748B]">
                          No Photo
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <p className="font-mono font-bold text-[#0B3D7A]">{p.sku}</p>
                      <p className="text-[#334B63]">{p.name_en}</p>
                    </td>
                    <td className="p-3 space-y-1">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold text-[#5A6D82]">Price</span>
                        <input
                          type="number"
                          value={priceDrafts[p.id] ?? String(Math.round(p.price_paise / 100))}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          aria-label={`Price INR for ${p.sku}`}
                          data-testid={`admin-price-input-${p.sku}`}
                          className="w-20 rounded border border-[#C9DFEE] px-1.5 py-1 font-bold"
                        />
                        <span className="text-[10px] font-bold text-[#5A6D82]">MRP</span>
                        <input
                          type="number"
                          value={mrpDrafts[p.id] ?? String(Math.round(p.mrp_paise / 100))}
                          onChange={(e) =>
                            setMrpDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          aria-label={`MRP INR for ${p.sku}`}
                          className="w-20 rounded border border-[#C9DFEE] px-1.5 py-1"
                        />
                        <button
                          type="button"
                          data-testid={`admin-save-price-${p.sku}`}
                          onClick={() => {
                            const nextPricePaise = Math.round(Number(priceDrafts[p.id] || "0") * 100);
                            const nextMrpPaise = Math.max(
                              nextPricePaise,
                              Math.round(Number(mrpDrafts[p.id] || "0") * 100)
                            );
                            void handleQuickProductPatch(p.id, {
                              price_paise: nextPricePaise,
                              mrp_paise: nextMrpPaise,
                            });
                          }}
                          className="rounded bg-[#1256A4] px-2 py-1 font-bold text-white"
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td className="p-3 font-bold">{p.stock_qty}</td>
                    <td className="p-3 space-y-1.5">
                      <div className="flex flex-wrap gap-1.5">
                        <label className="cursor-pointer rounded bg-[#6D28D9] px-2.5 py-1 font-bold text-white hover:bg-[#5B21B6]">
                          Upload Photo / Canva
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            data-testid={`admin-upload-photo-${p.sku}`}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleUploadProductPhoto(p.id, f);
                            }}
                            className="sr-only"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickProductPatch(p.id, { stock_qty: p.stock_qty + 1 })
                          }
                          className="rounded border border-[#C9DFEE] px-2 py-1 font-bold hover:bg-[#E1F4FF]"
                        >
                          +1 Stock
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickProductPatch(p.id, { is_published: !p.is_published })
                          }
                          className="rounded border border-[#1256A4] px-2 py-1 font-bold text-[#0B3D7A] hover:bg-[#E1F4FF]"
                        >
                          {p.is_published ? "Unpublish" : "Publish"}
                        </button>
                        {user.role === "owner" && (
                          <button
                            type="button"
                            data-testid={`admin-delete-${p.sku}`}
                            onClick={() => void handleDeleteProduct(p.id, p.sku)}
                            className="rounded border border-red-600 px-2 py-1 font-bold text-red-700 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <input
                          type="url"
                          placeholder="Paste Canva image URL..."
                          value={canvaUrlDrafts[p.id] || ""}
                          onChange={(e) =>
                            setCanvaUrlDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          className="w-44 rounded border border-[#C9DFEE] px-2 py-1 text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (canvaUrlDrafts[p.id]) {
                              void handleAttachCanvaUrl(p.id, canvaUrlDrafts[p.id]);
                            }
                          }}
                          className="rounded bg-[#0D9488] px-2 py-1 text-[11px] font-bold text-white"
                        >
                          Set URL
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {activeTab === "orders" && (
        <div className="overflow-x-auto rounded-2xl border border-[#C9DFEE] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#E1F4FF] text-[#0B3D7A]">
              <tr>
                <th className="p-3">Order #</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Total</th>
                <th className="p-3">Payment</th>
                <th className="p-3">Fulfillment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1EEF8]">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="p-3 font-mono font-bold">{o.order_number}</td>
                  <td className="p-3">
                    {o.customer_name} ({o.customer_phone})
                  </td>
                  <td className="p-3 font-bold">{formatInr(o.total_paise)}</td>
                  <td className="p-3">{o.payment_status}</td>
                  <td className="p-3">
                    <select
                      aria-label={`Status for ${o.order_number}`}
                      value={o.status}
                      onChange={(e) =>
                        void handleOrderStatusChange(o.id, e.target.value as OrderStatus)
                      }
                      className="rounded border border-[#C9DFEE] bg-white px-2 py-1 font-bold"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-[#5A6D82]">
                    No orders recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* REPAIRS TAB (Easy Quotation Builder: Repair Charge + Service Charge + Send on WhatsApp) */}
      {activeTab === "repairs" && (
        <div className="space-y-4">
          {repairs.map((r) => {
            const draft = quoteDrafts[r.id] || {
              repairChargeInr: "800",
              serviceChargeInr: "300",
              includeGst: false,
              notes: "Repair + Service Visit Charge",
            };
            const partsInr = Number(draft.repairChargeInr || "0");
            const svcInr = Number(draft.serviceChargeInr || "0");
            const previewTotal = draft.includeGst
              ? Math.round((partsInr + svcInr) * 1.18)
              : partsInr + svcInr;

            return (
              <div
                key={r.id}
                data-testid={`admin-repair-card-${r.id}`}
                className="rounded-2xl border-2 border-[#C9DFEE] bg-white p-5 text-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-[#0B3D7A]">
                    {r.appliance_category} • {r.brand} ({r.tracking_code_hint})
                  </p>
                  <span className="rounded bg-[#FFDC43] px-2.5 py-0.5 font-extrabold text-[#0B1F3A]">
                    {r.status}
                  </span>
                </div>
                <p className="text-[#334B63]">
                  <strong>{r.customer_name}</strong> ({r.customer_phone}) — {r.fault_description}
                </p>

                {/* Status quick buttons */}
                <div className="flex flex-wrap gap-1.5">
                  {REPAIR_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void handleUpdateRepairStatus(r.id, st)}
                      className={`rounded border px-2 py-1 font-bold ${
                        r.status === st
                          ? "border-[#1256A4] bg-[#1256A4] text-white"
                          : "border-[#C9DFEE] text-[#0B3D7A] hover:bg-[#E1F4FF]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {/* Custom Quotation Builder (Repair Charge + Service Charge) */}
                <div className="rounded-xl border border-[#FDBA74] bg-[#FFF7ED] p-4 space-y-3">
                  <p className="font-extrabold text-[#9A3412]">
                    Quotation Builder (Repair Charge + Service Charge)
                  </p>
                  <div className="grid gap-3 sm:grid-cols-4">
                    <label className="block">
                      <span className="font-bold text-[#0B3D7A]">Repair / Parts Charge (₹)</span>
                      <input
                        type="number"
                        min={0}
                        value={draft.repairChargeInr}
                        data-testid="quote-repair-charge-input"
                        onChange={(e) =>
                          setQuoteDrafts((prev) => ({
                            ...prev,
                            [r.id]: { ...draft, repairChargeInr: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded border border-[#C9DFEE] bg-white px-2.5 py-1.5 font-bold"
                      />
                    </label>
                    <label className="block">
                      <span className="font-bold text-[#0B3D7A]">Service / Visit Charge (₹)</span>
                      <input
                        type="number"
                        min={0}
                        value={draft.serviceChargeInr}
                        data-testid="quote-service-charge-input"
                        onChange={(e) =>
                          setQuoteDrafts((prev) => ({
                            ...prev,
                            [r.id]: { ...draft, serviceChargeInr: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded border border-[#C9DFEE] bg-white px-2.5 py-1.5 font-bold"
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="font-bold text-[#0B3D7A]">Quotation Notes</span>
                      <input
                        type="text"
                        value={draft.notes}
                        onChange={(e) =>
                          setQuoteDrafts((prev) => ({
                            ...prev,
                            [r.id]: { ...draft, notes: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded border border-[#C9DFEE] bg-white px-2.5 py-1.5"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 font-bold text-[#0B3D7A]">
                      <input
                        type="checkbox"
                        checked={draft.includeGst}
                        onChange={(e) =>
                          setQuoteDrafts((prev) => ({
                            ...prev,
                            [r.id]: { ...draft, includeGst: e.target.checked },
                          }))
                        }
                        className="h-4 w-4 accent-[#1256A4]"
                      />
                      Add 18% GST • Estimated Total:{" "}
                      <strong className="text-sm text-[#1256A4]">₹{previewTotal}</strong>
                    </label>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSaveQuotation(r.id)}
                        data-testid="save-quotation-btn"
                        className="rounded-lg bg-[#1256A4] px-3.5 py-2 font-extrabold text-white hover:bg-[#0B3D7A]"
                      >
                        Save &amp; Approve Quotation
                      </button>
                      {r.estimate_total_paise !== null && (
                        <a
                          href={buildCustomerWhatsAppQuoteLink(r)}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid="whatsapp-quotation-link"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 py-2 font-extrabold text-white hover:bg-[#15803D]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Send Quotation on WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {repairs.length === 0 && (
            <p className="rounded-2xl border border-[#C9DFEE] bg-white p-6 text-xs text-[#5A6D82]">
              No repair bookings yet.
            </p>
          )}
        </div>
      )}

      {/* CUSTOMERS TAB */}
      {activeTab === "customers" && (
        <div className="overflow-x-auto rounded-2xl border border-[#C9DFEE] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#E1F4FF] text-[#0B3D7A]">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Marketing Consent</th>
                <th className="p-3">Status</th>
                <th className="p-3">DPDP Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1EEF8]">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="p-3 font-bold">{c.full_name}</td>
                  <td className="p-3">{c.phone}</td>
                  <td className="p-3">{c.marketing_consent ? "Opted In" : "No"}</td>
                  <td className="p-3">{c.anonymized_at ? "Anonymized" : "Active"}</td>
                  <td className="p-3">
                    {!c.anonymized_at && user.role === "owner" && (
                      <button
                        type="button"
                        onClick={() => void handleAnonymizeCustomer(c.id)}
                        className="rounded border border-red-600 px-2.5 py-1 font-bold text-red-700 hover:bg-red-50"
                      >
                        Anonymize (DPDP)
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* VIDEO PRESENTER WORKFLOW & SHOWROOM MEDIA TAB */}
      {activeTab === "videos" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#1256A4]/30 bg-[#E1F4FF] p-5 text-xs space-y-1.5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0B3D7A]">
              <Video className="h-4 w-4 text-[#1256A4]" aria-hidden="true" />
              Authorized Video Presenter Studio ({PRESENTER_CHARACTER_SPEC.characterRefId})
            </h2>
            <p>
              <strong>Presenter:</strong> {PRESENTER_CHARACTER_SPEC.persona} wearing{" "}
              <strong>{PRESENTER_CHARACTER_SPEC.wardrobe}</strong>.
            </p>
            <p>
              <strong>Workflow:</strong> Draft Grounded 4-Segment Script (15–25s, 9:16) → Review →
              Upload Validated MP4 + WebVTT (per SKU &amp; language) → Approve → Publish.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#C9DFEE] bg-white p-4 text-xs">
            <div>
              <label htmlFor="vid-sku" className="block font-bold text-[#0B3D7A]">
                Select Product SKU
              </label>
              <select
                id="vid-sku"
                value={vidProductId}
                onChange={(e) => setVidProductId(e.target.value)}
                data-testid="video-sku-select"
                className="mt-1 rounded-lg border border-[#C9DFEE] bg-white px-3 py-2"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} — {p.model_number}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="vid-lang" className="block font-bold text-[#0B3D7A]">
                Language
              </label>
              <select
                id="vid-lang"
                value={vidLang}
                onChange={(e) => setVidLang(e.target.value as SupportedLanguage)}
                data-testid="video-lang-select"
                className="mt-1 rounded-lg border border-[#C9DFEE] bg-white px-3 py-2"
              >
                <option value="en-IN">en-IN (English)</option>
                <option value="hi-IN">hi-IN (Hindi)</option>
                <option value="kn-IN">kn-IN (Kannada)</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => void handleCreateDraftVideo()}
              data-testid="video-create-draft-btn"
              className="rounded-lg bg-[#1256A4] px-4 py-2 font-extrabold text-white hover:bg-[#0B3D7A]"
            >
              Generate Grounded 4-Segment Draft Script
            </button>
          </div>

          <div className="space-y-4">
            {videos.map((v) => (
              <div
                key={v.id}
                data-testid={`video-card-${v.sku}-${v.language}`}
                className="rounded-2xl border border-[#C9DFEE] bg-white p-4 text-xs space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-extrabold text-[#0B3D7A]">
                    {v.sku} ({v.language}) — {v.duration_sec}s {v.aspect_ratio}
                  </p>
                  <span
                    data-testid={`video-status-${v.sku}-${v.language}`}
                    className="rounded bg-[#FFDC43] px-2 py-0.5 font-extrabold text-[#0B1F3A]"
                  >
                    {v.status}
                  </span>
                </div>
                <div className="grid gap-1 rounded-xl bg-[#F8FBFF] p-3">
                  <p><strong>0–4s Hook:</strong> {v.script_hook_0_4s}</p>
                  <p><strong>4–9s Intro:</strong> {v.script_intro_4_9s}</p>
                  <p><strong>9–19s Features:</strong> {v.script_features_9_19s}</p>
                  <p><strong>19–25s CTA:</strong> {v.script_cta_19_25s}</p>
                </div>
                <p className="text-[#425466]">
                  MP4: <code>{v.mp4_storage_path || "Not uploaded"}</code> | VTT:{" "}
                  <code>{v.vtt_storage_path || "Not uploaded"}</code>
                </p>

                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E1EEF8] p-3">
                  <label className="font-bold text-[#0B3D7A]">
                    MP4:
                    <input
                      type="file"
                      accept="video/mp4"
                      data-testid={`video-mp4-input-${v.sku}-${v.language}`}
                      onChange={(e) =>
                        setUploadFiles((prev) => ({
                          ...prev,
                          [v.id]: {
                            mp4: e.target.files?.[0] || null,
                            vtt: prev[v.id]?.vtt || null,
                          },
                        }))
                      }
                      className="ml-1"
                    />
                  </label>
                  <label className="font-bold text-[#0B3D7A]">
                    VTT:
                    <input
                      type="file"
                      accept=".vtt,text/vtt"
                      data-testid={`video-vtt-input-${v.sku}-${v.language}`}
                      onChange={(e) =>
                        setUploadFiles((prev) => ({
                          ...prev,
                          [v.id]: {
                            mp4: prev[v.id]?.mp4 || null,
                            vtt: e.target.files?.[0] || null,
                          },
                        }))
                      }
                      className="ml-1"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleUploadVideoPair(v.id)}
                    data-testid={`video-upload-btn-${v.sku}-${v.language}`}
                    className="rounded-lg bg-[#1256A4] px-3 py-1.5 font-bold text-white"
                  >
                    Upload MP4 + VTT
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadVttTemplate(v)}
                    className="rounded-lg border border-[#1256A4] px-3 py-1.5 font-bold text-[#0B3D7A]"
                  >
                    Download .vtt Template
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {v.status === "draft_script" && (
                    <button
                      type="button"
                      onClick={() => void handleTransitionVideo(v, "in_review")}
                      className="rounded-lg border border-[#1256A4] px-3 py-1.5 font-bold text-[#0B3D7A]"
                    >
                      Submit for Review
                    </button>
                  )}
                  {v.status === "uploaded" && (
                    <button
                      type="button"
                      onClick={() => void handleTransitionVideo(v, "approved")}
                      data-testid={`video-approve-btn-${v.sku}-${v.language}`}
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 font-bold text-white"
                    >
                      Approve Clip
                    </button>
                  )}
                  {v.status === "approved" && user.role === "owner" && (
                    <button
                      type="button"
                      onClick={() => void handleTransitionVideo(v, "published")}
                      data-testid={`video-publish-btn-${v.sku}-${v.language}`}
                      className="rounded-lg bg-[#FFDC43] px-3.5 py-1.5 font-extrabold text-[#0B1F3A]"
                    >
                      Publish to Product Page
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Authentic Showroom Photos / Videos Uploader */}
          <section className="rounded-2xl border border-[#C9DFEE] bg-white p-5 space-y-4 text-xs">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B3D7A]">
              <Camera className="h-4 w-4 text-[#1256A4]" aria-hidden="true" />
              Verified Showroom Photos &amp; Videos
            </h2>
            <form onSubmit={handleUploadShopMedia} className="grid gap-3 sm:grid-cols-4">
              <input
                required
                placeholder="Caption (e.g. Ramdurg Showroom Front)"
                value={shopTitleEn}
                onChange={(e) => setShopTitleEn(e.target.value)}
                data-testid="shop-media-title-input"
                className="rounded-lg border border-[#C9DFEE] px-3 py-2 sm:col-span-2"
              />
              <select
                value={shopMediaType}
                onChange={(e) => setShopMediaType(e.target.value as "photo" | "video")}
                className="rounded-lg border border-[#C9DFEE] bg-white px-3 py-2"
              >
                <option value="photo">Photo (JPEG/PNG/WebP)</option>
                <option value="video">Video (MP4)</option>
              </select>
              <input
                type="file"
                required
                accept="image/jpeg,image/png,image/webp,video/mp4"
                data-testid="shop-media-file-input"
                onChange={(e) => setShopMediaFile(e.target.files?.[0] || null)}
                className="py-1"
              />
              <label className="flex items-center gap-2 font-bold text-[#0B3D7A] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={shopVerifyNow}
                  onChange={(e) => setShopVerifyNow(e.target.checked)}
                  className="h-4 w-4 accent-[#1256A4]"
                />
                Mark as Owner-Verified Authentic Showroom Media
              </label>
              <button
                type="submit"
                data-testid="shop-media-upload-btn"
                className="rounded-lg bg-[#1256A4] px-4 py-2 font-extrabold text-white sm:col-span-2"
              >
                Upload Showroom Media
              </button>
            </form>

            {shopMedia.length > 0 && (
              <div className="space-y-2 pt-2">
                {shopMedia.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E1EEF8] p-3"
                  >
                    <span>
                      <strong>{m.title_en}</strong> ({m.media_type}) —{" "}
                      {m.is_owner_verified ? "Owner Verified" : "Unverified"}
                    </span>
                    {user.role === "owner" && (
                      <button
                        type="button"
                        onClick={() => void handleToggleShopMediaVerify(m.id, !m.is_owner_verified)}
                        className="rounded border border-[#1256A4] px-2.5 py-1 font-bold text-[#0B3D7A]"
                      >
                        {m.is_owner_verified ? "Unverify" : "Verify"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* AUDIT LOGS TAB */}
      {activeTab === "audit" && (
        <div className="overflow-x-auto rounded-2xl border border-[#C9DFEE] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#E1F4FF] text-[#0B3D7A]">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">Role</th>
                <th className="p-3">Action</th>
                <th className="p-3">Entity</th>
                <th className="p-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1EEF8]">
              {auditLogs.map((a) => (
                <tr key={a.id}>
                  <td className="p-3 font-mono">{a.created_at}</td>
                  <td className="p-3 font-bold">{a.actor_role}</td>
                  <td className="p-3 font-mono text-[#1256A4]">{a.action}</td>
                  <td className="p-3">
                    {a.entity_type} {a.entity_id ? `(${a.entity_id.slice(0, 8)})` : ""}
                  </td>
                  <td className="p-3">{a.ip_address || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* BACKUP, EXPORT & MFA TAB */}
      {activeTab === "backup" && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-[#C9DFEE] bg-white p-5 space-y-3 text-xs">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B3D7A]">
              <Download className="h-4 w-4 text-[#1256A4]" aria-hidden="true" />
              Backup &amp; CSV Export
            </h2>
            <div className="flex flex-wrap gap-2">
              <a
                href="/api/admin/backup?format=json"
                className="rounded-lg bg-[#1256A4] px-3.5 py-2 font-bold text-white"
              >
                Download Full JSON Backup
              </a>
              <a
                href="/api/admin/backup?format=csv&entity=products"
                className="rounded-lg border border-[#1256A4] px-3 py-2 font-bold text-[#0B3D7A]"
              >
                Export Products CSV
              </a>
              <a
                href="/api/admin/backup?format=csv&entity=orders"
                className="rounded-lg border border-[#1256A4] px-3 py-2 font-bold text-[#0B3D7A]"
              >
                Export Orders CSV
              </a>
              <a
                href="/api/admin/backup?format=csv&entity=repairs"
                className="rounded-lg border border-[#1256A4] px-3 py-2 font-bold text-[#0B3D7A]"
              >
                Export Repairs CSV
              </a>
            </div>
            <div className="pt-3 border-t border-[#E1EEF8]">
              <label className="flex items-center gap-1.5 font-bold text-[#0B3D7A]">
                <Upload className="h-4 w-4 text-[#1256A4]" aria-hidden="true" />
                Restore from JSON Backup Snapshot
              </label>
              <input
                type="file"
                accept="application/json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const text = await file.text();
                  const res = await fetch("/api/admin/backup", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: text,
                  });
                  const d = await res.json();
                  setActionMsg(
                    res.ok
                      ? `Restored backup (${d.counts.products} products).`
                      : `Restore error: ${d.error}`
                  );
                  await loadDashboardData();
                }}
                className="mt-2 block text-xs"
              />
            </div>
          </section>

          <section className="rounded-2xl border border-[#C9DFEE] bg-white p-5 space-y-3 text-xs">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B3D7A]">
              <KeyRound className="h-4 w-4 text-[#1256A4]" aria-hidden="true" />
              TOTP Authenticator MFA
            </h2>
            {user.mfa_enabled ? (
              <p className="flex items-center gap-1.5 font-bold text-emerald-800">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                TOTP Multi-Factor Authentication is active on this account.
              </p>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void handleStartMfa()}
                  className="rounded-lg bg-[#FFDC43] px-4 py-2 font-extrabold text-[#0B1F3A]"
                >
                  Generate TOTP Secret
                </button>
                {mfaSecret && (
                  <div className="space-y-2 rounded-xl bg-[#F8FBFF] p-3">
                    <p>
                      Add secret to Google Authenticator / Authy:{" "}
                      <code className="font-mono font-bold text-[#1256A4]">{mfaSecret}</code>
                    </p>
                    <div className="flex gap-2">
                      <input
                        placeholder="Enter 6-digit code"
                        value={mfaVerifyCode}
                        onChange={(e) => setMfaVerifyCode(e.target.value)}
                        className="rounded border border-[#C9DFEE] px-2.5 py-1.5 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => void handleVerifyMfa()}
                        className="rounded bg-[#1256A4] px-3 py-1.5 font-bold text-white"
                      >
                        Verify &amp; Enable
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
