/**
 * SAARTHI — golden path demo (India layer).
 *
 * Run with: pnpm tsx scripts/saarthi-golden-path.ts
 *
 * Walks one real Hinglish WhatsApp order for "Godavari Masale & Pickles, Pune"
 * through the deterministic India layer:
 *   voice/message → order intent → quote → UPI link → payment match →
 *   GST invoice → COD risk/next action → approval check → owner brief.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import {
  assessRtoRisk,
  buildGstInvoice,
  buildOwnerBrief,
  buildUpiUri,
  computeGst,
  evaluateApproval,
  formatInvoiceNumber,
  matchUpiPayment,
  nextCodAction,
  parseOrderIntent,
  renderGstInvoiceHtml,
  renderMessage,
  renderOwnerBrief,
  validateGstin,
} from "../lib/india";

const SELLER_GSTIN = "27AAPFU0939F1ZV";

const catalog = [
  { id: "masala", name: "kanda lasun masala", priceMinor: 40000 },
  { id: "pickle", name: "mango pickle", aliases: ["aam ka achar"], priceMinor: 25000 },
];

function main() {
  console.log("== SAARTHI golden path — Godavari Masale & Pickles, Pune ==\n");

  // 1) WhatsApp order in Hinglish
  const message = "2 kg kanda lasun masala aur 1 mango pickle bhej do, Kothrud 411038, COD";
  const intent = parseOrderIntent(message, catalog);
  console.log("1. Inbound Hinglish message:", message);
  console.log("   Parsed:", JSON.stringify(intent));

  // 2) Quote with deterministic GST
  const seller = validateGstin(SELLER_GSTIN);
  if (!seller.valid) throw new Error("Seller GSTIN is invalid");
  const lines = intent.items.map((item) => {
    const product = catalog.find((entry) => entry.id === item.itemId)!;
    return {
      description: product.name,
      hsn: "2001",
      quantity: item.quantity,
      unitPriceMinor: product.priceMinor,
      gstRateBps: 500,
    };
  });
  const taxable = lines.reduce((sum, line) => sum + line.quantity * line.unitPriceMinor, 0);
  const quoteGst = computeGst({ amountMinor: taxable, rateBps: 500 });
  const shippingMinor = 5000;
  const orderTotalMinor = quoteGst.totalMinor + shippingMinor;
  console.log(
    `2. Quote: taxable ₹${(quoteGst.taxableMinor / 100).toFixed(2)} + GST ₹${(quoteGst.taxMinor / 100).toFixed(2)} + shipping ₹${(shippingMinor / 100).toFixed(2)} = ₹${(orderTotalMinor / 100).toFixed(2)}`,
  );

  // 3) UPI collect
  const upi = buildUpiUri({
    vpa: "godavari@okaxis",
    payeeName: "Godavari Masale & Pickles",
    amountMinor: orderTotalMinor,
    note: "Order masala + pickle",
    reference: "ORD-1042",
  });
  if (!upi.ok) throw new Error(upi.errors.join("; "));
  console.log("3. UPI link:", upi.uri);

  // 4) Payment webhook → match
  const match = matchUpiPayment(
    { amountMinor: orderTotalMinor, status: "success", reference: "ORD-1042", utr: "UTR202612230001" },
    [{ orderId: "ORD-1042", amountMinor: orderTotalMinor, reference: "ORD-1042" }],
  );
  if (match.status !== "matched") throw new Error(`Payment not matched: ${match.status}`);
  console.log(`4. Payment matched → ${match.orderId} (${match.confidence}): ${match.reason}`);

  // 5) GST invoice + printable HTML
  const invoiceNumber = formatInvoiceNumber({ prefix: "SRT", date: "2026-12-23", sequence: 12 });
  const invoiceResult = buildGstInvoice({
    invoiceNumber,
    invoiceDate: "2026-12-23",
    seller: { name: "Godavari Masale & Pickles", gstin: SELLER_GSTIN, stateCode: "27" },
    buyer: { name: "Asha Kulkarni", stateCode: "27", phone: "+91-98XXXXXX10" },
    lines,
    shippingMinor,
  });
  if (!invoiceResult.ok) throw new Error(invoiceResult.errors.join("; "));
  const invoiceHtml = renderGstInvoiceHtml(invoiceResult.invoice);
  const artifactsDir = path.resolve(process.cwd(), "..", "SAARTHI-decks", "demo-artifacts");
  mkdirSync(artifactsDir, { recursive: true });
  const invoicePath = path.join(artifactsDir, "godavari-gst-invoice.html");
  writeFileSync(invoicePath, invoiceHtml, "utf8");
  console.log(
    `5. GST invoice ${invoiceNumber}: taxable ₹${(invoiceResult.invoice.taxableTotalMinor / 100).toFixed(2)}, CGST ₹${(invoiceResult.invoice.cgstTotalMinor / 100).toFixed(2)}, SGST ₹${(invoiceResult.invoice.sgstTotalMinor / 100).toFixed(2)}, total ₹${(invoiceResult.invoice.grandTotalMinor / 100).toFixed(2)} → ${invoicePath}`,
  );

  // 6) COD confirmation + next action
  const risk = assessRtoRisk({
    paymentMethod: "cod",
    orderValueMinor: orderTotalMinor,
    confirmation: "pending",
    pincodeTier: 2,
  });
  const action = nextCodAction({
    paymentMethod: "cod",
    confirmation: "pending",
    confirmationAttempts: 0,
    dispatched: false,
    ndrReported: false,
    ndrAttempts: 0,
    delivered: false,
    daysSinceDelivery: null,
  });
  console.log(`6. COD risk: score ${risk.score} (${risk.level}) → next action: ${action}`);
  console.log(
    "   Customer message: " +
      renderMessage("hi-Latn", "cod_confirm", {
        name: "Asha",
        orderId: "ORD-1042",
        amount: `₹${(orderTotalMinor / 100).toFixed(2)}`,
      }),
  );

  // 7) Exception → owner approval
  const approval = evaluateApproval({ action: "discount", amountMinor: 14000, orderTotalMinor: orderTotalMinor });
  console.log(`7. Exception check (12% discount): requiresApprove=${approval.requiresApproval} → ${approval.reason}`);

  // 8) 8 PM owner brief
  const brief = buildOwnerBrief({
    dateLabel: "2026-12-23",
    orders: [
      { id: "ORD-1042", amountMinor: orderTotalMinor, status: "cod", paymentMethod: "cod", rtoRisk: "medium", sku: "masala" },
      { id: "ORD-1043", amountMinor: 85000, status: "paid", paymentMethod: "upi", sku: "pickle" },
    ],
    pendingApprovals: [{ id: "APR-7", action: "discount", amountMinor: 14000, orderId: "ORD-1044" }],
    unresolvedQuestions: ["Do you deliver to Satara?"],
  });
  console.log("8. Owner brief:\n" + renderOwnerBrief(brief, "en"));
}

main();
