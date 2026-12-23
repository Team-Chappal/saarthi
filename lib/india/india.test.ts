import { describe, expect, it } from "vitest";

import {
  INDIA_PLAYBOOKS,
  SAARTHI_AGENT_INSTRUCTIONS,
  assessRtoRisk,
  buildGstInvoice,
  buildOwnerBrief,
  buildUpiUri,
  computeGst,
  computeGstinChecksum,
  detectLanguage,
  evaluateApproval,
  financialYearLabel,
  formatInvoiceNumber,
  getIndiaPlaybook,
  handleVoiceNote,
  hintGstRateBps,
  isValidVpa,
  matchUpiPayment,
  nextCodAction,
  normalizeUpiProviderEvent,
  parseOrderIntent,
  renderGstInvoiceHtml,
  renderMessage,
  renderOwnerBrief,
  validateGstin,
  validateHsn,
  withGstinChecksum,
} from "./index";

const SELLER_GSTIN = "27AAPFU0939F1ZV";
const BUYER_GSTIN_GUJARAT = withGstinChecksum("24ABCDE1234F1Z");
const BUYER_GSTIN_MAHARASHTRA = withGstinChecksum("27ABCDE1234F1Z");

describe("SAARTHI GSTIN validation", () => {
  it("accepts a known valid GSTIN and extracts state/PAN", () => {
    const result = validateGstin(SELLER_GSTIN);
    expect(result.valid).toBe(true);
    expect(result.stateCode).toBe("27");
    expect(result.stateName).toBe("Maharashtra");
    expect(result.pan).toBe("AAPFU0939F");
    expect(result.entityCode).toBe("1");
    expect(result.checksumOk).toBe(true);
  });

  it("normalizes lowercase and spaces", () => {
    const result = validateGstin("  27aapfu0939f1zv ");
    expect(result.valid).toBe(true);
    expect(result.normalized).toBe(SELLER_GSTIN);
  });

  it("rejects wrong checksum, length, state code and embedded PAN", () => {
    const wrongCheck = `${SELLER_GSTIN.slice(0, 14)}${SELLER_GSTIN.endsWith("V") ? "W" : "V"}`;
    expect(validateGstin(wrongCheck).valid).toBe(false);
    expect(validateGstin(wrongCheck).checksumOk).toBe(false);
    expect(validateGstin("27AAPFU0939F1Z").errors.join(" ")).toMatch(/15 characters/);
    expect(validateGstin("00AAPFU0939F1ZV").errors.join(" ")).toMatch(/state code/i);
    expect(validateGstin("27AAPFU093F11ZV").valid).toBe(false);
  });

  it("builds valid checksums with helper", () => {
    const custom = withGstinChecksum("29ABCDE1234F1Z");
    expect(computeGstinChecksum("29ABCDE1234F1Z")).toBe(custom.slice(14));
    expect(validateGstin(custom).valid).toBe(true);
    expect(validateGstin(custom).stateName).toBe("Karnataka");
  });
});

describe("SAARTHI GST engine", () => {
  it("validates HSN/SAC codes and returns slab hints", () => {
    expect(validateHsn("2001")).toMatchObject({ valid: true, kind: "hsn", chapter: "20" });
    expect(validateHsn("200199").valid).toBe(true);
    expect(validateHsn("990001")).toMatchObject({ valid: true, kind: "sac" });
    expect(validateHsn("123").valid).toBe(false);
    expect(validateHsn("ABCD").valid).toBe(false);
    expect(hintGstRateBps("2001")).toBe(500);
    expect(hintGstRateBps("8471")).toBe(1800);
    expect(hintGstRateBps("0000")).toBe(1800);
  });

  it("computes exclusive and inclusive GST with intra/inter-state split", () => {
    expect(computeGst({ amountMinor: 100000, rateBps: 1800 })).toMatchObject({
      taxableMinor: 100000,
      taxMinor: 18000,
      cgstMinor: 9000,
      sgstMinor: 9000,
      igstMinor: 0,
      totalMinor: 118000,
      interState: false,
    });
    expect(computeGst({ amountMinor: 100000, rateBps: 1800, interState: true })).toMatchObject({
      cgstMinor: 0,
      sgstMinor: 0,
      igstMinor: 18000,
      totalMinor: 118000,
    });
    expect(computeGst({ amountMinor: 112000, rateBps: 1200, inclusive: true })).toMatchObject({
      taxableMinor: 100000,
      taxMinor: 12000,
      cgstMinor: 6000,
      sgstMinor: 6000,
      totalMinor: 112000,
    });
    const odd = computeGst({ amountMinor: 1010, rateBps: 500 });
    expect(odd.taxMinor).toBe(51);
    expect(odd.cgstMinor + odd.sgstMinor).toBe(51);
  });

  it("formats Indian financial-year invoice numbers", () => {
    expect(financialYearLabel("2026-12-23")).toBe("26-27");
    expect(financialYearLabel("2026-03-31")).toBe("25-26");
    expect(formatInvoiceNumber({ prefix: "srt", date: "2026-12-23", sequence: 7 })).toBe("SRT/26-27/0007");
  });

  it("builds a valid inter-state GST invoice", () => {
    const result = buildGstInvoice({
      invoiceNumber: "SRT/26-27/0012",
      invoiceDate: "2026-12-23",
      seller: { name: "Godavari Masale & Pickles", gstin: SELLER_GSTIN, stateCode: "27" },
      buyer: { name: "Kothrud Retail", gstin: BUYER_GSTIN_GUJARAT, stateCode: "24" },
      lines: [
        { description: "Kanda Lasun Masala", hsn: "2001", quantity: 2, unitPriceMinor: 40000, gstRateBps: 500 },
        { description: "Mango Pickle", hsn: "2001", quantity: 1, unitPriceMinor: 25000, gstRateBps: 500 },
      ],
      shippingMinor: 5000,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.invoice.supplyType).toBe("inter_state");
    expect(result.invoice.taxableTotalMinor).toBe(105000);
    expect(result.invoice.igstTotalMinor).toBe(5250);
    expect(result.invoice.cgstTotalMinor).toBe(0);
    expect(result.invoice.taxTotalMinor).toBe(5250);
    expect(result.invoice.grandTotalMinor).toBe(115250);
    expect(result.invoice.lines[0]).toMatchObject({ taxableMinor: 80000, igstMinor: 4000, lineTotalMinor: 84000 });

    const html = renderGstInvoiceHtml(result.invoice);
    expect(html).toContain("Tax Invoice");
    expect(html).toContain("SRT/26-27/0012");
    expect(html).toContain("27AAPFU0939F1ZV");
    expect(html).toContain("Kanda Lasun Masala");
    expect(html).toContain("₹1,152.50");
  });

  it("splits CGST/SGST for intra-state invoices and handles discount", () => {
    const result = buildGstInvoice({
      invoiceNumber: "SRT/26-27/0013",
      invoiceDate: "2026-12-23",
      seller: { name: "Godavari Masale & Pickles", gstin: SELLER_GSTIN },
      buyer: { name: "Pune Buyer", gstin: BUYER_GSTIN_MAHARASHTRA },
      lines: [{ description: "Mango Pickle", hsn: "2001", quantity: 1, unitPriceMinor: 25000, gstRateBps: 500, discountMinor: 1000 }],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.invoice.supplyType).toBe("intra_state");
    expect(result.invoice.lines[0]!.taxableMinor).toBe(24000);
    expect(result.invoice.cgstTotalMinor).toBe(600);
    expect(result.invoice.sgstTotalMinor).toBe(600);
    expect(result.invoice.grandTotalMinor).toBe(25200);
  });

  it("rejects invalid invoice inputs", () => {
    const result = buildGstInvoice({
      invoiceNumber: "",
      invoiceDate: "not-a-date",
      seller: { name: "", gstin: "INVALID" },
      lines: [{ description: "", hsn: "123", quantity: 0, unitPriceMinor: -1, gstRateBps: 500 }],
    });
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThan(3);
  });
});

describe("SAARTHI UPI helpers", () => {
  it("validates VPAs and builds UPI deep links", () => {
    expect(isValidVpa("saarthi@okaxis")).toBe(true);
    expect(isValidVpa("not-a-vpa")).toBe(false);

    const link = buildUpiUri({
      vpa: "Saarthi@OKAXIS",
      payeeName: "Godavari Masale",
      amountMinor: 124000,
      note: "Order 2 kg masala",
      reference: "ORD-1042",
    });
    expect(link.ok).toBe(true);
    if (!link.ok) return;
    expect(link.uri).toContain("upi://pay?");
    expect(link.uri).toContain("pa=saarthi%40okaxis");
    expect(link.uri).toContain("am=1240.00");
    expect(link.uri).toContain("cu=INR");
    expect(link.uri).toContain("tr=ORD-1042");
    expect(link.uri).toContain("pn=Godavari%20Masale");

    expect(buildUpiUri({ vpa: "bad", payeeName: "", amountMinor: 0 }).ok).toBe(false);
  });

  it("matches payments deterministically and flags ambiguity", () => {
    const candidates = [
      { orderId: "ORD-1042", amountMinor: 124000, reference: "ORD-1042" },
      { orderId: "ORD-1043", amountMinor: 85000, reference: "ORD-1043" },
      { orderId: "ORD-1044", amountMinor: 85000, reference: "ORD-1044" },
    ];
    expect(matchUpiPayment({ amountMinor: 124000, status: "success", reference: "ORD-1042" }, candidates)).toMatchObject({
      status: "matched",
      orderId: "ORD-1042",
      confidence: "exact_order_id",
    });
    expect(matchUpiPayment({ amountMinor: 124000, status: "success" }, candidates)).toMatchObject({
      status: "matched",
      orderId: "ORD-1042",
      confidence: "unique_amount",
    });
    expect(matchUpiPayment({ amountMinor: 85000, status: "success" }, candidates)).toMatchObject({
      status: "ambiguous",
      orderId: null,
    });
    expect(matchUpiPayment({ amountMinor: 99900, status: "success" }, candidates).status).toBe("unmatched");
    expect(matchUpiPayment({ amountMinor: 124000, status: "pending" }, candidates).status).toBe("pending");
    expect(matchUpiPayment({ amountMinor: 124000, status: "failed" }, candidates).status).toBe("failed");
  });

  it("normalizes provider payloads", () => {
    expect(
      normalizeUpiProviderEvent({ status: "captured", amount: 1240.5, utr: "UTR123", order_reference: "ORD-1042" }),
    ).toMatchObject({ status: "success", amountMinor: 124050, utr: "UTR123", reference: "ORD-1042" });
    expect(normalizeUpiProviderEvent({ status: "failed", amountMinor: 5000 })).toMatchObject({ status: "failed", amountMinor: 5000 });
    expect(normalizeUpiProviderEvent({ status: "created", amount: 100 }).status).toBe("pending");
  });
});

describe("SAARTHI Hinglish & voice pack", () => {
  const catalog = [
    { id: "masala", name: "kanda lasun masala" },
    { id: "pickle", name: "mango pickle", aliases: ["aam ka achar"] },
  ];

  it("detects Devanagari, Hinglish and English", () => {
    expect(detectLanguage("मुझे 2 किलो मसाला चाहिए").language).toBe("hi");
    expect(detectLanguage("Bhaiya 2 kg masala bhej do Kothrud").language).toBe("hi-Latn");
    expect(detectLanguage("Please share the GST invoice copy").language).toBe("en");
  });

  it("renders localized reply templates", () => {
    const hinglish = renderMessage("hi-Latn", "order_quote", { name: "Asha", items: "2 kg masala", amount: "₹800", delivery: "Kal deliver hoga." });
    expect(hinglish).toContain("Namaste Asha");
    expect(hinglish).toContain("₹800");
    expect(hinglish).not.toContain("{{");
    const english = renderMessage("en", "payment_request", { amount: "₹1240", upiLink: "upi://pay?x", reference: "ORD-1" });
    expect(english).toContain("upi://pay?x");
  });

  it("parses Hinglish order messages into structured intent", () => {
    const intent = parseOrderIntent("2 kg kanda lasun masala aur 1 mango pickle bhej do, Kothrud 411038, COD", catalog);
    expect(intent.language).toBe("hi-Latn");
    expect(intent.paymentPreference).toBe("cod");
    expect(intent.pincode).toBe("411038");
    expect(intent.items).toEqual([
      { itemId: "masala", name: "kanda lasun masala", quantity: 2, unit: "kg" },
      { itemId: "pickle", name: "mango pickle", quantity: 1, unit: null },
    ]);
    expect(intent.confidence).toBeGreaterThan(0.7);
  });

  it("parses a voice-note transcript through an injected transcriber", async () => {
    const { transcript, intent } = await handleVoiceNote({
      audioUrl: "https://example.test/voice.ogg",
      catalog,
      transcribe: async () => "1 kg aam ka achar bhejo, pincode 411038, prepaid UPI",
    });
    expect(transcript).toContain("aam ka achar");
    expect(intent.paymentPreference).toBe("prepaid");
    expect(intent.items[0]).toMatchObject({ itemId: "pickle", quantity: 1, unit: "kg" });
    await expect(handleVoiceNote({ catalog, transcribe: async () => "   " })).rejects.toThrow(/empty text/);
  });
});

describe("SAARTHI COD & RTO rules", () => {
  it("scores RTO risk for COD vs prepaid", () => {
    expect(assessRtoRisk({ paymentMethod: "prepaid", orderValueMinor: 100000, confirmation: "not_required" }).level).toBe("low");
    expect(assessRtoRisk({ paymentMethod: "cod", orderValueMinor: 100000, confirmation: "pending" })).toMatchObject({
      level: "medium",
      recommendedAction: "send_confirmation",
    });
    const high = assessRtoRisk({
      paymentMethod: "cod",
      orderValueMinor: 600000,
      confirmation: "no_response",
      ndrAttempts: 2,
      pincodeTier: 3,
      customerHistory: { delivered: 1, returned: 2 },
    });
    expect(high.level).toBe("high");
    expect(high.recommendedAction).toBe("escalate_owner");
    expect(high.reasons.length).toBeGreaterThan(2);
  });

  it("runs the COD state machine before and after dispatch", () => {
    const base = {
      paymentMethod: "cod" as const,
      confirmation: "pending" as const,
      confirmationAttempts: 0,
      dispatched: false,
      ndrReported: false,
      ndrAttempts: 0,
      delivered: false,
      daysSinceDelivery: null,
    };
    expect(nextCodAction(base)).toBe("send_confirmation");
    expect(nextCodAction({ ...base, confirmationAttempts: 2 })).toBe("hold_dispatch");
    expect(nextCodAction({ ...base, confirmation: "confirmed" })).toBe("dispatch");
    expect(nextCodAction({ ...base, paymentMethod: "prepaid", confirmation: "not_required" })).toBe("dispatch");
    expect(nextCodAction({ ...base, dispatched: true, ndrReported: true, ndrAttempts: 1 })).toBe("handle_ndr_reschedule");
    expect(nextCodAction({ ...base, dispatched: true, ndrReported: true, ndrAttempts: 2 })).toBe("escalate_owner");
    expect(nextCodAction({ ...base, dispatched: true, delivered: true, daysSinceDelivery: 8 })).toBe("send_reorder_nudge");
    expect(nextCodAction({ ...base, dispatched: true, delivered: true, daysSinceDelivery: 2 })).toBe("no_action");
  });
});

describe("SAARTHI approvals & owner brief", () => {
  it("enforces discount, refund and unmatched payment thresholds", () => {
    expect(evaluateApproval({ action: "discount", amountMinor: 10000, orderTotalMinor: 100000 }).requiresApproval).toBe(false);
    const over = evaluateApproval({ action: "discount", amountMinor: 15000, orderTotalMinor: 100000 });
    expect(over.requiresApproval).toBe(true);
    expect(over.discountPct).toBe(15);
    expect(evaluateApproval({ action: "refund", amountMinor: 100, orderTotalMinor: 100000 }).requiresApproval).toBe(true);
    expect(evaluateApproval({ action: "unmatched_payment", amountMinor: 5000, orderTotalMinor: 5000 }).requiresApproval).toBe(true);
    expect(evaluateApproval({ action: "gst_exception", amountMinor: 0, orderTotalMinor: 0 }).requiresApproval).toBe(true);
  });

  it("builds and renders the 8 PM owner brief", () => {
    const brief = buildOwnerBrief({
      dateLabel: "2026-12-23",
      orders: [
        { id: "O1", amountMinor: 124000, status: "paid", paymentMethod: "upi", sku: "masala" },
        { id: "O2", amountMinor: 85000, status: "cod", paymentMethod: "cod", rtoRisk: "medium", sku: "pickle" },
        { id: "O3", amountMinor: 40000, status: "paid", paymentMethod: "upi", sku: "masala" },
        { id: "O4", amountMinor: 60000, status: "pending", paymentMethod: "cod", rtoRisk: "high", sku: "masala" },
      ],
      pendingApprovals: [{ id: "A1", action: "refund", amountMinor: 12000, orderId: "O4" }],
      unresolvedQuestions: ["Do you deliver to Satara?"],
    });
    expect(brief).toMatchObject({
      ordersCount: 4,
      paidOrdersCount: 2,
      collectedMinor: 164000,
      pendingPaymentsMinor: 145000,
      codOrdersCount: 2,
      rtoRiskCount: 2,
      pendingApprovalsCount: 1,
      topSku: "masala",
      unresolvedQuestionsCount: 1,
    });
    const text = renderOwnerBrief(brief, "en");
    expect(text).toContain("2026-12-23");
    expect(text).toContain("4 orders");
    expect(text).toContain("Top SKU: masala");
  });
});

describe("SAARTHI India playbooks", () => {
  it("exposes unique, complete playbooks for the target segments", () => {
    expect(INDIA_PLAYBOOKS).toHaveLength(6);
    expect(new Set(INDIA_PLAYBOOKS.map((playbook) => playbook.id)).size).toBe(6);
    for (const playbook of INDIA_PLAYBOOKS) {
      expect(playbook.stages.length).toBeGreaterThan(3);
      expect(playbook.automations.length).toBeGreaterThan(0);
      expect(playbook.knowledge.length).toBeGreaterThan(0);
    }
    expect(getIndiaPlaybook("d2c_social")?.name).toContain("D2C");
    expect(getIndiaPlaybook("missing")).toBeUndefined();
    expect(SAARTHI_AGENT_INSTRUCTIONS).toContain("SAARTHI");
  });
});
