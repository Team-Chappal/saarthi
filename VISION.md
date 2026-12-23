# Vision

**Every Indian SMB should have an AI teammate that runs WhatsApp order-to-cash, not just a chatbot that answers messages.**

## The problem

Millions of Indian micro and small businesses sell through WhatsApp conversations. Their operations live in memory, screenshots and spreadsheets. Slow replies lose orders. UPI payments are matched by hand. GST invoices are typed into Excel. Cash-on-delivery orders return at several times the rate of prepaid orders.

The people running these businesses do not need another dashboard. They need the work behind the chat to get done: answer the customer, quote correctly, collect the money, produce the bill, ship the parcel and bring the owner in only when a decision needs them.

## What SAARTHI is

SAARTHI is a WhatsApp-native sales and order-to-cash agent for Indian SMBs. It runs on a self-hosted, multi-tenant CRM and agent platform, with an India layer that keeps every rupee and every tax number deterministic.

1. **Understand.** Read Hinglish, Hindi, English and voice notes. Extract items, quantities, pincode, payment preference and language.
2. **Decide.** Quote from catalog, stock and serviceable pincode. Validate GSTIN and HSN. Compute CGST, SGST or IGST in integer paise. Never let the model do arithmetic.
3. **Act.** Send UPI links, reconcile payments, build GST invoices, create picklist and tracking, confirm COD before dispatch and follow up NDRs.
4. **Keep humans in control.** Discounts above policy, refunds, unmatched payments, GST exceptions and cancellations go to the owner. Every decision is logged.
5. **Close the day.** At 8 PM the owner receives one WhatsApp brief: orders, cash collected, pending work, RTO risk, approvals and unanswered questions.

## Principles

- **Deterministic where it matters.** Money, tax, payment matching and delivery rules live in tested code, not in prompts.
- **Agentic where it helps.** The agent understands messy human language and orchestrates tools; it does not improvise policy.
- **India-first.** Hinglish, UPI, GST, COD, NDR and RTO are first-class product concepts, not add-ons.
- **Owner-owned data.** Self-hosted, tenant-isolated with row-level security, payments settled directly to the business's UPI ID.
- **Honest measurement.** Pilot outcomes are targets until a 30-day design-partner pilot measures them.

## The shape of success

For a shop like Godavari Masale & Pickles in Pune: replies in under 30 seconds around the clock, owner admin down from about 5 hours to about 45 minutes a day, around 90% of UPI payments auto-matched, every order auto-invoiced, and COD returns targeted under 15%. For SAARTHI: Rs 999 per business per month, and 1% of 1.71 crore GST-registered businesses is about Rs 205 crore ARR.

Read the full product and architecture in [README.md](README.md) and [docs/README.md](docs/README.md).
