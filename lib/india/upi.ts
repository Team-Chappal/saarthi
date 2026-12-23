/**
 * SAARTHI — UPI utilities (India layer).
 *
 * Builds UPI deep links and deterministically matches incoming UPI payments to
 * open orders. Never guesses silently: ambiguous or unmatched payments go to
 * the owner approval queue.
 */

export const UPI_VPA_PATTERN = /^[A-Za-z0-9._-]{2,256}@[A-Za-z][A-Za-z0-9.]{1,63}$/;

export function normalizeVpa(input: string): string {
  return String(input ?? "").trim().toLowerCase();
}

export function isValidVpa(input: string): boolean {
  return UPI_VPA_PATTERN.test(normalizeVpa(input));
}

export type UpiLinkInput = {
  vpa: string;
  payeeName: string;
  amountMinor: number;
  note?: string;
  reference?: string;
  merchantCode?: string;
};

export type UpiLinkResult =
  | { ok: true; uri: string; errors: [] }
  | { ok: false; uri: null; errors: string[] };

function encode(value: string): string {
  return encodeURIComponent(value).replace(/%20/g, "%20");
}

export function buildUpiUri(input: UpiLinkInput): UpiLinkResult {
  const errors: string[] = [];
  const vpa = normalizeVpa(input.vpa);
  if (!isValidVpa(vpa)) errors.push("Invalid UPI VPA (expected name@bank)");
  if (!input.payeeName?.trim()) errors.push("payeeName is required");
  const amountMinor = Math.round(Number(input.amountMinor));
  if (!Number.isFinite(amountMinor) || amountMinor <= 0) errors.push("amountMinor must be > 0");
  if (input.note && input.note.length > 50) errors.push("note must be at most 50 characters");

  if (errors.length > 0) return { ok: false, uri: null, errors };

  const amount = (amountMinor / 100).toFixed(2);
  const params: Array<[string, string]> = [
    ["pa", vpa],
    ["pn", input.payeeName.trim()],
    ["am", amount],
    ["cu", "INR"],
  ];
  if (input.note?.trim()) params.push(["tn", input.note.trim()]);
  if (input.reference?.trim()) params.push(["tr", input.reference.trim()]);
  if (input.merchantCode?.trim()) params.push(["mc", input.merchantCode.trim()]);

  const query = params.map(([key, value]) => `${key}=${encode(value)}`).join("&");
  return { ok: true, uri: `upi://pay?${query}`, errors: [] };
}

export type UpiPaymentStatus = "success" | "pending" | "failed";

export type UpiPaymentEvent = {
  amountMinor: number;
  status: UpiPaymentStatus;
  /** UPI transaction reference / RRN / UTR, when supplied by the provider. */
  utr?: string;
  /** Merchant order reference sent in `tr`. */
  reference?: string;
  payerVpa?: string;
  receivedAt?: string;
};

export type UpiOrderCandidate = {
  orderId: string;
  amountMinor: number;
  reference?: string;
  customerPhone?: string;
};

export type UpiMatchResult =
  | {
      status: "matched";
      orderId: string;
      confidence: "exact_reference" | "exact_order_id" | "unique_amount";
      reason: string;
    }
  | { status: "ambiguous" | "unmatched" | "pending" | "failed"; orderId: null; confidence: "none"; reason: string; candidateOrderIds?: string[] };

function normalizeRef(value?: string): string {
  return String(value ?? "").trim().toUpperCase();
}

export function matchUpiPayment(payment: UpiPaymentEvent, candidates: readonly UpiOrderCandidate[]): UpiMatchResult {
  if (payment.status === "pending") {
    return { status: "pending", orderId: null, confidence: "none", reason: "Payment is still pending." };
  }
  if (payment.status === "failed") {
    return { status: "failed", orderId: null, confidence: "none", reason: "Payment failed." };
  }

  const paymentRef = normalizeRef(payment.reference);
  if (paymentRef) {
    const byOrderId = candidates.find((candidate) => normalizeRef(candidate.orderId) === paymentRef);
    if (byOrderId) {
      return {
        status: "matched",
        orderId: byOrderId.orderId,
        confidence: "exact_order_id",
        reason: `Reference matches order ${byOrderId.orderId}.`,
      };
    }
    const byReference = candidates.filter((candidate) => normalizeRef(candidate.reference) && normalizeRef(candidate.reference) === paymentRef);
    if (byReference.length === 1) {
      return {
        status: "matched",
        orderId: byReference[0]!.orderId,
        confidence: "exact_reference",
        reason: `Reference matches ${byReference[0]!.orderId}.`,
      };
    }
    if (byReference.length > 1) {
      return {
        status: "ambiguous",
        orderId: null,
        confidence: "none",
        reason: "Reference matches more than one open order.",
        candidateOrderIds: byReference.map((candidate) => candidate.orderId),
      };
    }
  }

  const amount = Math.round(Number(payment.amountMinor));
  if (!Number.isFinite(amount) || amount <= 0) {
    return { status: "unmatched", orderId: null, confidence: "none", reason: "Invalid payment amount." };
  }

  const amountMatches = candidates.filter((candidate) => Math.round(Number(candidate.amountMinor)) === amount);
  if (amountMatches.length === 1) {
    return {
      status: "matched",
      orderId: amountMatches[0]!.orderId,
      confidence: "unique_amount",
      reason: `Only one open order matches the paid amount.`,
    };
  }
  if (amountMatches.length > 1) {
    return {
      status: "ambiguous",
      orderId: null,
      confidence: "none",
      reason: "More than one open order has the same amount — owner must confirm.",
      candidateOrderIds: amountMatches.map((candidate) => candidate.orderId),
    };
  }
  return { status: "unmatched", orderId: null, confidence: "none", reason: "No open order matches this amount or reference." };
}

/** Normalizes common Indian payment provider fields into a UpiPaymentEvent. */
export function normalizeUpiProviderEvent(raw: Record<string, unknown>): UpiPaymentEvent {
  const pick = (...keys: string[]): unknown => {
    for (const key of keys) if (raw[key] !== undefined && raw[key] !== null) return raw[key];
    return undefined;
  };
  const rawStatus = String(pick("status", "payment_status", "state") ?? "").toLowerCase();
  const status: UpiPaymentStatus =
    ["success", "successful", "captured", "paid", "completed", "settled"].includes(rawStatus)
      ? "success"
      : ["failed", "failure", "declined", "cancelled", "canceled"].includes(rawStatus)
        ? "failed"
        : "pending";

  const rawAmount = Number(pick("amountMinor", "amount_minor", "amount_paise", "amount"));
  const amountMinor = Number.isFinite(rawAmount)
    ? String(pick("amountMinor", "amount_minor", "amount_paise")) !== "undefined"
      ? Math.round(rawAmount)
      : Math.round(rawAmount * 100)
    : 0;

  const utrRaw = pick("utr", "rrn", "bank_reference", "bankReference", "transaction_id", "txn_id");
  const refRaw = pick("reference", "order_reference", "merchant_reference", "tr", "receipt");
  const payerRaw = pick("payerVpa", "payer_vpa", "vpa", "payer_address");
  const receivedRaw = pick("receivedAt", "received_at", "paid_at", "timestamp");

  return {
    amountMinor,
    status,
    ...(utrRaw ? { utr: String(utrRaw) } : {}),
    ...(refRaw ? { reference: String(refRaw) } : {}),
    ...(payerRaw ? { payerVpa: String(payerRaw) } : {}),
    ...(receivedRaw ? { receivedAt: String(receivedRaw) } : {}),
  };
}
