# Submission package: UNTHOUGHT 2026 Round 2

**Project:** SAARTHI - WhatsApp Order-to-Cash AI Agent for Indian SMBs
**Event:** UNTHOUGHT 2026, National AI Hackathon by Gigzo (<https://unthought-buildathon.gigzo.club/>)
**Round:** Round 2 - Intelligence in Action (Buildathon)
**Track:** Track 01 - Agentic AI for Business
**Team:** Team SAARTHI

This document is the submission source of truth for evaluators, reviewers and the team. Every claim is scoped to what exists in the repository today. Targets and illustrative data are labelled.

## 1. Submission snapshot

| Field | Value |
|---|---|
| **Project title** | SAARTHI - WhatsApp Order-to-Cash AI Agent for Indian SMBs |
| **GitHub repository** | <https://github.com/Team-Chappal/saarthi> |
| **Implementation demonstration video** | <https://team-chappal.github.io/saarthi/demo/saarthi-demo.mp4> (2:53 MP4; also attached to [release v0.2.0](https://github.com/Team-Chappal/saarthi/releases/tag/v0.2.0)) |
| **Live deployment** | <https://team-chappal.github.io/saarthi/> (optional field; static showcase with embedded film, architecture, flow and links) |
| **Film source and assets** | `demo-film/` (source, treatment, credits, subtitles, build script) and `docs/demo/` (MP4, GIF preview, poster, subtitles, stills) |
| **Primary contact** | Registered team leader submits with Team ID and registered email |

## 2. Official Round 2 requirements and compliance

UNTHOUGHT 2026 Round 2 asks confirmed teams to "submit a new or improved working project that demonstrates meaningful AI implementation". The submission form collects Project Title, GitHub Repository URL, Implementation Demonstration Video URL and, optionally, Live Deployment URL.

| Requirement | How SAARTHI meets it | Evidence |
|---|---|---|
| New or improved working project | India-first order-to-cash layer built on a self-hosted WhatsApp CRM and AI-agent platform: deterministic library, 11 MCP tools, database schema and golden path | `lib/india/`, `lib/mcp/tools/india.ts`, `scripts/saarthi-golden-path.ts` |
| Meaningful AI implementation | Agent loop (Understand, Decide, Act, Approve, Audit) with real tool calls, Hinglish and voice order parsing, deterministic guardrails, human-in-the-loop approvals, audit trail and owner brief | `lib/india/`, `lib/mcp/tools/india.ts`, demo film, golden path |
| Project title | SAARTHI - WhatsApp Order-to-Cash AI Agent for Indian SMBs | This document, README, repository description |
| GitHub repository URL | Public repository under Team-Chappal | <https://github.com/Team-Chappal/saarthi> |
| Implementation demonstration video URL | 2:53 English story film made entirely in code with the Lemo-Opuscar Stick-figure Explainer theme; embedded with captions and poster on the live showcase | <https://team-chappal.github.io/saarthi/demo/saarthi-demo.mp4> |
| Live deployment URL (optional) | Live showcase on GitHub Pages | <https://team-chappal.github.io/saarthi/> |
| Track fit: Agentic AI for Business | Customer operations, business workflows, intelligent automation and decision support for Indian SMBs | [INDIA-LAYER.md](INDIA-LAYER.md), README |
| Eligibility | Confirmed Buildathon team, submitted by registered team leader | Team responsibility |

> [!NOTE]
> Live deployment is optional in Round 2. The live URL hosts the showcase and film. The full Next.js CRM application runs from the repository with Supabase, WhatsApp and AI provider credentials; it is not deployed online in this submission. See [Boundaries](#9-boundaries-and-next-steps).

## 3. Form fields (copy-ready)

### Project title

```text
SAARTHI - WhatsApp Order-to-Cash AI Agent for Indian SMBs
```

### GitHub repository URL

```text
https://github.com/Team-Chappal/saarthi
```

### Implementation demonstration video URL

```text
https://team-chappal.github.io/saarthi/demo/saarthi-demo.mp4
```

Backup URL: `https://github.com/Team-Chappal/saarthi/releases/download/v0.2.0/saarthi-demo.mp4`

### Live deployment URL

```text
https://team-chappal.github.io/saarthi/
```

### Project description (long, 203 words)

```text
SAARTHI is a WhatsApp-native AI sales and order-to-cash agent for Indian SMBs. Customers already message businesses on WhatsApp in Hinglish, Hindi, English or voice notes, but operations run on memory and screenshots: replies take 2-4 hours, owners spend around 5 hours a day on manual admin, 37.5% of COD orders come back, and UPI reconciliation and GST billing are done by hand.

SAARTHI turns the same chat into a paid, GST-billed, tracked order. Its agent loop (Understand, Decide, Act, Approve, Audit) parses Hinglish and voice orders, quotes from catalog, stock and pincode, sends a UPI link and auto-reconciles payment, validates GSTIN and HSN, builds a GST invoice, creates picklist, tracking and COD confirmation, follows up NDR and sends the owner an 8 PM WhatsApp brief. Exceptions such as discounts above 10%, refunds and unmatched payments go to the owner with a full audit trail.

Built during the hackathon on a self-hosted WhatsApp CRM and AI-agent base: a deterministic India library, 11 live India MCP tools, 6 SMB playbooks, a runnable golden-path demo, and a 9-table Supabase schema with tenant RLS. Pricing is Rs 999 per month; 1% of 1.71 crore GST-registered businesses is about Rs 205 crore ARR. A 2:53 character-led story film explains the product end to end.
```

### Project description (short, 65 words)

```text
SAARTHI turns a Hinglish WhatsApp chat into a paid, GST-billed, tracked order for Indian SMBs. Its agent understands voice notes and Hinglish, quotes with deterministic GST, sends UPI links, reconciles payments, builds GST invoices, confirms COD orders, routes exceptions to the owner with an audit trail, and sends an 8 PM owner brief. Built with 11 India MCP tools, six SMB playbooks and a tenant-RLS Supabase schema.
```

## 4. The film

**Title:** Every Indian SMB deserves a saarthi
**Length and format:** 2:53, 1920x1080, 24 fps, H.264 + AAC, 23.7 MB, -14.0 LUFS, true peak -1.6 dBFS
**Style:** Lemo-Opuscar Stick-figure Explainer (theme 18) with SAARTHI's cream, ink and signal orange palette, made entirely in code; no stock footage, no image generation
**Voice and sound:** English narration (Kokoro `af_heart`, local), original score (kalimba, marimba, glockenspiel, pizzicato bass, soft kit, pad), procedural foley on 279 picture events
**Captions:** Burned in, plus `docs/demo/subtitles_en.srt`

**Story.** Ramesh-ji runs Godavari Masale & Pickles in Pune. At 7:10 PM the WhatsApp orders flood in, one waiting customer slips away, replies take 2 to 4 hours, admin eats 5 hours a day, and 37.5% of COD orders return. An orange pulse runs along the ground line and becomes SAARTHI. Ramesh-ji joins hands with the agent loop (Understand, Decide, Act, Approve, Audit), and one Hinglish voice note becomes a paid, GST-invoiced, tracked, COD-confirmed order with an owner approval gate and an 8 PM brief. The film widens to India's market numbers and the Godavari before-and-after targets, then closes with Ramesh-ji, SAARTHI and the customers holding hands while the orange pulse runs through the line.

**Scene map**

| Time | Beat | What the viewer sees |
|---|---|---|
| 0:00 | Hook | 7:10 PM, Pune. Godavari Masale & Pickles. Ramesh-ji juggles phones while chat bubbles pour in; one waiting customer slips off the line |
| 0:12 | Problem | 2 to 4 hours reply delay; 5 hours a day admin; 37.5% COD returns vs 5.28% prepaid; "SMBs sell on WhatsApp. But operations run on memory and screenshots." |
| 0:35 | Turn | A question mark, an orange pulse travelling the line, then the SAARTHI title and the orange SAARTHI figure |
| 0:44 | Agent loop | Five figures join hands: Understand, Decide, Act, Approve (owner), Audit. "Not a chatbot wrapper" is struck out; three chips land |
| 0:52 | Understand | A Hinglish voice note becomes a structured order ticket: 2 kg masala, 1 mango pickle, PIN Kothrud, COD |
| 1:00 | Decide | Catalog, stock and pincode checks; quote stack with GST, shipping and Rs 1,152.50; UPI link |
| 1:09 | Act | PAID stamp, GST invoice SRT/26-27/0012, picklist and tracking, COD confirmation before dispatch |
| 1:18 | India tools | 11 live India MCP tools tick in under a guardrail: "No invented tax numbers" |
| 1:26 | Approve and audit | 15% discount, refund and unmatched payment tickets; pulse to the owner; APPROVED stamp; audit log |
| 1:32 | 8 PM brief | Clock and six-row owner brief: orders, cash, pending, RTO risk, approvals, unanswered questions |
| 1:40 | India scale | 10.4 crore MSMEs, 500M+ WhatsApp users, 1.71 crore GST registrations; 24.7B UPI payments; Rs 0.115 vs Rs 0.8631 messages |
| 2:04 | Market math | 1% x 1.71 crore x Rs 999/month = about Rs 205 crore ARR; 1 in 100 businesses; Ramesh-ji and customer joined |
| 2:13 | Illustrative pilot | Godavari Masale & Pickles: 450 orders/month, 90% WhatsApp, 70% COD; "Illustrative pilot, targets not measured results" |
| 2:22 | Before and after | Six cards: replies, orders captured, admin time, UPI matching, GST invoices, COD returns (target under 15%) |
| 2:40 | Close | Six figures joined, pulse runs, PAID, BILLED, DELIVERED chips, closing line and end card |

## 5. What was built during the hackathon

- **India domain library (`lib/india/`)** - seven deterministic TypeScript modules with no third-party runtime dependencies and a public barrel:
  - `gstin.ts`: offline GSTIN validation with state code, embedded PAN, entity code and mod-36 checksum.
  - `gst.ts`: HSN/SAC validation, indicative slab hints, exclusive and inclusive GST math in integer paise, CGST/SGST or IGST, financial-year invoice numbering, full GST invoice builder and print-ready HTML renderer.
  - `upi.ts`: VPA validation, `upi://pay` deep-link builder, deterministic payment-to-order matching, provider payload normaliser.
  - `language.ts`: Devanagari, Hinglish and English detection; localized replies; Hinglish order-intent parser; provider-agnostic voice-note handler.
  - `cod.ts`: RTO risk scoring and COD next-action state machine.
  - `playbooks.ts`: six SMB playbooks and `SAARTHI_AGENT_INSTRUCTIONS`.
  - `approvals.ts`: discount, refund, unmatched payment, GST exception and cancellation policy; 8 PM owner brief builder and renderer.
- **Eleven India MCP tools** - registered in the MCP runtime and tool catalog, with Zod schemas, `agent` role and `mcp:read` scope. Full table in section 7.
- **India persistence schema** - versioned Supabase migration `20261223100000_9900_saarthi_india_layer.sql` mirrored idempotently in `supabase/baseline.sql`: nine `india_*` tables with tenant foreign keys, RLS via `fn_user_org_ids()`, restrictive role policies via `fn_role_at_least()`, append-only audit events and `updated_at` triggers. Eight static tests pass.
- **Golden-path demo** - `scripts/saarthi-golden-path.ts` runs one Hinglish order end to end with no Docker or API keys and writes a printable GST invoice HTML.
- **2:53 story film** - character-led explainer rendered from code, with source, treatment, credits, subtitles, poster, GIF preview and rebuild script.
- **Live showcase and documentation** - GitHub Pages site, flagship README, architecture, India layer, API and MCP, setup, deployment, testing, branding and this submission package.

## 6. Evaluator quickstart (5 minutes, no Docker)

Requirements: Node.js 22+ and pnpm 9+.

```bash
git clone https://github.com/Team-Chappal/saarthi.git
cd saarthi
pnpm install
pnpm tsx scripts/saarthi-golden-path.ts
pnpm vitest run lib/india/india.test.ts lib/mcp/tools/india.test.ts tests/unit/saarthi-india-layer-persistence.test.ts
```

**Expected output from the golden path**

```text
== SAARTHI golden path - Godavari Masale & Pickles, Pune ==

1. Inbound Hinglish message: 2 kg kanda lasun masala aur 1 mango pickle bhej do, Kothrud 411038, COD
   Parsed: language hi-Latn, items [masala 2 kg, mango pickle 1], pincode 411038, paymentPreference cod, confidence 0.91
2. Quote: taxable Rs 1050.00 + GST Rs 52.50 + shipping Rs 50.00 = Rs 1152.50
3. UPI link: upi://pay?pa=godavari%40okaxis&pn=Godavari%20Masale%20%26%20Pickles&am=1152.50&cu=INR&tn=Order%20masala%20%2B%20pickle&tr=ORD-1042
4. Payment matched -> ORD-1042 (exact_order_id): Reference matches order ORD-1042.
5. GST invoice SRT/26-27/0012: taxable Rs 1050.00, CGST Rs 26.25, SGST Rs 26.25, total Rs 1152.50 -> printable HTML artifact
6. COD risk: score 50 (medium) -> next action: send_confirmation
7. Exception check (12% discount): requiresApprove=true -> Discount of 12.15% is above the 10% policy limit.
8. SAARTHI daily owner brief: orders, cash collected, pending approvals, unresolved questions
```

**Expected test result:** 3 files passed, 34 tests passed (22 library, 4 MCP tools, 8 persistence schema).

**What to inspect next**

| Path | Why it matters |
|---|---|
| `lib/india/*.ts` | Every rupee, tax number, payment match and COD decision rule |
| `lib/mcp/tools/india.ts` | Tool contracts the agent calls |
| `scripts/saarthi-golden-path.ts` | The full order-to-cash story in code |
| `supabase/migrations/20261223100000_9900_saarthi_india_layer.sql` | Tenant schema and RLS policy model |
| `demo-film/` | Source of the 2:53 film |
| `docs/ARCHITECTURE.md`, `docs/INDIA-LAYER.md` | Detailed engineering reference |

## 7. Eleven India MCP tools

All tools are deterministic, read-only today, require the `agent` role and `mcp:read` scope, and return structured results. They never write to the database and never ask the model to compute money.

| Tool | What it does | Domain module |
|---|---|---|
| `india_validate_gstin` | Validate a GSTIN offline: format, state code, PAN, entity code, checksum | `lib/india/gstin.ts` |
| `india_validate_hsn` | Validate an HSN/SAC code and return an indicative GST slab hint | `lib/india/gst.ts` |
| `india_calculate_gst` | Compute taxable value, CGST, SGST, IGST and total in integer paise | `lib/india/gst.ts` |
| `india_build_upi_link` | Build a `upi://pay` deep link with payee, amount, note and order reference | `lib/india/upi.ts` |
| `india_match_upi_payment` | Match a UPI event to open orders by order id, reference or unique amount; ambiguous and unmatched go to the owner | `lib/india/upi.ts` |
| `india_assess_cod_risk` | Score COD RTO risk (0-100, low/medium/high) with reasons and recommended action | `lib/india/cod.ts` |
| `india_next_cod_action` | Return the next COD or NDR action from the shipment state machine | `lib/india/cod.ts` |
| `india_evaluate_approval` | Check whether a discount, refund, unmatched payment, GST exception or cancellation needs owner approval | `lib/india/approvals.ts` |
| `india_build_owner_brief` | Build the 8 PM owner brief and a ready-to-send WhatsApp message | `lib/india/approvals.ts` |
| `india_parse_order_message` | Parse a Hinglish, Hindi or English message or transcript into structured order intent | `lib/india/language.ts` |
| `india_build_gst_invoice` | Validate GSTIN/HSN and build a complete GST invoice with line-level CGST/SGST or IGST, or return validation errors | `lib/india/gst.ts` |

## 8. Why SAARTHI is meaningful AI

SAARTHI is not a chatbot wrapper around a language model. The AI does the work that requires understanding, and deterministic code does the work that requires correctness.

```mermaid
flowchart LR
  A["Customer message or voice note"] --> B["Understand<br/>parse intent, language, items, pincode, COD"]
  B --> C["Decide<br/>catalog, stock, pincode, GST, quote"]
  C --> D["Act<br/>UPI link, payment match, GST invoice, dispatch, COD"]
  D --> E{"Exception?"}
  E -->|"No"| F["Audit log<br/>and 8 PM owner brief"]
  E -->|"Yes: discount over 10%, refund, unmatched payment, GST exception, cancel"| G["Owner approval<br/>on WhatsApp"]
  G --> F
```

- **Real tools, not prompt arithmetic.** Eleven MCP tools cover the numeric and policy decisions. The agent cannot invent a GST rate, a UPI match or an approval decision.
- **Human in the loop by construction.** The approval engine flags discounts above the policy threshold, every refund, unmatched payments, GST exceptions and cancellations.
- **Audit as a first-class citizen.** Platform mutations call `audit()`, and the India schema adds an append-only `india_audit_events` table.
- **India-native understanding.** Devanagari, Hinglish and English detection, catalog-aware Hinglish intent parsing with quantities units and pincodes, and an injectable voice transcription adapter.
- **Graceful failure.** Invalid GSTIN, invalid HSN or ambiguous payment matching returns explicit errors and routes to a human.

## 9. Boundaries and next steps

Honest scope matters for evaluation:

**Implemented and verified now**

- Deterministic India library with 22 passing unit tests.
- Eleven India MCP tools registered with 4 passing tests.
- Nine-table Supabase migration with RLS, role policies and baseline mirror, with 8 passing static tests.
- Runnable golden path and printable GST invoice HTML.
- Complete 2:53 film, live showcase and documentation set.

**Not yet wired into runtime**

- Persistence-backed MCP tools and queries against the nine India tables (schema exists; runtime writes do not).
- Applying the migration to a live database and registering the India tables in `tests/invariants/` (Docker was not available in the authoring environment).
- India UI screens (approvals, payments, invoices, shipments, owner brief) and localisation of the inherited Portuguese interface to English/Hinglish.
- Live UPI webhook ingestion, WhatsApp sending of invoices and briefs, courier and NDR event ingestion, and binding a speech-to-text provider.
- Seeding playbooks and `SAARTHI_AGENT_INSTRUCTIONS` into onboarding and agent creation.
- A 30-day design-partner pilot to measure the targets.

**Important labels**

- Godavari Masale & Pickles, Pune, is an **illustrative pilot profile**.
- Before-and-after outcomes are **30-day pilot targets**, not measured results.
- Market statistics come from the sources cited in the [README business case](../README.md#impact-and-business-case). The TAM calculation (1% x 1.71 crore x Rs 999/month = about Rs 205 crore ARR) is illustrative.

## 10. Rubric mapping

| Criterion | Evidence in SAARTHI |
|---|---|
| **Originality** | India-first order-to-cash agent rather than a generic chatbot: Hinglish and voice order understanding, UPI collection and reconciliation, GST invoice generation, COD/RTO state machine, owner approval queue and 8 PM brief. The film tells the story through a character-led Stick-figure Explainer rather than an app screencast. |
| **Problem understanding** | Problem grounded in Indian SMB operations: 2 to 4 hour replies, 5 hours per day admin, 37.5% COD RTO vs 5.28% prepaid, manual UPI and GST. Six SMB playbooks encode segment-specific stages and automations. |
| **Meaningful AI** | Agent loop with 11 deterministic MCP tools, structured order intent, tool-grounded arithmetic, human-in-the-loop policy gates, audit trail, guardrails that forbid invented tax numbers and guessed payments. |
| **Technical feasibility** | Typed, tested implementation in the existing Next.js/Supabase codebase: 7 domain modules, 11 registered tools, migration with RLS and baseline mirror, 34 India and schema tests passing, golden path running with no infrastructure. |
| **Potential impact** | Targets tied to money and time: reply under 30 seconds, +15% to +20% orders captured, admin from 5 hours to about 45 minutes per day, about 90% UPI auto-matched, 100% auto GST invoices, COD RTO targeted under 15%. |
| **Business viability** | Rs 999 per business per month; 1% of 1.71 crore GST registrations is about 1.71 lakh businesses, roughly Rs 205 crore ARR; low cost to serve with utility messages at Rs 0.115 and direct UPI settlement; pilot plan with 10 D2C and food brands in Mumbai and Pune. |
| **Presentation and clarity** | 2:53 story film, live showcase, flagship README, complete documentation set, reproducible golden path and a 5-minute evaluator quickstart. |

## 11. Submission checklist

**Ready**

- [x] Project title, GitHub repository URL, video URL and live showcase URL finalized.
- [x] Public GitHub repository with code, film source, docs and live showcase.
- [x] 2:53 demo film hosted on the live site and attached to release v0.2.0.
- [x] Golden path, 34 India and schema tests, and targeted branding/core checks verified.
- [x] Documentation set complete and consistent with code.
- [x] Round 2 requirements mapped and form-ready descriptions written.

**Before pressing submit**

- [ ] Team leader confirms Team ID and registered email from UNTHOUGHT registration.
- [ ] Team leader opens the Round 2 form and pastes the values from section 3.
- [ ] Optional: upload the MP4 to a video platform if the form expects a streaming link instead of a direct MP4; the direct MP4 and release URLs are in section 3.
- [ ] Optional: deploy the full Next.js app on Vercel or a VPS with Supabase credentials and add that URL; the current live URL is the static showcase.
- [ ] Team decision: slides are not part of this submission.

## 12. Related documents

- [../README.md](../README.md) - flagship project overview
- [ARCHITECTURE.md](ARCHITECTURE.md) - system design and data flow
- [INDIA-LAYER.md](INDIA-LAYER.md) - domain rules, tools, schema and boundaries
- [API-MCP.md](API-MCP.md) - REST and MCP integration guide
- [TESTING.md](TESTING.md) - test matrix and verification record
- [SETUP.md](SETUP.md) and [DEPLOYMENT.md](DEPLOYMENT.md) - local run and deployment
- [../demo-film/TREATMENT.md](../demo-film/TREATMENT.md) and [../demo-film/CREDITS](../demo-film/CREDITS) - film direction and credits
