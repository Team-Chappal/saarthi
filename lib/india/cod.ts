/**
 * SAARTHI — COD confirmation & RTO reduction rules (India layer).
 *
 * Deterministic risk scoring and a small state machine that decides the next
 * action for a COD shipment. Actual message sending is done by the channel
 * layer; this module only decides "what should happen next".
 */

export type PaymentMethod = "cod" | "prepaid";
export type CodConfirmationStatus = "not_required" | "pending" | "confirmed" | "no_response";

export type RtoRiskInput = {
  paymentMethod: PaymentMethod;
  orderValueMinor: number;
  confirmation: CodConfirmationStatus;
  ndrAttempts?: number;
  pincodeTier?: 1 | 2 | 3;
  customerHistory?: { delivered: number; returned: number };
};

export type RtoRiskLevel = "low" | "medium" | "high";

export type RtoRiskAssessment = {
  score: number;
  level: RtoRiskLevel;
  reasons: string[];
  recommendedAction: "dispatch" | "send_confirmation" | "send_reminder" | "escalate_owner";
};

export function assessRtoRisk(input: RtoRiskInput): RtoRiskAssessment {
  const reasons: string[] = [];
  let score = 0;

  if (input.paymentMethod === "cod") {
    score += 35;
    reasons.push("Cash-on-delivery order");
  } else {
    score -= 10;
    reasons.push("Prepaid order");
  }

  if (input.confirmation === "pending") {
    score += 15;
    reasons.push("COD confirmation pending");
  } else if (input.confirmation === "no_response") {
    score += 25;
    reasons.push("Customer has not confirmed COD yet");
  } else if (input.confirmation === "confirmed") {
    score -= 10;
    reasons.push("Customer confirmed COD");
  }

  const ndrAttempts = Math.max(0, Math.trunc(input.ndrAttempts ?? 0));
  if (ndrAttempts > 0) {
    score += Math.min(40, ndrAttempts * 15);
    reasons.push(`${ndrAttempts} failed delivery attempt(s)`);
  }

  const orderValue = Number(input.orderValueMinor ?? 0);
  if (orderValue >= 500_000) {
    score += 10;
    reasons.push("High order value (>= ₹5,000)");
  }
  if (input.pincodeTier === 3) {
    score += 5;
    reasons.push("Tier-3 pincode");
  } else if (input.pincodeTier === 1) {
    score -= 5;
    reasons.push("Tier-1 pincode");
  }

  const history = input.customerHistory;
  if (history && history.delivered + history.returned > 0) {
    const returnRatio = history.returned / (history.delivered + history.returned);
    if (returnRatio >= 0.3) {
      score += 15;
      reasons.push("Customer has a high return ratio");
    } else if (returnRatio <= 0.05 && history.delivered >= 2) {
      score -= 10;
      reasons.push("Reliable repeat customer");
    }
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const level: RtoRiskLevel = score >= 60 ? "high" : score >= 30 ? "medium" : "low";

  let recommendedAction: RtoRiskAssessment["recommendedAction"] = "dispatch";
  if (ndrAttempts >= 2) recommendedAction = "escalate_owner";
  else if (input.paymentMethod === "cod" && input.confirmation === "pending") recommendedAction = "send_confirmation";
  else if (input.paymentMethod === "cod" && input.confirmation === "no_response") recommendedAction = "send_reminder";
  else if (level === "high") recommendedAction = "escalate_owner";
  else if (input.paymentMethod === "cod" && input.confirmation !== "confirmed") recommendedAction = "send_confirmation";

  return { score, level, reasons, recommendedAction };
}

export type CodShipmentState = {
  paymentMethod: PaymentMethod;
  confirmation: CodConfirmationStatus;
  confirmationAttempts: number;
  dispatched: boolean;
  ndrReported: boolean;
  ndrAttempts: number;
  delivered: boolean;
  daysSinceDelivery: number | null;
};

export type CodNextAction =
  | "no_action"
  | "send_confirmation"
  | "send_reminder"
  | "hold_dispatch"
  | "dispatch"
  | "handle_ndr_reschedule"
  | "escalate_owner"
  | "send_reorder_nudge";

export const MAX_COD_CONFIRMATION_ATTEMPTS = 2;

export function nextCodAction(state: CodShipmentState): CodNextAction {
  if (state.delivered) {
    if (state.daysSinceDelivery !== null && state.daysSinceDelivery >= 7) return "send_reorder_nudge";
    return "no_action";
  }

  if (state.dispatched) {
    if (state.ndrReported) {
      if (state.ndrAttempts >= 2) return "escalate_owner";
      return "handle_ndr_reschedule";
    }
    return "no_action";
  }

  if (state.paymentMethod === "prepaid") return "dispatch";

  // COD before dispatch
  if (state.confirmation === "confirmed") return "dispatch";
  if (state.confirmation === "pending") {
    return state.confirmationAttempts >= MAX_COD_CONFIRMATION_ATTEMPTS ? "hold_dispatch" : "send_confirmation";
  }
  if (state.confirmation === "no_response") {
    return state.confirmationAttempts >= MAX_COD_CONFIRMATION_ATTEMPTS ? "escalate_owner" : "send_reminder";
  }
  return "send_confirmation";
}
