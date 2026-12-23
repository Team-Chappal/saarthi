/**
 * SAARTHI — GST utilities (India layer).
 *
 * All money is handled in integer minor units (paise). Tax is always computed
 * by code, never by a language model.
 */
import { GST_STATE_CODES, isValidGstin, normalizeGstin, validateGstin } from "./gstin";

export const HSN_LENGTHS = [2, 4, 6, 8] as const;

export type HsnValidation = {
  valid: boolean;
  normalized: string;
  kind: "hsn" | "sac" | null;
  length: number;
  chapter: string | null;
  errors: string[];
};

export function validateHsn(input: string): HsnValidation {
  const normalized = String(input ?? "").trim();
  const errors: string[] = [];
  if (!/^[0-9]+$/.test(normalized)) errors.push("HSN/SAC must contain digits only");
  const length = normalized.length;
  if (!(HSN_LENGTHS as readonly number[]).includes(length)) {
    errors.push("HSN/SAC must be 2, 4, 6 or 8 digits");
  }
  const isSac = normalized.startsWith("99");
  if (isSac && length !== 6) errors.push("SAC codes are 6 digits starting with 99");
  return {
    valid: errors.length === 0,
    normalized,
    kind: errors.length === 0 ? (isSac ? "sac" : "hsn") : null,
    length,
    chapter: length >= 2 ? normalized.slice(0, 2) : null,
    errors,
  };
}

/**
 * Indicative GST slab hints by HSN chapter (basis points). Businesses should
 * override the rate on each catalog item; these hints keep defaults sensible.
 */
export const INDICATIVE_HSN_RATE_BPS: Readonly<Record<string, number>> = {
  "04": 500,
  "10": 500,
  "17": 500,
  "19": 500,
  "20": 500,
  "30": 500,
  "61": 500,
  "62": 500,
  "63": 500,
  "84": 1800,
  "85": 1800,
  "87": 1800,
  "99": 1800,
};

export const DEFAULT_GST_RATE_BPS = 1800;

export function hintGstRateBps(hsn: string): number {
  const chapter = String(hsn ?? "").trim().slice(0, 2);
  return INDICATIVE_HSN_RATE_BPS[chapter] ?? DEFAULT_GST_RATE_BPS;
}

export type GstBreakdown = {
  /** Amount used for the tax base and total (paise). */
  amountMinor: number;
  taxableMinor: number;
  rateBps: number;
  taxMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalMinor: number;
  interState: boolean;
};

export type ComputeGstInput = {
  amountMinor: number;
  rateBps: number;
  /** True when `amountMinor` already includes GST. */
  inclusive?: boolean;
  interState?: boolean;
};

export function computeGst(input: ComputeGstInput): GstBreakdown {
  const amountMinor = Math.round(Number(input.amountMinor));
  const rateBps = Math.round(Number(input.rateBps));
  if (!Number.isFinite(amountMinor) || amountMinor < 0) throw new Error("amountMinor must be >= 0");
  if (!Number.isFinite(rateBps) || rateBps < 0) throw new Error("rateBps must be >= 0");

  const inclusive = Boolean(input.inclusive);
  const interState = Boolean(input.interState);

  const taxableMinor = inclusive
    ? Math.round((amountMinor * 10000) / (10000 + rateBps))
    : amountMinor;
  const taxMinor = inclusive
    ? amountMinor - taxableMinor
    : Math.round((amountMinor * rateBps) / 10000);

  let cgstMinor = 0;
  let sgstMinor = 0;
  let igstMinor = 0;
  if (interState) {
    igstMinor = taxMinor;
  } else {
    cgstMinor = Math.floor(taxMinor / 2);
    sgstMinor = taxMinor - cgstMinor;
  }

  return {
    amountMinor,
    taxableMinor,
    rateBps,
    taxMinor,
    cgstMinor,
    sgstMinor,
    igstMinor,
    totalMinor: taxableMinor + taxMinor,
    interState,
  };
}

/** Indian financial year label for a date (April–March), e.g. 2026-12-23 → "26-27". */
export function financialYearLabel(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) throw new Error("Invalid date");
  const year = d.getUTCFullYear();
  const startYear = d.getUTCMonth() + 1 >= 4 ? year : year - 1;
  return `${String(startYear).slice(2)}-${String(startYear + 1).slice(2)}`;
}

/** Formats an invoice number such as SRT/26-27/0001. */
export function formatInvoiceNumber(input: {
  prefix?: string;
  date: Date | string;
  sequence: number;
  width?: number;
}): string {
  const prefix = (input.prefix ?? "SRT").trim().toUpperCase();
  const sequence = Math.trunc(input.sequence);
  if (!Number.isFinite(sequence) || sequence < 1) throw new Error("sequence must be >= 1");
  const width = Math.max(1, Math.trunc(input.width ?? 4));
  return `${prefix}/${financialYearLabel(input.date)}/${String(sequence).padStart(width, "0")}`;
}

export type GstInvoiceLineInput = {
  description: string;
  hsn: string;
  quantity: number;
  unitPriceMinor: number;
  gstRateBps: number;
  discountMinor?: number;
};

export type GstInvoiceInput = {
  invoiceNumber: string;
  invoiceDate: string;
  seller: {
    name: string;
    gstin: string;
    stateCode?: string;
    address?: string;
  };
  buyer?: {
    name: string;
    gstin?: string;
    stateCode?: string;
    address?: string;
    phone?: string;
  };
  placeOfSupplyStateCode?: string;
  lines: GstInvoiceLineInput[];
  shippingMinor?: number;
  /** When true each line's unit price is treated as GST-inclusive. */
  taxInclusive?: boolean;
};

export type GstInvoiceLine = {
  description: string;
  hsn: string;
  quantity: number;
  unitPriceMinor: number;
  discountMinor: number;
  taxableMinor: number;
  gstRateBps: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  lineTotalMinor: number;
};

export type GstInvoice = {
  invoiceNumber: string;
  invoiceDate: string;
  sellerName: string;
  sellerGstin: string;
  sellerStateCode: string;
  sellerStateName: string;
  buyerName: string | null;
  buyerGstin: string | null;
  placeOfSupplyStateCode: string;
  placeOfSupplyStateName: string;
  supplyType: "intra_state" | "inter_state";
  lines: GstInvoiceLine[];
  taxableTotalMinor: number;
  cgstTotalMinor: number;
  sgstTotalMinor: number;
  igstTotalMinor: number;
  taxTotalMinor: number;
  shippingMinor: number;
  grandTotalMinor: number;
};

export type BuildGstInvoiceResult =
  | { ok: true; invoice: GstInvoice; errors: [] }
  | { ok: false; invoice: null; errors: string[] };

export function buildGstInvoice(input: GstInvoiceInput): BuildGstInvoiceResult {
  const errors: string[] = [];

  if (!input.invoiceNumber?.trim()) errors.push("invoiceNumber is required");
  if (!input.invoiceDate || Number.isNaN(new Date(input.invoiceDate).getTime())) {
    errors.push("invoiceDate is invalid");
  }
  if (!input.seller?.name?.trim()) errors.push("seller.name is required");

  const sellerGstin = validateGstin(input.seller?.gstin ?? "");
  if (!sellerGstin.valid) {
    errors.push(...sellerGstin.errors.map((message) => `seller.gstin: ${message}`));
  }
  const sellerStateCode = input.seller?.stateCode?.trim() || sellerGstin.stateCode || "";
  if (!GST_STATE_CODES[sellerStateCode]) errors.push("seller.stateCode is invalid");

  let buyerGstinNormalized: string | null = null;
  if (input.buyer?.gstin?.trim()) {
    const buyerGstin = validateGstin(input.buyer.gstin);
    if (!buyerGstin.valid) {
      errors.push(...buyerGstin.errors.map((message) => `buyer.gstin: ${message}`));
    } else {
      buyerGstinNormalized = buyerGstin.normalized;
    }
  }

  const placeOfSupplyStateCode =
    input.placeOfSupplyStateCode?.trim() ||
    input.buyer?.stateCode?.trim() ||
    (buyerGstinNormalized ? buyerGstinNormalized.slice(0, 2) : "") ||
    sellerStateCode;
  if (!GST_STATE_CODES[placeOfSupplyStateCode]) errors.push("placeOfSupplyStateCode is invalid");

  if (!Array.isArray(input.lines) || input.lines.length === 0) errors.push("At least one invoice line is required");

  const interState = Boolean(sellerStateCode && placeOfSupplyStateCode && sellerStateCode !== placeOfSupplyStateCode);
  const lines: GstInvoiceLine[] = [];

  for (let index = 0; index < (input.lines?.length ?? 0); index += 1) {
    const line = input.lines[index]!;
    const prefix = `lines[${index}]`;
    if (!line.description?.trim()) errors.push(`${prefix}.description is required`);
    const hsn = validateHsn(line.hsn);
    if (!hsn.valid) errors.push(...hsn.errors.map((message) => `${prefix}.hsn: ${message}`));
    const quantity = Number(line.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) errors.push(`${prefix}.quantity must be > 0`);
    const unitPriceMinor = Math.round(Number(line.unitPriceMinor));
    if (!Number.isFinite(unitPriceMinor) || unitPriceMinor < 0) errors.push(`${prefix}.unitPriceMinor must be >= 0`);
    const discountMinor = Math.round(Number(line.discountMinor ?? 0));
    if (!Number.isFinite(discountMinor) || discountMinor < 0) errors.push(`${prefix}.discountMinor must be >= 0`);
    const gstRateBps = Math.round(Number(line.gstRateBps));
    if (!Number.isFinite(gstRateBps) || gstRateBps < 0) errors.push(`${prefix}.gstRateBps must be >= 0`);
    if (errors.length > 0 && hsn.errors.length > 0) continue;

    const grossMinor = Math.round(quantity * unitPriceMinor);
    const netMinor = grossMinor - discountMinor;
    if (netMinor < 0) {
      errors.push(`${prefix}.discountMinor cannot exceed line gross amount`);
      continue;
    }
    if (!hsn.valid) continue;

    const gst = computeGst({
      amountMinor: netMinor,
      rateBps: Number.isFinite(gstRateBps) ? gstRateBps : 0,
      inclusive: Boolean(input.taxInclusive),
      interState,
    });
    lines.push({
      description: line.description.trim(),
      hsn: hsn.normalized,
      quantity,
      unitPriceMinor,
      discountMinor,
      taxableMinor: gst.taxableMinor,
      gstRateBps: gst.rateBps,
      cgstMinor: gst.cgstMinor,
      sgstMinor: gst.sgstMinor,
      igstMinor: gst.igstMinor,
      lineTotalMinor: gst.totalMinor,
    });
  }

  const shippingMinor = Math.round(Number(input.shippingMinor ?? 0));
  if (!Number.isFinite(shippingMinor) || shippingMinor < 0) errors.push("shippingMinor must be >= 0");

  if (errors.length > 0) return { ok: false, invoice: null, errors };

  const totals = lines.reduce(
    (acc, line) => ({
      taxable: acc.taxable + line.taxableMinor,
      cgst: acc.cgst + line.cgstMinor,
      sgst: acc.sgst + line.sgstMinor,
      igst: acc.igst + line.igstMinor,
    }),
    { taxable: 0, cgst: 0, sgst: 0, igst: 0 },
  );
  const taxTotalMinor = totals.cgst + totals.sgst + totals.igst;

  return {
    ok: true,
    errors: [],
    invoice: {
      invoiceNumber: input.invoiceNumber.trim(),
      invoiceDate: input.invoiceDate,
      sellerName: input.seller.name.trim(),
      sellerGstin: sellerGstin.normalized,
      sellerStateCode,
      sellerStateName: GST_STATE_CODES[sellerStateCode] ?? "",
      buyerName: input.buyer?.name?.trim() || null,
      buyerGstin: buyerGstinNormalized,
      placeOfSupplyStateCode,
      placeOfSupplyStateName: GST_STATE_CODES[placeOfSupplyStateCode] ?? "",
      supplyType: interState ? "inter_state" : "intra_state",
      lines,
      taxableTotalMinor: totals.taxable,
      cgstTotalMinor: totals.cgst,
      sgstTotalMinor: totals.sgst,
      igstTotalMinor: totals.igst,
      taxTotalMinor,
      shippingMinor,
      grandTotalMinor: totals.taxable + taxTotalMinor + shippingMinor,
    },
  };
}

/** Convenience: normalize + validate both GSTIN spellings used across the app. */
export function normalizeAndValidateGstin(input: string): { normalized: string; valid: boolean } {
  const normalized = normalizeGstin(input);
  return { normalized, valid: isValidGstin(normalized) };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function inr(minor: number): string {
  return `₹${(minor / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Renders a print-ready, self-contained HTML document for a validated GST
 * invoice. The same string can be sent to a PDF renderer or printed to PDF.
 */
export function renderGstInvoiceHtml(invoice: GstInvoice): string {
  const rows = invoice.lines
    .map(
      (line) => `<tr>
        <td>${escapeHtml(line.description)}</td>
        <td class="num">${escapeHtml(line.hsn)}</td>
        <td class="num">${line.quantity}</td>
        <td class="num">${inr(line.unitPriceMinor)}</td>
        <td class="num">${inr(line.discountMinor)}</td>
        <td class="num">${inr(line.taxableMinor)}</td>
        <td class="num">${(line.gstRateBps / 100).toFixed(2)}%</td>
        <td class="num">${inr(line.cgstMinor)}</td>
        <td class="num">${inr(line.sgstMinor)}</td>
        <td class="num">${inr(line.igstMinor)}</td>
        <td class="num">${inr(line.lineTotalMinor)}</td>
      </tr>`,
    )
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Tax Invoice ${escapeHtml(invoice.invoiceNumber)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #1c1a16; margin: 32px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .muted { color: #5d594f; font-size: 12px; }
  .head { display: flex; justify-content: space-between; gap: 24px; border-bottom: 2px solid #1c1a16; padding-bottom: 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
  th, td { border: 1px solid #c9c4b8; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f5f1e8; }
  .num { text-align: right; white-space: nowrap; }
  .totals { margin-top: 16px; margin-left: auto; width: 320px; font-size: 13px; }
  .totals td { border: none; padding: 4px 0; }
  .grand td { font-weight: bold; border-top: 2px solid #1c1a16; padding-top: 8px; }
  .parties { display: flex; gap: 32px; margin-top: 16px; font-size: 12px; }
  .parties > div { flex: 1; }
</style>
</head>
<body>
  <div class="head">
    <div>
      <h1>Tax Invoice</h1>
      <div class="muted">${escapeHtml(invoice.sellerName)}</div>
      <div class="muted">GSTIN: ${escapeHtml(invoice.sellerGstin)} · State: ${escapeHtml(invoice.sellerStateName)} (${escapeHtml(invoice.sellerStateCode)})</div>
    </div>
    <div style="text-align:right">
      <div><strong>Invoice No:</strong> ${escapeHtml(invoice.invoiceNumber)}</div>
      <div><strong>Date:</strong> ${escapeHtml(invoice.invoiceDate)}</div>
      <div><strong>Supply:</strong> ${invoice.supplyType === "inter_state" ? "Inter-state (IGST)" : "Intra-state (CGST + SGST)"}</div>
    </div>
  </div>
  <div class="parties">
    <div>
      <strong>Bill to</strong><br />
      ${escapeHtml(invoice.buyerName ?? "Cash customer")}<br />
      ${invoice.buyerGstin ? `GSTIN: ${escapeHtml(invoice.buyerGstin)}<br />` : ""}
      Place of supply: ${escapeHtml(invoice.placeOfSupplyStateName)} (${escapeHtml(invoice.placeOfSupplyStateCode)})
    </div>
    <div>
      <strong>Payment</strong><br />
      All amounts in INR. Computer-generated invoice.
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Description</th><th>HSN/SAC</th><th>Qty</th><th>Rate</th><th>Discount</th><th>Taxable</th><th>GST</th><th>CGST</th><th>SGST</th><th>IGST</th><th>Total</th>
      </tr>
    </thead>
    <tbody>
${rows}
    </tbody>
  </table>
  <table class="totals">
    <tr><td>Taxable value</td><td class="num">${inr(invoice.taxableTotalMinor)}</td></tr>
    <tr><td>CGST</td><td class="num">${inr(invoice.cgstTotalMinor)}</td></tr>
    <tr><td>SGST</td><td class="num">${inr(invoice.sgstTotalMinor)}</td></tr>
    <tr><td>IGST</td><td class="num">${inr(invoice.igstTotalMinor)}</td></tr>
    <tr><td>Shipping</td><td class="num">${inr(invoice.shippingMinor)}</td></tr>
    <tr class="grand"><td>Grand total</td><td class="num">${inr(invoice.grandTotalMinor)}</td></tr>
  </table>
</body>
</html>`;
}
