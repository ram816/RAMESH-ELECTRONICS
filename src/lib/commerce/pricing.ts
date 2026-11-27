import type { Product } from "@/lib/types";

export interface CartCalculationInputItem {
  product: Product;
  quantity: number;
}

export interface ComputedOrderLine {
  product_id: string;
  sku: string;
  product_name: string;
  unit_mrp_paise: number;
  unit_price_paise: number;
  gst_rate_pct: number;
  quantity: number;
  line_total_paise: number;
  taxable_value_paise: number;
  gst_amount_paise: number;
}

export interface ComputedOrderTotals {
  lines: ComputedOrderLine[];
  mrp_total_paise: number;
  subtotal_paise: number; // selling price inclusive of GST (Indian retail standard)
  taxable_subtotal_paise: number;
  discount_paise: number;
  tax_paise: number;
  cgst_paise: number;
  sgst_paise: number;
  igst_paise: number;
  shipping_paise: number;
  total_paise: number;
}

export function computeDiscountPercent(mrpPaise: number, pricePaise: number): number {
  if (mrpPaise <= 0 || pricePaise >= mrpPaise) return 0;
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}

/**
 * Computes Indian GST-inclusive retail order totals strictly from database products.
 * - Local Ramdurg (pincode 591123): Free delivery above ₹10,000, else ₹199.
 * - Other Karnataka / India pincodes: Free delivery above ₹25,000, else ₹499.
 * - Intra-state (Karnataka): split 50/50 into CGST and SGST.
 * - Inter-state: IGST.
 */
export function calculateOrderTotals(
  items: CartCalculationInputItem[],
  shippingState: string,
  pincode: string
): ComputedOrderTotals {
  if (!items.length) {
    throw new Error("Order must contain at least one item.");
  }

  let mrpTotal = 0;
  let subtotal = 0;
  let taxableTotal = 0;
  let taxTotal = 0;

  const lines: ComputedOrderLine[] = items.map(({ product, quantity }) => {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error(`Invalid quantity for SKU ${product.sku}`);
    }
    if (quantity > product.stock_qty) {
      throw new Error(`Insufficient stock for SKU ${product.sku}. Available: ${product.stock_qty}`);
    }

    const lineMrp = product.mrp_paise * quantity;
    const lineTotal = product.price_paise * quantity;
    // Selling price in Indian retail is GST-inclusive: taxable = lineTotal / (1 + gst/100)
    const taxable = Math.round(lineTotal / (1 + product.gst_rate_pct / 100));
    const gst = lineTotal - taxable;

    mrpTotal += lineMrp;
    subtotal += lineTotal;
    taxableTotal += taxable;
    taxTotal += gst;

    return {
      product_id: product.id,
      sku: product.sku,
      product_name: product.name_en,
      unit_mrp_paise: product.mrp_paise,
      unit_price_paise: product.price_paise,
      gst_rate_pct: product.gst_rate_pct,
      quantity,
      line_total_paise: lineTotal,
      taxable_value_paise: taxable,
      gst_amount_paise: gst,
    };
  });

  const discountPaise = Math.max(0, mrpTotal - subtotal);

  const cleanPin = pincode.trim();
  const isLocalRamdurg = cleanPin === "591123";
  let shippingPaise = 0;
  if (isLocalRamdurg) {
    shippingPaise = subtotal >= 1_000_000 ? 0 : 19_900; // Free >= ₹10,000, else ₹199
  } else {
    shippingPaise = subtotal >= 2_500_000 ? 0 : 49_900; // Free >= ₹25,000, else ₹499
  }

  const isKarnataka = shippingState.trim().toLowerCase() === "karnataka";
  const cgstPaise = isKarnataka ? Math.floor(taxTotal / 2) : 0;
  const sgstPaise = isKarnataka ? taxTotal - cgstPaise : 0;
  const igstPaise = isKarnataka ? 0 : taxTotal;

  return {
    lines,
    mrp_total_paise: mrpTotal,
    subtotal_paise: subtotal,
    taxable_subtotal_paise: taxableTotal,
    discount_paise: discountPaise,
    tax_paise: taxTotal,
    cgst_paise: cgstPaise,
    sgst_paise: sgstPaise,
    igst_paise: igstPaise,
    shipping_paise: shippingPaise,
    total_paise: subtotal + shippingPaise,
  };
}

export function formatInr(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(rupees);
}
