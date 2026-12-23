import { describe, expect, it } from "vitest";

import {
  indiaBuildGstInvoice,
  indiaBuildOwnerBrief,
  indiaBuildUpiLink,
  indiaCalculateGst,
  indiaMatchUpiPayment,
  indiaParseOrderMessage,
  indiaTools,
  indiaValidateGstin,
} from "./india";

describe("SAARTHI India MCP tools", () => {
  it("registers the eleven India tools", () => {
    expect(indiaTools.map((tool) => tool.name)).toEqual([
      "india_validate_gstin",
      "india_validate_hsn",
      "india_calculate_gst",
      "india_build_upi_link",
      "india_match_upi_payment",
      "india_assess_cod_risk",
      "india_next_cod_action",
      "india_evaluate_approval",
      "india_build_owner_brief",
      "india_parse_order_message",
      "india_build_gst_invoice",
    ]);
  });

  it("validates GSTIN, builds a UPI link and calculates GST through handlers", async () => {
    const gstin = await indiaValidateGstin.handler({ gstin: "27AAPFU0939F1ZV" }, {} as never);
    expect(gstin).toMatchObject({ valid: true, stateName: "Maharashtra" });

    const link = await indiaBuildUpiLink.handler(
      { vpa: "saarthi@okaxis", payeeName: "Godavari Masale", amountMinor: 124000, reference: "ORD-1" },
      {} as never,
    );
    expect(link).toMatchObject({ ok: true });
    if (link.ok) expect(link.uri).toContain("am=1240.00");

    const gst = await indiaCalculateGst.handler({ amountMinor: 100000, rateBps: 1800 }, {} as never);
    expect(gst).toMatchObject({ taxMinor: 18000, totalMinor: 118000 });
  });

  it("matches UPI payments and builds the owner brief through handlers", async () => {
    const match = await indiaMatchUpiPayment.handler(
      {
        payment: { amountMinor: 124000, status: "success", reference: "ORD-1" },
        candidates: [{ orderId: "ORD-1", amountMinor: 124000, reference: "ORD-1" }],
      },
      {} as never,
    );
    expect(match).toMatchObject({ status: "matched", orderId: "ORD-1" });

    const brief = await indiaBuildOwnerBrief.handler(
      {
        dateLabel: "2026-12-23",
        orders: [{ id: "ORD-1", amountMinor: 124000, status: "paid", paymentMethod: "upi" }],
        language: "en",
      },
      {} as never,
    );
    expect(brief.brief).toMatchObject({ ordersCount: 1, collectedMinor: 124000 });
    expect(brief.message).toContain("2026-12-23");
  });

  it("parses a Hinglish order message and builds a GST invoice through handlers", async () => {
    const intent = await indiaParseOrderMessage.handler(
      {
        text: "2 kg kanda lasun masala bhej do, Kothrud 411038, COD",
        catalog: [{ id: "masala", name: "kanda lasun masala" }],
      },
      {} as never,
    );
    expect(intent).toMatchObject({ paymentPreference: "cod", pincode: "411038", language: "hi-Latn" });
    expect(intent.items[0]).toMatchObject({ itemId: "masala", quantity: 2, unit: "kg" });

    const invoice = await indiaBuildGstInvoice.handler(
      {
        invoiceNumber: "SRT/26-27/0001",
        invoiceDate: "2026-12-23",
        seller: { name: "Godavari Masale", gstin: "27AAPFU0939F1ZV", stateCode: "27" },
        lines: [{ description: "Kanda Lasun Masala", hsn: "2001", quantity: 2, unitPriceMinor: 40000, gstRateBps: 500 }],
      },
      {} as never,
    );
    expect(invoice.ok).toBe(true);
    if (invoice.ok) expect(invoice.invoice.grandTotalMinor).toBe(84000);
  });
});
