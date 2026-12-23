/**
 * SAARTHI — India layer tools (MCP).
 *
 * Pure, deterministic tools exposed to agents: GSTIN/HSN checks, GST math,
 * UPI links and payment matching, COD/RTO decisions, approval rules and the
 * owner daily brief. None of these tools touch the database; they compute and
 * return structured results so agents never do money or tax arithmetic.
 */
import { z } from "zod";

import type { McpToolDefinition } from "../types";
import {
  assessRtoRisk,
  buildGstInvoice,
  buildOwnerBrief,
  buildUpiUri,
  computeGst,
  evaluateApproval,
  matchUpiPayment,
  nextCodAction,
  parseOrderIntent,
  renderOwnerBrief,
  validateGstin,
  validateHsn,
  type ApprovalAction,
  type ApprovalRequest,
  type CatalogItemForIntent,
  type CodShipmentState,
  type GstInvoiceInput,
  type IndiaLanguage,
  type UpiPaymentStatus,
} from "@/lib/india";

const gstinInput = { gstin: z.string().describe("15-character Indian GSTIN.") };

export const indiaValidateGstin: McpToolDefinition<typeof gstinInput> = {
  name: "india_validate_gstin",
  description:
    "Validate an Indian GSTIN offline: checks length, state code, embedded PAN, entity code and mod-36 checksum. Returns state name and whether it is valid. Always use this before trusting a GSTIN for an invoice or vendor record.",
  inputSchema: gstinInput,
  category: "read",
  requiresRole: "agent",
  requiresScope: "mcp:read",
  handler: async (input) => validateGstin(input.gstin),
};

const hsnInput = { hsn: z.string().describe("HSN or SAC code (2, 4, 6 or 8 digits).") };

export const indiaValidateHsn: McpToolDefinition<typeof hsnInput> = {
  name: "india_validate_hsn",
  description: "Validate an Indian HSN/SAC code offline and return its chapter, kind (hsn or sac) and an indicative GST rate hint.",
  inputSchema: hsnInput,
  category: "read",
  requiresRole: "agent",
  requiresScope: "mcp:read",
  handler: async (input) => {
    const validation = validateHsn(input.hsn);
    const { hintGstRateBps } = await import("@/lib/india");
    return { ...validation, indicativeGstRateBps: validation.valid ? hintGstRateBps(validation.normalized) : null };
  },
};

const gstInput = {
  amountMinor: z.number().int().min(0).describe("Amount in paise (integer minor units)."),
  rateBps: z.number().int().min(0).describe("GST rate in basis points (500 = 5%, 1800 = 18%)."),
  inclusive: z.boolean().optional().describe("True when amountMinor already includes GST."),
  interState: z.boolean().optional().describe("True for inter-state supply (IGST)."),
};

export const indiaCalculateGst: McpToolDefinition<typeof gstInput> = {
  name: "india_calculate_gst",
  description:
    "Compute GST deterministically on an amount in paise: returns taxable value, CGST/SGST (intra-state) or IGST (inter-state), and total. Use this instead of calculating tax in your head.",
  inputSchema: gstInput,
  category: "read",
  requiresRole: "agent",
  requiresScope: "mcp:read",
  handler: async (input) => computeGst(input),
};

const upiLinkInput = {
  vpa: z.string().describe("Payee UPI VPA, e.g. business@okaxis."),
  payeeName: z.string().describe("Payee display name."),
  amountMinor: z.number().int().positive().describe("Amount in paise."),
  note: z.string().optional().describe("Short note shown in the UPI app (max 50 chars)."),
  reference: z.string().optional().describe("Order reference (sent as tr)."),
  merchantCode: z.string().optional().describe("Optional merchant category code (mc)."),
};

export const indiaBuildUpiLink: McpToolDefinition<typeof upiLinkInput> = {
  name: "india_build_upi_link",
  description: "Build a standard UPI payment deep link (upi://pay) for a customer with validated payee VPA, amount and order reference.",
  inputSchema: upiLinkInput,
  category: "read",
  requiresRole: "agent",
  requiresScope: "mcp:read",
  handler: async (input) => buildUpiUri(input),
};

const upiMatchInput = {
  payment: z.object({
    amountMinor: z.number().int().min(0),
    status: z.enum(["success", "pending", "failed"]),
    utr: z.string().optional(),
    reference: z.string().optional(),
    payerVpa: z.string().optional(),
    receivedAt: z.string().optional(),
  }),
  candidates: z.array(
    z.object({
      orderId: z.string(),
      amountMinor: z.number().int().min(0),
      reference: z.string().optional(),
      customerPhone: z.string().optional(),
    }),
  ),
};

export const indiaMatchUpiPayment: McpToolDefinition<typeof upiMatchInput> = {
  name: "india_match_upi_payment",
  description:
    "Match an incoming UPI payment to open orders deterministically. Returns matched (with confidence), ambiguous (multiple candidates — ask owner), unmatched, pending or failed. Never guess between ambiguous orders.",
  inputSchema: upiMatchInput,
  category: "read",
  requiresRole: "agent",
  requiresScope: "mcp:read",
  handler: async (input) =>
    matchUpiPayment(
      { ...input.payment, status: input.payment.status as UpiPaymentStatus },
      input.candidates,
    ),
};

const codRiskInput = {
  paymentMethod: z.enum(["cod", "prepaid"]),
  orderValueMinor: z.number().int().min(0),
  confirmation: z.enum(["not_required", "pending", "confirmed", "no_response"]),
  ndrAttempts: z.number().int().min(0).optional(),
  pincodeTier: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  customerHistory: z.object({ delivered: z.number().int().min(0), returned: z.number().int().min(0) }).optional(),
};

export const indiaAssessCodRisk: McpToolDefinition<typeof codRiskInput> = {
  name: "india_assess_cod_risk",
  description:
    "Score the RTO (return-to-origin) risk of a COD order and recommend the next action (dispatch, confirm, remind or escalate to owner).",
  inputSchema: codRiskInput,
  category: "read",
  requiresRole: "agent",
  requiresScope: "mcp:read",
  handler: async (input) => assessRtoRisk(input),
};

const codActionInput = {
  paymentMethod: z.enum(["cod", "prepaid"]),
  confirmation: z.enum(["not_required", "pending", "confirmed", "no_response"]),
  confirmationAttempts: z.number().int().min(0),
  dispatched: z.boolean(),
  ndrReported: z.boolean(),
  ndrAttempts: z.number().int().min(0),
  delivered: z.boolean(),
  daysSinceDelivery: z.number().int().min(0).nullable(),
};

export const indiaNextCodAction: McpToolDefinition<typeof codActionInput> = {
  name: "india_next_cod_action",
  description:
    "Given a COD shipment state, return the single next action: send_confirmation, send_reminder, hold_dispatch, dispatch, handle_ndr_reschedule, escalate_owner, send_reorder_nudge or no_action.",
  inputSchema: codActionInput,
  category: "read",
  requiresRole: "agent",
  requiresScope: "mcp:read",
  handler: async (input) => ({ action: nextCodAction(input as CodShipmentState) }),
};

const approvalInput = {
  action: z.enum(["discount", "refund", "unmatched_payment", "gst_exception", "cancel"]),
  amountMinor: z.number().int().min(0),
  orderTotalMinor: z.number().int().min(0),
  dispatched: z.boolean().optional(),
  reason: z.string().optional(),
};

export const indiaEvaluateApproval: McpToolDefinition<typeof approvalInput> = {
  name: "india_evaluate_approval",
  description:
    "Check whether an action (discount, refund, unmatched payment, GST exception, cancellation) needs owner approval under policy. Use before confirming discounts/refunds; if approval is required, ask the owner.",
  inputSchema: approvalInput,
  category: "read",
  requiresRole: "agent",
  requiresScope: "mcp:read",
  handler: async (input) =>
    evaluateApproval({
      ...input,
      action: input.action as ApprovalAction,
    } as ApprovalRequest),
};

const ownerBriefInput = {
  dateLabel: z.string(),
  orders: z.array(
    z.object({
      id: z.string(),
      amountMinor: z.number().int().min(0),
      status: z.enum(["paid", "pending", "cod"]),
      paymentMethod: z.enum(["cod", "prepaid", "upi"]),
      rtoRisk: z.enum(["low", "medium", "high"]).optional(),
      sku: z.string().optional(),
    }),
  ),
  pendingApprovals: z
    .array(
      z.object({
        id: z.string(),
        action: z.enum(["discount", "refund", "unmatched_payment", "gst_exception", "cancel"]),
        amountMinor: z.number().int().min(0),
        orderId: z.string().optional(),
      }),
    )
    .optional(),
  unresolvedQuestions: z.array(z.string()).optional(),
  language: z.enum(["en", "hi", "hi-Latn"]).optional(),
};

export const indiaBuildOwnerBrief: McpToolDefinition<typeof ownerBriefInput> = {
  name: "india_build_owner_brief",
  description:
    "Build the owner's daily WhatsApp brief from today's orders, pending approvals and unresolved questions. Returns structured totals plus a ready-to-send message.",
  inputSchema: ownerBriefInput,
  category: "read",
  requiresRole: "agent",
  requiresScope: "mcp:read",
  handler: async (input) => {
    const brief = buildOwnerBrief(input);
    const language = (input.language ?? "en") as IndiaLanguage;
    return { brief, message: renderOwnerBrief(brief, language) };
  },
};

const parseOrderInput = {
  text: z.string().describe("Customer message or voice-note transcript."),
  catalog: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      aliases: z.array(z.string()).optional(),
      priceMinor: z.number().int().min(0).optional(),
    }),
  ),
};

export const indiaParseOrderMessage: McpToolDefinition<typeof parseOrderInput> = {
  name: "india_parse_order_message",
  description:
    "Parse a Hinglish/Hindi/English WhatsApp message or voice-note transcript into structured order intent (items, quantities, pincode, COD/prepaid preference and detected language) against the business catalog.",
  inputSchema: parseOrderInput,
  category: "read",
  requiresRole: "agent",
  requiresScope: "mcp:read",
  handler: async (input) => parseOrderIntent(input.text, input.catalog as CatalogItemForIntent[]),
};

const gstInvoiceInput = {
  invoiceNumber: z.string(),
  invoiceDate: z.string(),
  seller: z.object({
    name: z.string(),
    gstin: z.string(),
    stateCode: z.string().optional(),
    address: z.string().optional(),
  }),
  buyer: z
    .object({
      name: z.string(),
      gstin: z.string().optional(),
      stateCode: z.string().optional(),
      address: z.string().optional(),
      phone: z.string().optional(),
    })
    .optional(),
  placeOfSupplyStateCode: z.string().optional(),
  lines: z.array(
    z.object({
      description: z.string(),
      hsn: z.string(),
      quantity: z.number(),
      unitPriceMinor: z.number().int().min(0),
      gstRateBps: z.number().int().min(0),
      discountMinor: z.number().int().min(0).optional(),
    }),
  ),
  shippingMinor: z.number().int().min(0).optional(),
  taxInclusive: z.boolean().optional(),
};

export const indiaBuildGstInvoice: McpToolDefinition<typeof gstInvoiceInput> = {
  name: "india_build_gst_invoice",
  description:
    "Validate GSTIN/HSN and build a complete GST invoice (line-level CGST/SGST/IGST, totals). Returns ok:true with the invoice object or ok:false with validation errors; never invent tax numbers.",
  inputSchema: gstInvoiceInput,
  category: "read",
  requiresRole: "agent",
  requiresScope: "mcp:read",
  handler: async (input) => buildGstInvoice(input as GstInvoiceInput),
};

export const indiaTools: ReadonlyArray<McpToolDefinition> = [
  indiaValidateGstin,
  indiaValidateHsn,
  indiaCalculateGst,
  indiaBuildUpiLink,
  indiaMatchUpiPayment,
  indiaAssessCodRisk,
  indiaNextCodAction,
  indiaEvaluateApproval,
  indiaBuildOwnerBrief,
  indiaParseOrderMessage,
  indiaBuildGstInvoice,
] as unknown as ReadonlyArray<McpToolDefinition>;
