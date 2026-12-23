# India layer

The India layer is SAARTHI's order-to-cash product layer for Indian SMBs. It turns Indian business rules into deterministic, unit-tested TypeScript modules, exposes them to agents as MCP tools, and defines a tenant-scoped persistence schema for orders, payments, invoices, shipments and approvals.

This document is the reference for what the layer does today, how each rule behaves, and what remains to be wired.

## Status at a glance

| Area | State | Evidence |
|---|---|---|
| Domain library (`lib/india/`) | Implemented, 22 unit tests | `lib/india/india.test.ts` |
| Eleven India MCP tools | Implemented and registered, 4 tests | `lib/mcp/tools/india.ts`, `lib/mcp/tools/india.test.ts` |
| Persistence schema (9 tables, RLS, role policies) | Migration and baseline mirror, 8 static tests | `supabase/migrations/20261223100000_9900_saarthi_india_layer.sql` |
| Golden-path demo | Runnable without Docker or keys | `scripts/saarthi-golden-path.ts` |
| Runtime wiring: write-back tools, UI screens, live UPI webhook, WhatsApp delivery, onboarding seeding | Not implemented | [Boundaries and next steps](#boundaries-and-next-steps) |

## Goals and non-goals

**Goals**

- Understand Hinglish, Hindi and English messages and voice notes as structured order intent.
- Quote and bill accurately with deterministic GST, HSN and GSTIN validation.
- Collect payments over UPI and reconcile them to orders without guessing.
- Confirm COD orders, follow up NDRs and reduce RTO with an explicit state machine.
- Keep the owner in control of exceptions and give them a daily brief.
- Persist every India record under tenant RLS with an append-only audit trail.

**Non-goals for v1**

- Filing GST returns or acting as a GST Suvidha Provider.
- Holding customer funds or operating a payment aggregator. UPI links settle directly to the business VPA.
- Courier label generation or carrier API integrations.
- Regional languages beyond Hindi and English, and legal advice on tax treatment.

## Module reference

### GSTIN validation (`lib/india/gstin.ts`)

Offline validation of a 15-character Goods and Services Tax Identification Number.

- Normalises whitespace and case before validation.
- Checks length (15), state code against `GST_STATE_CODES` (all GST state codes with names), embedded PAN structure (`AAAAA9999A`), entity code and the mod-36 check digit.
- Returns a structured result with normalised value, state code, state name, PAN and individual error reasons.
- Helpers: `normalizeGstin`, `computeGstinChecksum`, `withGstinChecksum`, `isValidGstin`, `validateGstin`.

### GST, HSN and invoicing (`lib/india/gst.ts`)

- **HSN/SAC validation:** accepts 2, 4, 6 or 8 digit numeric codes (`HSN_LENGTHS`). `hintGstRateBps` returns an indicative rate in basis points for common HSN prefixes and falls back to `DEFAULT_GST_RATE_BPS` (1800 = 18%). Hints are indicative; the invoice line carries the chosen rate explicitly.
- **GST math:** `computeGst({ amountMinor, rateBps, taxInclusive })` returns taxable value, tax, CGST, SGST and total in integer paise for intra-state supply, and IGST for inter-state supply. Inclusive mode backs the tax out of a gross amount.
- **Invoice numbering:** `financialYearLabel(date)` returns the Indian financial year label (for example `26-27`). `formatInvoiceNumber({ prefix, date, sequence })` builds numbers such as `SRT/26-27/0012`.
- **Invoice builder:** `buildGstInvoice(input)` validates seller and buyer GSTINs, line HSN codes, quantities and rates, determines intra-state vs inter-state supply from seller and place-of-supply state codes, computes line and invoice totals, and returns either `{ ok: true, invoice }` or `{ ok: false, errors }`. It never returns a partially valid invoice.
- **HTML renderer:** `renderGstInvoiceHtml(invoice)` produces a print-ready, self-contained tax invoice with seller and buyer details, HSN, quantity, rate, discount, taxable value, GST rate, CGST, SGST, IGST, totals and shipping.

### UPI collection (`lib/india/upi.ts`)

- **VPA validation:** `isValidVpa` and `normalizeVpa` check the `handle@provider` pattern used by UPI apps.
- **Deep links:** `buildUpiUri({ vpa, payeeName, amountMinor, note, reference })` returns a `upi://pay` URI with payee address, payee name, amount in rupees, currency `INR`, note and transaction reference. Invalid VPA or amount produces explicit errors.
- **Payment matching:** `matchUpiPayment(payment, candidates)` only considers successful payments. Precedence:
  1. **Exact order id:** the payment reference equals an order id.
  2. **Exact reference:** the payment reference equals a candidate's reference.
  3. **Unique amount:** exactly one open order has that amount and is still collectable.
  4. **Ambiguous:** more than one candidate matches; route to the owner.
  5. **Unmatched:** no candidate matches; route to the owner.
  6. Pending and failed payments return their own statuses and never mark an order paid.
- **Provider normaliser:** `normalizeUpiProviderEvent(raw)` maps provider payloads into the canonical `UpiPaymentEvent` shape for matching.

### Language, replies and voice notes (`lib/india/language.ts`)

- **Detection:** `detectLanguage(text)` classifies Devanagari text as `hi`, Latin-script Hinglish as `hi-Latn`, and English as `en`, with confidence signals.
- **Reply templates:** `renderMessage(language, key, vars)` renders nine customer message types, including order confirmation, payment request, payment received, invoice, dispatch, COD confirmation, NDR follow-up, reorder nudge and escalation, in Hindi, Hinglish and English.
- **Intent parser:** `parseOrderIntent(text, catalog)` matches catalog item names and spoken aliases, extracts quantities and units, pincodes, COD or prepaid preference, and returns confidence. It handles common Hinglish phrasing such as "bhej do", "kitna", "COD" and "prepaid".
- **Voice notes:** `handleVoiceNote` accepts an injectable transcriber function, so the app can pass any speech-to-text provider. The transcript then flows through the same intent parser.

### COD, NDR and RTO (`lib/india/cod.ts`)

**RTO risk:** `assessRtoRisk(input)` returns a score from 0 to 100, a level (`low`, `medium`, `high`), reasons and a recommended action (`dispatch`, `send_confirmation`, `send_reminder`, `escalate_owner`). Inputs include payment method, order value, confirmation status, confirmation attempts, pincode tier, customer history and NDR attempts. Prepaid orders and confirmed COD orders score low; repeated NDR attempts and unreachable COD orders push the score higher.

**Next action:** `nextCodAction(state)` is a pure state machine:

| Shipment state | Action |
|---|---|
| Delivered 7 or more days ago | `send_reorder_nudge` |
| Delivered recently | `no_action` |
| Dispatched, NDR reported, fewer than 2 attempts | `handle_ndr_reschedule` |
| Dispatched, NDR reported, 2 or more attempts | `escalate_owner` |
| Dispatched, no NDR | `no_action` |
| Prepaid, not dispatched | `dispatch` |
| COD confirmed | `dispatch` |
| COD pending, attempts below 2 | `send_confirmation` |
| COD pending, attempts at limit | `hold_dispatch` |
| COD no response, attempts below 2 | `send_reminder` |
| COD no response, attempts at limit | `escalate_owner` |

`MAX_COD_CONFIRMATION_ATTEMPTS` is 2.

### Approvals and owner brief (`lib/india/approvals.ts`)

**Approval policy** (`DEFAULT_APPROVAL_POLICY`):

| Action | Default rule |
|---|---|
| Discount | Approval required when discount percentage is above 10% of order total. |
| Refund | Every refund requires approval (`DEFAULT_REFUND_APPROVAL_MINOR = 0`). |
| Unmatched payment | Approval required. |
| GST exception | Approval required. |
| Cancellation | Approval required when the order is dispatched or has a non-zero amount. |

`evaluateApproval(request, policy)` returns whether approval is required, a human-readable reason and the computed discount percentage. Policies can be overridden per organization with the fields in `ApprovalPolicy`.

**Owner brief:** `buildOwnerBrief(input)` aggregates orders, collected cash, pending items, RTO-risk orders, pending approvals and unresolved questions for a date. `renderOwnerBrief(brief, language)` renders a WhatsApp-ready message in English or Hinglish.

### Playbooks and agent instructions (`lib/india/playbooks.ts`)

Six playbooks (`INDIA_PLAYBOOKS`) cover:

| ID | Segment |
|---|---|
| `d2c_social` | D2C and social sellers |
| `kirana_wholesale` | Kirana and wholesale distributors |
| `restaurants_tiffin` | Restaurants and tiffin services |
| `clinics_wellness` | Clinics and wellness |
| `home_services_real_estate` | Home services and real estate |
| `auto_workshops` | Auto workshops |

Each playbook defines stages, automations and agent knowledge hints. `SAARTHI_AGENT_INSTRUCTIONS` tells an agent to reply in the customer's language, keep replies short and polite, never do money or tax arithmetic itself, call the India tools, route exceptions to the owner and escalate ambiguity.

## MCP tools

All eleven tools are defined in `lib/mcp/tools/india.ts`, registered in `lib/mcp/tools/index.ts` and the catalog, marked `category: "read"`, `requiresRole: "agent"`, `requiresScope: "mcp:read"`, and placed in the `organizar` package. Inputs are validated with Zod. They are pure functions and do not write to the database.

| Tool | Input summary | Output summary |
|---|---|---|
| `india_validate_gstin` | `gstin` | Normalised GSTIN, valid flag, state code and name, PAN, errors |
| `india_validate_hsn` | `hsn` | Validity, length, indicative GST rate in basis points |
| `india_calculate_gst` | `amountMinor`, `rateBps`, supply type, `taxInclusive` | Taxable, CGST, SGST, IGST and total in paise |
| `india_build_upi_link` | `vpa`, payee name, amount, note, reference | `upi://pay` URI or validation errors |
| `india_match_upi_payment` | Payment event and open order candidates | Matched order with confidence and reason, or ambiguous, unmatched, pending or failed |
| `india_assess_cod_risk` | Payment method, value, confirmation state, attempts, pincode tier, customer history, NDR attempts | Score, level, reasons and recommended action |
| `india_next_cod_action` | Shipment state | Next action from the state machine |
| `india_evaluate_approval` | Action, amounts, context, optional policy | Approval required flag, reason, discount percentage |
| `india_build_owner_brief` | Date, orders, pending approvals, unresolved questions | Structured brief and rendered message |
| `india_parse_order_message` | Message or transcript and catalog items (with aliases and prices) | Language, items, quantities, units, pincode, payment preference, confidence |
| `india_build_gst_invoice` | Seller, optional buyer, place of supply, lines, shipping, tax mode | Complete invoice with line tax split and totals, or validation errors |

Example tool call and result:

```json
{
  "tool": "india_validate_gstin",
  "input": { "gstin": "27aapfu0939f1zv" }
}
```

```json
{
  "input": "27AAPFU0939F1ZV",
  "normalized": "27AAPFU0939F1ZV",
  "valid": true,
  "stateCode": "27",
  "stateName": "Maharashtra",
  "pan": "AAPFU0939F",
  "errors": []
}
```

Example Hinglish parse:

```json
{
  "tool": "india_parse_order_message",
  "input": {
    "text": "2 kg kanda lasun masala bhej do, Kothrud 411038, COD",
    "catalog": [{ "id": "masala", "name": "kanda lasun masala" }]
  }
}
```

```json
{
  "language": "hi-Latn",
  "items": [{ "itemId": "masala", "name": "kanda lasun masala", "quantity": 2, "unit": "kg" }],
  "pincode": "411038",
  "paymentPreference": "cod",
  "confidence": 0.91
}
```

## Golden path

`scripts/saarthi-golden-path.ts` demonstrates the layer for an illustrative order from **Godavari Masale & Pickles, Pune**:

1. **Inbound Hinglish message:** `2 kg kanda lasun masala aur 1 mango pickle bhej do, Kothrud 411038, COD` parses to two items, pincode `411038`, COD, language `hi-Latn`.
2. **Quote:** taxable Rs 1,050.00 + GST Rs 52.50 + shipping Rs 50.00 = Rs 1,152.50.
3. **UPI link:** `upi://pay?pa=godavari%40okaxis&am=1152.50&cu=INR&tr=ORD-1042`.
4. **Payment matched:** to `ORD-1042` with `exact_order_id` confidence.
5. **GST invoice:** `SRT/26-27/0012`, CGST Rs 26.25 and SGST Rs 26.25 (intra-state, Maharashtra), total Rs 1,152.50; written as printable HTML.
6. **COD risk:** score 50 (medium), next action `send_confirmation`.
7. **Approval check:** a 12% discount is flagged because it exceeds the 10% policy limit.
8. **Owner brief:** orders, cash collected, pending approvals and unresolved questions.

Run it with `pnpm tsx scripts/saarthi-golden-path.ts`. No Docker, Supabase or API keys are required.

## Persistence schema

Migration `supabase/migrations/20261223100000_9900_saarthi_india_layer.sql` is mirrored idempotently at the end of `supabase/baseline.sql` for fresh self-host installs. It creates nine tables:

| Table | Key columns and constraints |
|---|---|
| `india_business_profiles` | One row per organization: legal and trade name, GSTIN, state code, address, phone, UPI VPA, invoice prefix, default GST rate in bps, discount approval threshold in bps |
| `india_catalog_items` | SKU, name, aliases array, HSN code, GST rate in bps, price in paise, unit, active flag; unique `(organization_id, sku)` and `(organization_id, id)` |
| `india_orders` | Order number, customer name, phone and optional GSTIN, shipping pincode and state, language, channel, payment method, status, subtotal, discount, taxable, CGST, SGST, IGST, shipping, grand total, paid, raw message, parsed intent, COD attempts, RTO score and level; unique `(organization_id, order_number)` |
| `india_order_items` | Order and optional catalog references, description, HSN, quantity, unit, unit price, discount, GST rate and tax and line totals |
| `india_invoices` | Order reference, invoice number and date, seller and buyer snapshots, supply type, place of supply, totals, status, HTML, issued timestamp; unique `(organization_id, invoice_number)` |
| `india_upi_payments` | Optional order reference, payer VPA, payee name, amount, note, reference, UTR, provider, status, match confidence and reason, raw event, received timestamp; UTR unique per organization when present |
| `india_shipments` | Order reference, courier, tracking, pincode, payment method, COD amount, status, NDR attempts and reason, RTO score and level, dispatch and delivery timestamps |
| `india_approval_requests` | Optional order reference, action (`discount`, `refund`, `unmatched_payment`, `gst_exception`, `cancel`), requester and decider, amounts, reason, status, decision note and time, payload |
| `india_audit_events` | Append-only trail: actor type and id, action, entity type and id, detail JSON, created timestamp |

**Tenant isolation and roles**

- Every table has `organization_id uuid not null references public.organizations(id) on delete cascade`.
- RLS is enabled on all nine tables. The permissive policy `tenant_isolation_<table>_all` allows rows where `organization_id in (select public.fn_user_org_ids())` or the caller is a platform admin (`public.fn_is_platform_admin_full()`).
- Restrictive per-command policies use `public.fn_role_at_least(organization_id, '<role>')`:
  - `india_business_profiles`: insert, update and delete require `admin`.
  - `india_approval_requests`: insert requires `agent`; update and delete require `admin`.
  - `india_catalog_items`, `india_orders`, `india_order_items`, `india_invoices`, `india_upi_payments`, `india_shipments`: insert, update and delete require `agent`.
  - `india_audit_events`: insert requires `agent`; no update or delete policy exists.
- Grants: select, insert, update and delete are revoked from `public`, `anon` and `authenticated` first, then granted explicitly. `authenticated` receives select on all tables, insert, update and delete on the operational tables, and only insert on `india_audit_events`; `service_role` receives maintenance access.
- Child tables reference parents with composite `(organization_id, parent_id)` foreign keys so cross-tenant attachment is rejected by the database.
- Seven tables with `updated_at` use the existing `public.fn_set_updated_at()` trigger. No functions or views are created.
- The migration ends by re-running `public.fn_aplicar_travas_de_suporte()` and notifying PostgREST to reload the schema.

**Verification**

The migration, baseline mirror, policies, grants, role gates, triggers and documentation claims are checked by eight static tests in `tests/unit/saarthi-india-layer-persistence.test.ts`. Docker and Postgres were not available in the authoring environment, so the SQL has not yet been applied to a live database and the tables are not yet registered in `tests/invariants/`.

## Test matrix

| Suite | File | Cases | What it covers |
|---|---|---|---|
| India library | `lib/india/india.test.ts` | 22 | GSTIN validation and checksum, HSN and GST math, invoice builder and HTML, UPI link and matching precedence, language detection, reply templates, Hinglish parsing, voice handler, COD risk and state machine, playbooks, approvals, owner brief |
| India MCP tools | `lib/mcp/tools/india.test.ts` | 4 | Tool registration order and count (11), GSTIN handler, owner brief and UPI link handlers, Hinglish parse and invoice handlers |
| Persistence schema | `tests/unit/saarthi-india-layer-persistence.test.ts` | 8 | Manifest and baseline mirror, nine tables with organization FK, RLS and tenant policies, grants and append-only audit, role gates, updated_at triggers, no new functions or views, support locks and PostgREST reload, documentation alignment |

Run all three:

```bash
pnpm vitest run lib/india/india.test.ts lib/mcp/tools/india.test.ts tests/unit/saarthi-india-layer-persistence.test.ts
```

## Boundaries and next steps

The following items are deliberately outside the current implementation:

1. **Runtime wiring.** Persistence-backed MCP tools (create order, record payment, issue invoice, create shipment, record approval decision, append audit event) and queries that read the India tables.
2. **Live database application.** Apply the migration to a Supabase/Postgres instance, then register the nine tables in `tests/invariants/` so RLS is exercised against a real database.
3. **Channel delivery.** Send UPI links, GST invoice files, COD confirmations and the 8 PM brief through the WhatsApp channel adapters; ingest UPI provider webhooks and courier/NDR events.
4. **UI screens.** Approval queue, payments, invoices, shipments and owner brief views, plus English/Hinglish localisation of the inherited interface.
5. **Onboarding seeding.** Create pipeline stages, automations and agent prompts from the six playbooks and `SAARTHI_AGENT_INSTRUCTIONS`.
6. **Voice transcription provider.** Bind `handleVoiceNote` to a concrete speech-to-text service.
7. **Pilot evidence.** The before-and-after numbers are 30-day targets; the pilot with 10 D2C and food brands in Mumbai and Pune will measure them.
