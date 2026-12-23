/**
 * SAARTHI — Owner approvals & daily brief (India layer).
 *
 * Pure rules that decide when the agent must ask the owner before acting and
 * assemble the 8 PM WhatsApp brief from the day's activity.
 */
import { renderMessage, type IndiaLanguage } from "./language";

export const DEFAULT_DISCOUNT_APPROVAL_PCT = 10;
export const DEFAULT_REFUND_APPROVAL_MINOR = 0;

export type ApprovalAction = "discount" | "refund" | "unmatched_payment" | "gst_exception" | "cancel";

export type ApprovalPolicy = {
  /** Discount percentage above which owner approval is required. */
  discountPctThreshold: number;
  /** Refund amount above which owner approval is required (0 = every refund). */
  refundThresholdMinor: number;
  /** Require approval for unmatched UPI payments (recommended true). */
  unmatchedPaymentRequiresApproval: boolean;
};

export const DEFAULT_APPROVAL_POLICY: ApprovalPolicy = {
  discountPctThreshold: DEFAULT_DISCOUNT_APPROVAL_PCT,
  refundThresholdMinor: DEFAULT_REFUND_APPROVAL_MINOR,
  unmatchedPaymentRequiresApproval: true,
};

export type ApprovalRequest = {
  action: ApprovalAction;
  /** Amount involved (discount/refund/shipping etc.) in paise. */
  amountMinor: number;
  /** Order total in paise (used for discount % and context). */
  orderTotalMinor: number;
  /** Whether the order has already been dispatched (for cancellations). */
  dispatched?: boolean;
  reason?: string;
};

export type ApprovalDecision = {
  requiresApproval: boolean;
  action: ApprovalAction;
  reason: string;
  amountMinor: number;
  orderTotalMinor: number;
  discountPct: number | null;
};

export function evaluateApproval(
  request: ApprovalRequest,
  policy: ApprovalPolicy = DEFAULT_APPROVAL_POLICY,
): ApprovalDecision {
  const amountMinor = Math.max(0, Math.round(Number(request.amountMinor) || 0));
  const orderTotalMinor = Math.max(0, Math.round(Number(request.orderTotalMinor) || 0));
  const discountPct = orderTotalMinor > 0 && request.action === "discount"
    ? Math.round((amountMinor / orderTotalMinor) * 10000) / 100
    : null;

  const base = { action: request.action, amountMinor, orderTotalMinor, discountPct };

  if (request.action === "discount") {
    const pct = discountPct ?? 0;
    const requires = pct > policy.discountPctThreshold;
    return {
      ...base,
      requiresApproval: requires,
      reason: requires
        ? `Discount of ${pct}% is above the ${policy.discountPctThreshold}% policy limit.`
        : `Discount of ${pct}% is within policy.`,
    };
  }

  if (request.action === "refund") {
    const requires = amountMinor > policy.refundThresholdMinor || policy.refundThresholdMinor === 0;
    return {
      ...base,
      requiresApproval: requires,
      reason: requires ? "Refunds always need owner approval under current policy." : "Refund within auto-approval limit.",
    };
  }

  if (request.action === "unmatched_payment") {
    return {
      ...base,
      requiresApproval: policy.unmatchedPaymentRequiresApproval,
      reason: "Payment could not be matched to a single order with certainty.",
    };
  }

  if (request.action === "gst_exception") {
    return {
      ...base,
      requiresApproval: true,
      reason: "GST exception needs a human check before invoicing.",
    };
  }

  // cancel
  const requires = Boolean(request.dispatched) || amountMinor > 0;
  return {
    ...base,
    requiresApproval: requires,
    reason: requires ? "Cancellation affects an active or paid order — owner confirmation required." : "Nothing to approve.",
  };
}

export type BriefOrder = {
  id: string;
  amountMinor: number;
  /** paid = payment collected, pending = payment awaited, cod = COD order not yet collected */
  status: "paid" | "pending" | "cod";
  paymentMethod: "cod" | "prepaid" | "upi";
  rtoRisk?: "low" | "medium" | "high";
  sku?: string;
};

export type PendingApprovalItem = {
  id: string;
  action: ApprovalAction;
  amountMinor: number;
  orderId?: string;
};

export type OwnerBriefInput = {
  dateLabel: string;
  orders: readonly BriefOrder[];
  pendingApprovals?: readonly PendingApprovalItem[];
  unresolvedQuestions?: readonly string[];
};

export type OwnerBrief = {
  dateLabel: string;
  ordersCount: number;
  paidOrdersCount: number;
  collectedMinor: number;
  pendingPaymentsMinor: number;
  codOrdersCount: number;
  rtoRiskCount: number;
  pendingApprovalsCount: number;
  pendingApprovalsMinor: number;
  topSku: string | null;
  unresolvedQuestionsCount: number;
  highlights: string[];
};

function formatInr(minor: number): string {
  const rupees = Math.round(minor) / 100;
  return `₹${rupees.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function buildOwnerBrief(input: OwnerBriefInput): OwnerBrief {
  const orders = input.orders ?? [];
  const pendingApprovals = input.pendingApprovals ?? [];
  const questions = input.unresolvedQuestions ?? [];

  let collectedMinor = 0;
  let pendingPaymentsMinor = 0;
  let paidOrdersCount = 0;
  let codOrdersCount = 0;
  let rtoRiskCount = 0;
  const skuCounts = new Map<string, number>();

  for (const order of orders) {
    const amount = Math.max(0, Math.round(order.amountMinor || 0));
    if (order.status === "paid") {
      collectedMinor += amount;
      paidOrdersCount += 1;
    } else {
      pendingPaymentsMinor += amount;
    }
    if (order.paymentMethod === "cod" || order.status === "cod") codOrdersCount += 1;
    if (order.rtoRisk === "high" || order.rtoRisk === "medium") rtoRiskCount += 1;
    if (order.sku) skuCounts.set(order.sku, (skuCounts.get(order.sku) ?? 0) + 1);
  }

  let topSku: string | null = null;
  let topCount = 0;
  for (const [sku, count] of skuCounts.entries()) {
    if (count > topCount || (count === topCount && topSku !== null && sku.localeCompare(topSku) < 0)) {
      topSku = sku;
      topCount = count;
    }
  }

  const pendingApprovalsMinor = pendingApprovals.reduce((sum, item) => sum + Math.max(0, Math.round(item.amountMinor || 0)), 0);

  const highlights: string[] = [];
  highlights.push(`${orders.length} orders today · ${formatInr(collectedMinor)} collected · ${formatInr(pendingPaymentsMinor)} pending`);
  if (codOrdersCount > 0) highlights.push(`${codOrdersCount} COD orders · ${rtoRiskCount} need RTO attention`);
  if (pendingApprovals.length > 0) highlights.push(`${pendingApprovals.length} approvals waiting (${formatInr(pendingApprovalsMinor)})`);
  if (questions.length > 0) highlights.push(`${questions.length} questions the agent could not answer`);
  if (topSku) highlights.push(`Top SKU: ${topSku}`);

  return {
    dateLabel: input.dateLabel,
    ordersCount: orders.length,
    paidOrdersCount,
    collectedMinor,
    pendingPaymentsMinor,
    codOrdersCount,
    rtoRiskCount,
    pendingApprovalsCount: pendingApprovals.length,
    pendingApprovalsMinor,
    topSku,
    unresolvedQuestionsCount: questions.length,
    highlights,
  };
}

export function renderOwnerBrief(brief: OwnerBrief, language: IndiaLanguage = "en"): string {
  const base = renderMessage(language, "owner_brief", {
    date: brief.dateLabel,
    orders: String(brief.ordersCount),
    collected: formatInr(brief.collectedMinor),
    pending: formatInr(brief.pendingPaymentsMinor),
    rtoRisk: String(brief.rtoRiskCount),
    approvals: String(brief.pendingApprovalsCount),
  });
  return [base, ...brief.highlights].join("\n• ");
}
