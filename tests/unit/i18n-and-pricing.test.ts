import { describe, expect, it } from "vitest";
import { COMPANY_NAME } from "@/lib/config";
import { TRANSLATIONS } from "@/lib/i18n/translations";
import { calculateOrderTotals, computeDiscountPercent } from "@/lib/commerce/pricing";
import { SANDBOX_SEED_PRODUCTS } from "@/lib/db/seed-data";
import { REPAIR_STATUSES } from "@/lib/types";

function collectKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe("i18n & Brand Integrity", () => {
  it("preserves exact company name in all three languages", () => {
    expect(COMPANY_NAME).toBe("RAMESH ELECTRONICS AND HOME APPLIANCES");
    for (const lang of ["en-IN", "hi-IN", "kn-IN"] as const) {
      expect(TRANSLATIONS[lang].meta.title).toBe("RAMESH ELECTRONICS AND HOME APPLIANCES");
      expect(TRANSLATIONS[lang].home.heroTitle).toBe("RAMESH ELECTRONICS AND HOME APPLIANCES");
    }
  });

  it("has 100% key parity across en-IN, hi-IN, and kn-IN including errors and ARIA labels", () => {
    const enKeys = collectKeys(TRANSLATIONS["en-IN"] as unknown as Record<string, unknown>);
    const hiKeys = collectKeys(TRANSLATIONS["hi-IN"] as unknown as Record<string, unknown>);
    const knKeys = collectKeys(TRANSLATIONS["kn-IN"] as unknown as Record<string, unknown>);

    expect(hiKeys).toEqual(enKeys);
    expect(knKeys).toEqual(enKeys);
    expect(enKeys).toContain("a11y.skipToContent");
    expect(enKeys).toContain("errors.photoConsentRequired");
    for (const st of REPAIR_STATUSES) {
      expect(TRANSLATIONS["en-IN"].repairs.statuses[st]).toBeTruthy();
      expect(TRANSLATIONS["hi-IN"].repairs.statuses[st]).toBeTruthy();
      expect(TRANSLATIONS["kn-IN"].repairs.statuses[st]).toBeTruthy();
    }
  });
});

describe("Commerce Pricing, Discount & GST Calculations", () => {
  it("computes intra-state CGST + SGST and free Ramdurg shipping above ₹10,000", () => {
    const tv = SANDBOX_SEED_PRODUCTS[0]; // ₹32,990, MRP ₹49,990, 18% GST
    const totals = calculateOrderTotals([{ product: tv, quantity: 1 }], "Karnataka", "591123");

    expect(totals.subtotal_paise).toBe(tv.price_paise);
    expect(totals.discount_paise).toBe(tv.mrp_paise - tv.price_paise);
    expect(totals.shipping_paise).toBe(0);
    expect(totals.igst_paise).toBe(0);
    expect(totals.cgst_paise + totals.sgst_paise).toBe(totals.tax_paise);
    expect(totals.taxable_subtotal_paise + totals.tax_paise).toBe(totals.subtotal_paise);
    expect(totals.total_paise).toBe(tv.price_paise);
    expect(computeDiscountPercent(tv.mrp_paise, tv.price_paise)).toBe(34);
  });

  it("computes inter-state IGST and standard outstation shipping below ₹25,000", () => {
    const mw = SANDBOX_SEED_PRODUCTS[4]; // ₹12,990
    const totals = calculateOrderTotals([{ product: mw, quantity: 1 }], "Maharashtra", "411001");

    expect(totals.cgst_paise).toBe(0);
    expect(totals.sgst_paise).toBe(0);
    expect(totals.igst_paise).toBe(totals.tax_paise);
    expect(totals.shipping_paise).toBe(49_900); // ₹499
    expect(totals.total_paise).toBe(mw.price_paise + 49_900);
  });

  it("rejects quantities exceeding stock", () => {
    const tv = SANDBOX_SEED_PRODUCTS[0];
    expect(() =>
      calculateOrderTotals([{ product: tv, quantity: tv.stock_qty + 1 }], "Karnataka", "591123")
    ).toThrow(/Insufficient stock/);
  });
});
