<div align="center">

<img src="docs/assets/saarthi-logo.svg" width="430" alt="SAARTHI" />

### WhatsApp Order-to-Cash AI Agent for Indian SMBs

**SAARTHI turns a Hinglish WhatsApp conversation into a paid, GST-billed, tracked order.**
An agent that acts, with deterministic India tools, human approvals and a full audit trail.

[![UNTHOUGHT 2026](https://img.shields.io/badge/UNTHOUGHT-2026-E2673B?style=flat-square)](https://unthought-buildathon.gigzo.club/)
[![Track 01](https://img.shields.io/badge/Track%2001-Agentic%20AI%20for%20Business-1C1A16?style=flat-square)](https://unthought-buildathon.gigzo.club/)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-1C1A16?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![India layer + schema tests](https://img.shields.io/badge/India%20layer%20%2B%20schema%20tests-34%20passing-2E7D32?style=flat-square)](#verification)
[![Demo film](https://img.shields.io/badge/Demo%20film-2%3A53-E2673B?style=flat-square)](#the-film)
[![License: MIT](https://img.shields.io/badge/License-MIT-6E685E?style=flat-square)](LICENSE)

**[Live showcase](https://team-chappal.github.io/saarthi/)** &nbsp;·&nbsp; **[Watch the film](https://team-chappal.github.io/saarthi/demo/saarthi-demo.mp4)** &nbsp;·&nbsp; **[Submission package](docs/SUBMISSION.md)** &nbsp;·&nbsp; **[Documentation](docs/README.md)**

</div>

<br />

<div align="center">

<img src="docs/demo/saarthi-preview.gif" width="760" alt="SAARTHI demo film preview: the 7:10 PM WhatsApp rush, the SAARTHI title, the agent loop and the closing line" />

<sub><strong>The 2:53 film, made entirely in code.</strong> Animated characters, English narration, original score and foley. <a href="https://team-chappal.github.io/saarthi/#film">Watch with sound on the live showcase</a>.</sub>

</div>

---

## Table of contents

- [Why SAARTHI](#why-saarthi)
- [What is in this repository](#what-is-in-this-repository)
- [The film](#the-film)
- [How SAARTHI works](#how-saarthi-works)
- [The India layer](#the-india-layer)
- [Persistence and multi-tenancy](#persistence-and-multi-tenancy)
- [Impact and business case](#impact-and-business-case)
- [Try it in five minutes](#try-it-in-five-minutes)
- [Run the full platform](#run-the-full-platform)
- [Repository map](#repository-map)
- [Documentation](#documentation)
- [Roadmap](#roadmap)
- [Hackathon context: UNTHOUGHT 2026](#hackathon-context-unthought-2026)
- [Verification](#verification)

---

## Why SAARTHI

Indian SMBs already run their sales on WhatsApp. D2C and social sellers, kirana and wholesale distributors, tiffin services, clinics, home services and auto workshops take orders in Hinglish, Hindi, English and voice notes. The conversation is there. **The system of record behind it is not.**

Operations live in memory, screenshots and spreadsheets:

- Replies arrive in **2 to 4 hours**, and the customer often buys somewhere else.
- Owners spend about **5 hours a day** on orders, quotes, payment screenshots, GST bills and courier follow-ups.
- **37.5% of COD orders** come back as returns, against **5.28%** for prepaid orders.
- UPI payments are matched to orders by hand, and GST invoices are typed into Excel.

The common answer is "put a chatbot on WhatsApp". A chatbot answers questions. It does not reconcile a UPI payment, validate a GSTIN, build a tax invoice, confirm a COD order before dispatch or ask the owner to approve a 15% discount.

**SAARTHI is an agent that acts.** It understands the customer's message, quotes from catalog, stock and pincode, sends a UPI link, reconciles the payment, validates GSTIN and HSN, produces the GST invoice, creates picklist and tracking, confirms COD before dispatch, follows up NDRs, and sends the owner one WhatsApp brief at 8 PM. Exceptions go to the owner with an audit trail. Deterministic code handles every rupee and every tax number.

> **Every Indian SMB deserves a saarthi. Not another chatbot, an agent that gets the order paid, billed and delivered.**

---

## What is in this repository

SAARTHI is built on a self-hosted, multi-tenant WhatsApp CRM and AI-agent platform, extended with an India-first order-to-cash layer.

| Layer | Status | Where |
|---|---|---|
| **India domain library** - GSTIN, HSN/GST math, invoice builder, UPI link and matching, Hinglish/voice parsing, COD/RTO state machine, playbooks, approvals, owner brief | Implemented, 22 unit tests | [`lib/india/`](lib/india/) |
| **India MCP tools** - 11 deterministic tools exposed to agents through `/api/mcp` and the internal runtime | Implemented, 4 tool tests | [`lib/mcp/tools/india.ts`](lib/mcp/tools/india.ts), [`lib/mcp/tools/catalogo/india.ts`](lib/mcp/tools/catalogo/india.ts) |
| **India persistence schema** - 9 `india_*` tables with tenant RLS, role policies and append-only audit | Migration + baseline mirror, 8 static tests | [`supabase/migrations/20261223100000_9900_saarthi_india_layer.sql`](supabase/migrations/20261223100000_9900_saarthi_india_layer.sql) |
| **Golden-path demo** - one Hinglish order end to end, no Docker or API keys | Runnable, verified | [`scripts/saarthi-golden-path.ts`](scripts/saarthi-golden-path.ts) |
| **Story film** - 2:53 English film in the Lemo-Opuscar Stick-figure Explainer theme | Rendered, source included | [`demo-film/`](demo-film/), [`docs/demo/`](docs/demo/) |
| **Base platform** - Next.js 16 app, CRM, inbox, pipelines, agent engine, WhatsApp channels, MCP server, audit log, VPS kit | Present in the repository | [`app/`](app/), [`lib/`](lib/), [`vps-setup-kit/`](vps-setup-kit/) |
| **Runtime wiring of India tables** - write-back MCP tools, India UI screens, live UPI webhook and WhatsApp sending | Next step | [Roadmap](#roadmap) |

> [!IMPORTANT]
> **Scope, stated plainly.** The India library, 11 MCP tools, database schema with RLS, golden path and film are complete and verified. The India tables are not yet wired into runtime queries and write-back tools, and the inherited interface is not yet localised to English/Hinglish. The full self-hosted Next.js app needs Supabase, WhatsApp and AI provider credentials; the [live showcase](https://team-chappal.github.io/saarthi/) is a static site with the embedded film, architecture and walkthrough. See [docs/SUBMISSION.md](docs/SUBMISSION.md) for the full boundary list.

---

## The film

A 2:53 character-led story film, made entirely in code with the [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) library, in the **Stick-figure Explainer** theme with SAARTHI's own palette (cream paper, ink, signal orange).

**The story.** 7:10 PM on a Tuesday in Pune. Ramesh-ji runs Godavari Masale & Pickles alone on the line while WhatsApp orders pour in and one waiting customer slips away. Replies take 2 to 4 hours, admin eats 5 hours a day, and 37.5% of COD orders come back. An orange pulse runs along the ground line and becomes **SAARTHI**. Ramesh-ji joins hands with the agent loop (Understand, Decide, Act, Approve, Audit), and we watch one Hinglish voice note become a paid, GST-invoiced, tracked, COD-confirmed order with an owner approval gate and an 8 PM brief. The circle widens to India's scale and market math, then closes with the shop owner, SAARTHI and the customers holding hands while the orange pulse runs through the line.

| | |
|---|---|
| **Length and format** | 2:53, 1920x1080, 24 fps, H.264 + AAC, 23.7 MB |
| **Narration** | English, Kokoro `af_heart` (local, offline, speed 1.16) |
| **Score and sound** | Original score (kalimba, marimba, glockenspiel, pizzicato bass, soft kit, pad) plus procedural foley on 279 picture events |
| **Captions** | Burned into the picture, plus [`subtitles_en.srt`](docs/demo/subtitles_en.srt) |
| **Loudness** | -14.0 LUFS integrated, true peak -1.6 dBFS |
| **Watch** | [Live showcase](https://team-chappal.github.io/saarthi/#film) · [Direct MP4](https://team-chappal.github.io/saarthi/demo/saarthi-demo.mp4) · [GitHub release v0.2.0](https://github.com/Team-Chappal/saarthi/releases/tag/v0.2.0) |
| **Source** | [`demo-film/`](demo-film/) - `TREATMENT.md`, `CREDITS`, `film` JS, `music/score.py`, `mix.py`, `build.sh` |

Inside the film:

| The agent loop | The approval gate | The market math |
|---|---|---|
| ![Agent loop scene](docs/demo/loop.jpg) | ![Approval scene](docs/demo/approve.jpg) | ![Market math scene](docs/demo/market.jpg) |

> [!NOTE]
> Godavari Masale & Pickles, Pune, is an **illustrative pilot profile**, and every after-column outcome in the film and this repository is a **30-day pilot target**, not a measured result. All market figures come from the sources cited in the [business case](#impact-and-business-case).

---

## How SAARTHI works

### The agent loop

SAARTHI's agent does not "decide" prices or tax. It orchestrates, while deterministic India tools do the arithmetic and validation.

| Step | What happens | Deterministic code involved |
|---|---|---|
| **01 Understand** | A WhatsApp message or voice note in Hinglish, Hindi or English becomes a structured order: items, quantities, units, pincode, COD or prepaid preference, detected language. | `parseOrderIntent`, `detectLanguage`, `handleVoiceNote` |
| **02 Decide** | Quote from catalog, stock and serviceable pincode. Compute taxable value, CGST/SGST or IGST, shipping and total in integer paise. | `computeGst`, `buildGstInvoice`, `hintGstRateBps` |
| **03 Act** | Send a UPI deep link, match the incoming payment to the order, generate the GST invoice, create picklist and tracking, confirm COD before dispatch, follow up NDR. | `buildUpiUri`, `matchUpiPayment`, `nextCodAction` |
| **04 Approve** | Discounts above 10% (default policy), all refunds, unmatched or ambiguous payments, GST exceptions and cancellations are routed to the owner. | `evaluateApproval` |
| **05 Audit** | Every decision is timestamped and logged. At 8 PM the owner receives one WhatsApp brief: orders, cash collected, pending, RTO risk, approvals and unanswered questions. | `buildOwnerBrief`, `renderOwnerBrief` |

### One order, end to end

The golden path in [`scripts/saarthi-golden-path.ts`](scripts/saarthi-golden-path.ts) runs this exact flow without Docker, Supabase or AI keys:

```text
Hinglish voice note / message
  "2 kg kanda lasun masala aur 1 mango pickle bhej do, Kothrud 411038, COD"
        |
        v
1. Understand   language hi-Latn, pincode 411038, COD, confidence 0.91
2. Quote        taxable Rs 1,050.00 + GST Rs 52.50 + shipping Rs 50.00 = Rs 1,152.50
3. Collect      upi://pay?pa=godavari%40okaxis&am=1152.50&cu=INR&tr=ORD-1042
4. Reconcile    payment matched to ORD-1042 (exact_order_id)
5. Bill         GST invoice SRT/26-27/0012 (CGST Rs 26.25 + SGST Rs 26.25)
6. Protect      COD risk 50 / medium -> send confirmation before dispatch
7. Approve      12.15% discount exceeds 10% policy -> owner approval required
8. Brief        8 PM owner brief: orders, cash, pending, RTO risk, approvals
```

### System architecture

```mermaid
flowchart TB
  subgraph Channels["Customer channels"]
    WA["WhatsApp<br/>WAHA or Cloud API"]
    WEB["Web UI / REST / MCP clients"]
  end

  subgraph App["Next.js 16 App Router"]
    UI["Tenant UI and Platform Admin"]
    API["REST API /api/v1"]
    MCP["MCP server /api/mcp"]
    HOOK["Webhooks (HMAC + idempotency)"]
  end

  subgraph Workers["Workers and event log"]
    EV["event_log queue"]
    AG["Agent runtime + RAG + budgets"]
    CRON["Crons: follow-ups, briefs, cleanup"]
  end

  subgraph India["India layer"]
    LIB["lib/india deterministic modules"]
    TOOLS["11 India MCP tools"]
  end

  subgraph Data["Supabase"]
    DB["Postgres + RLS<br/>core CRM + 9 india_* tables"]
    AUTH["Auth + Realtime + Storage"]
  end

  WA --> HOOK --> EV --> AG
  AG --> TOOLS --> LIB
  AG --> WA
  WEB --> UI --> API --> DB
  WEB --> MCP --> DB
  MCP --> TOOLS
  AG --> DB
  CRON --> DB
  DB --> AUTH
```

The full platform architecture is described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The India layer design is in [docs/INDIA-LAYER.md](docs/INDIA-LAYER.md).

---

## The India layer

`lib/india/` is a pure, deterministic TypeScript library with no third-party runtime dependencies. It is the single source of truth for Indian money, tax, payment, language and delivery rules.

### Core modules

| Module | Responsibility |
|---|---|
| [`gstin.ts`](lib/india/gstin.ts) | Offline GSTIN validation: 15-character format, state code and state name, embedded PAN, entity code, mod-36 checksum. |
| [`gst.ts`](lib/india/gst.ts) | HSN/SAC validation, indicative GST slab hints, exclusive and inclusive GST math in integer paise, CGST/SGST for intra-state and IGST for inter-state supply, financial-year invoice numbering, GST invoice builder and a print-ready HTML renderer. |
| [`upi.ts`](lib/india/upi.ts) | VPA validation, `upi://pay` deep-link builder, deterministic payment-to-order matching, provider payload normaliser. |
| [`language.ts`](lib/india/language.ts) | Devanagari, Hinglish and English detection; reply templates; Hinglish order-intent parser; provider-agnostic voice-note handler with injectable transcription. |
| [`cod.ts`](lib/india/cod.ts) | RTO risk scoring (0 to 100) and the COD next-action state machine (confirm, remind, hold, dispatch, NDR reschedule, escalate, reorder nudge). |
| [`playbooks.ts`](lib/india/playbooks.ts) | Six India SMB playbooks and `SAARTHI_AGENT_INSTRUCTIONS`. |
| [`approvals.ts`](lib/india/approvals.ts) | Approval policy for discounts, refunds, unmatched payments, GST exceptions and cancellations; 8 PM owner brief builder and renderer. |

### Eleven live MCP tools

Every tool is registered in the MCP runtime and catalog, requires the `agent` role and `mcp:read` scope, and returns structured results. Tools are deterministic and read-only today; persistence-backed write variants are the next step.

| Tool | What it does |
|---|---|
| `india_validate_gstin` | Validate a GSTIN offline and return state, PAN and checksum details. |
| `india_validate_hsn` | Validate an HSN/SAC code and return an indicative GST slab hint. |
| `india_calculate_gst` | Compute taxable value, CGST, SGST, IGST and total in integer paise. |
| `india_build_upi_link` | Build a `upi://pay` deep link with payee, amount, note and order reference. |
| `india_match_upi_payment` | Match a payment event to open orders (exact order id, exact reference, unique amount) or route ambiguous cases to the owner. |
| `india_assess_cod_risk` | Score COD RTO risk from payment method, order value, confirmation state and pincode tier. |
| `india_next_cod_action` | Return the next COD or NDR action from the shipment state machine. |
| `india_evaluate_approval` | Check whether a discount, refund, unmatched payment, GST exception or cancellation needs owner approval. |
| `india_build_owner_brief` | Assemble the 8 PM owner brief and a ready-to-send WhatsApp message. |
| `india_parse_order_message` | Parse a Hinglish, Hindi or English message or voice transcript into structured order intent against a catalog. |
| `india_build_gst_invoice` | Validate GSTIN/HSN and build a complete GST invoice with line-level CGST/SGST or IGST. Returns validation errors instead of inventing tax numbers. |

### Design rules that keep the agent honest

- **No model arithmetic.** Money, tax, discounts, payment matching and RTO decisions are computed in code. The model receives structured tool results.
- **Integer paise only.** Every amount is stored and computed in minor units; rates and thresholds use basis points (`1000` = 10%).
- **Ambiguity goes to a human.** Two orders with the same amount and no matching reference are never guessed. They become an approval request.
- **Fail closed.** Invalid GSTIN, invalid HSN, mismatched state codes or missing pincode serviceability produce explicit errors, not plausible-looking output.
- **Voice is an adapter, not a lock-in.** The voice-note handler accepts any transcriber function, so a provider can be swapped without touching the parser.

### Six SMB playbooks

D2C and social sellers, kirana and wholesale, restaurants and tiffin, clinics and wellness, home services and real estate, auto workshops. Each playbook defines pipeline stages, automations and agent knowledge hints. Seeding them into onboarding is a next step; the data and `SAARTHI_AGENT_INSTRUCTIONS` are ready in `lib/india/playbooks.ts`.

---

## Persistence and multi-tenancy

The India schema is added as a versioned Supabase migration and mirrored idempotently at the end of `supabase/baseline.sql` for fresh self-host installs.

`supabase/migrations/20261223100000_9900_saarthi_india_layer.sql` creates nine org-scoped tables:

| Table | Purpose |
|---|---|
| `india_business_profiles` | One GST/business profile per organization: legal name, GSTIN, state code, UPI VPA, invoice prefix, default GST rate, discount approval threshold. |
| `india_catalog_items` | SKU, name, spoken aliases, HSN/SAC, GST rate, price in paise, unit, active flag. |
| `india_orders` | Order header: customer, shipping pincode/state, language, payment method, status, subtotal, discount, taxable, CGST, SGST, IGST, shipping, grand total, paid amount, parsed intent, COD attempts, RTO score and level. |
| `india_order_items` | Line items with HSN, quantity, price, discount, GST rate, tax and line totals. |
| `india_invoices` | GST invoice number, date, seller/buyer snapshots, supply type, place of supply, totals, status and printable HTML. |
| `india_upi_payments` | UPI payment events with VPA, amount, reference, UTR, provider, status, match confidence and raw payload. |
| `india_shipments` | Courier, tracking number, pincode, payment method, COD amount, status, NDR attempts and reason, RTO score, dispatch and delivery timestamps. |
| `india_approval_requests` | Owner approval tickets for discounts, refunds, unmatched payments, GST exceptions and cancellations, with decision metadata. |
| `india_audit_events` | Append-only trail: actor, action, entity, JSON detail, timestamp. |

**Security model**

- Every table carries `organization_id uuid not null references public.organizations(id) on delete cascade`.
- RLS is enabled on all nine tables. A permissive `tenant_isolation_<table>_all` policy restricts rows to `public.fn_user_org_ids()` (or platform admins via `fn_is_platform_admin_full()`).
- Restrictive per-command role policies use `fn_role_at_least(organization_id, '<role>')`: `admin` for business-profile writes and approval decisions; `agent` for catalog, order, item, invoice, UPI payment, shipment, approval-request inserts and audit inserts.
- `india_audit_events` is append-only for authenticated sessions: select and insert only, no update or delete grants or policies.
- Child tables use composite `(organization_id, parent_id)` foreign keys so a row cannot attach to another tenant's order or catalog item.
- Seven tables with `updated_at` use the existing `public.fn_set_updated_at()` trigger.
- Static tests in [`tests/unit/saarthi-india-layer-persistence.test.ts`](tests/unit/saarthi-india-layer-persistence.test.ts) assert the migration manifest, table list, RLS policies, grants, role gates, triggers and the exact baseline mirror.

> [!WARNING]
> Docker and Postgres were not available in the authoring environment, so the migration was verified statically and not yet applied to a live database. Applying it and registering the nine tables in `tests/invariants/` are explicit follow-ups.

---

## Impact and business case

### Before and after (30-day pilot targets)

The pilot profile is **Godavari Masale & Pickles, Pune**: 450 orders per month, 90% on WhatsApp, 70% cash on delivery. All after-column numbers are targets, not measured results.

| Metric | Before | After (target) |
|---|---|---|
| First reply | 2 to 4 hours | under 30 seconds, 24x7 |
| Orders captured | lost while waiting | +15% to +20% |
| Owner admin time | 5 hours per day | about 45 minutes per day |
| UPI matching | manual reconciliation | about 90% auto-matched |
| GST invoices | manual in Excel | 100% auto-generated |
| COD returns | 37.5% industry RTO | target under 15% |

### Market and unit economics

| Signal | Number | Source |
|---|---|---|
| MSME registrations | 10.4 crore | Udyam + UAP dashboard, Dec 2026 |
| WhatsApp users in India | 500M+ | Meta / Kantar, 2025 |
| Online adults chatting with businesses weekly | 91% | Meta / Kantar, 2025 |
| Active GST registrations | 1.71 crore | GSTN, Nov 2026 |
| UPI payments per month | 24.7 billion, about 15.5 billion person-to-merchant | NPCI, Nov 2026 |
| Unincorporated businesses accepting digital payments | about 80% of 9.47 crore | NSO QBUSE, Jul to Sep 2026 |
| WhatsApp utility message vs marketing message | Rs 0.115 vs Rs 0.8631 | WhatsApp rate card in the team brief |
| Pricing | Rs 999 per business per month | SAARTHI thesis |
| Market math | 1% of 1.71 crore businesses x Rs 999/month = about Rs 205 crore ARR | illustrative calculation |

**Go to market:** a 30-day pilot with 10 WhatsApp-first D2C and food brands in Mumbai and Pune, then expansion to B2B manufacturers. Payments settle directly to the business's own UPI ID; SAARTHI never holds customer funds.

---

## Try it in five minutes

No Docker, Supabase project, `.env` or AI keys are needed to run the India layer, its tests and the golden path. Requirements: Node.js 22+ and pnpm 9+.

```bash
git clone https://github.com/Team-Chappal/saarthi.git
cd saarthi
pnpm install

# One Hinglish order through the full India layer, with a printable GST invoice artifact
pnpm tsx scripts/saarthi-golden-path.ts

# India library (22 tests) + MCP tools (4 tests) + persistence schema (8 tests)
pnpm vitest run lib/india/india.test.ts lib/mcp/tools/india.test.ts tests/unit/saarthi-india-layer-persistence.test.ts
```

Expected golden-path highlights:

```text
1. "2 kg kanda lasun masala ... Kothrud 411038, COD"
   -> language hi-Latn, pincode 411038, paymentPreference cod
2. Quote: taxable Rs 1,050.00 + GST Rs 52.50 + shipping Rs 50.00 = Rs 1,152.50
4. Payment matched -> ORD-1042 (exact_order_id)
5. GST invoice SRT/26-27/0012: CGST Rs 26.25, SGST Rs 26.25, total Rs 1,152.50
6. COD risk: score 50 (medium) -> next action: send_confirmation
7. Exception check (12% discount): requiresApprove=true
8. SAARTHI daily owner brief ...
```

The printable invoice HTML is written to `../SAARTHI-decks/demo-artifacts/godavari-gst-invoice.html` when the repository sits in the submission workspace; elsewhere the path resolves relative to the working directory.

For full-stack setup (Supabase, WhatsApp, AI keys), see [docs/SETUP.md](docs/SETUP.md). For the evaluator walkthrough, see [docs/SUBMISSION.md](docs/SUBMISSION.md).

---

## Run the full platform

The base platform is a complete self-hosted, multi-tenant CRM for conversation-led businesses.

| Capability | Details |
|---|---|
| **AI agents** | Per-tenant RAG agents (pgvector), tool use through MCP, sentiment analysis, audited AI-to-human handoff, per-org AI budgets, self-improvement from resolved conversations. |
| **WhatsApp** | WAHA (multi-number, pacing, media, STOP detection) or the official WhatsApp Business Cloud API. |
| **CRM and pipelines** | Shared inbox, kanban, contacts, pipelines, tasks, agenda, follow-ups, automations, webhooks and per-pipeline vocabulary. |
| **MCP server** | Built-in Streamable HTTP endpoint at `/api/mcp` with scoped tokens, per-agent grants and rate limits. |
| **Governance** | Multi-tenant Postgres RLS, role-based access, audit log, spending caps, approval queues. |
| **Self-hosting** | Docker Compose stacks, Supabase options, Caddy/Traefik/Cloudflare modes and `vps-setup-kit/` scripts for install, update, backup, restore and healthcheck. |

### Stack

| Layer | Technology |
|---|---|
| App | Next.js 16 (App Router, Turbopack), React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui |
| Data | Supabase Postgres + Auth + Realtime + Storage, Row-Level Security, pgvector |
| AI | Vercel AI SDK 7 with Anthropic, OpenAI and Google providers |
| MCP | `@modelcontextprotocol/sdk`, built-in `/api/mcp` Streamable HTTP server |
| Channels | WAHA and WhatsApp Cloud API adapters under `lib/channels/` |
| Validation and tooling | Zod 4, Vitest 4, Playwright, pnpm 9, Node 22+ |

```bash
cp .env.example .env    # Supabase, WhatsApp channel, AI provider keys
pnpm dev                # Next.js development server
```

> [!NOTE]
> The full-stack app requires Docker (or Supabase cloud), WhatsApp credentials and AI provider keys. In the authoring environment Docker was not installed and no `.env` was configured, so database invariants and Playwright E2E suites were not run locally. See [docs/TESTING.md](docs/TESTING.md) for what each suite proves and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the VPS and Vercel paths.

---

## Repository map

```text
saarthi/
├── app/                          Next.js App Router: pages, API routes, tenant UI, platform admin
├── components/                   Shared React UI: inbox, kanban, shell, branding, settings
├── lib/
│   ├── india/                    India layer: GSTIN, GST/HSN, UPI, language, COD, playbooks, approvals
│   ├── mcp/tools/india.ts        Eleven deterministic India MCP tools
│   ├── mcp/tools/catalogo/       Tool catalog presentation and package placement
│   ├── agent-engine/             Agent runtime, RAG, guardrails, budgets
│   ├── channels/, waha/          WhatsApp channel abstraction and adapters
│   └── branding/                 Runtime white-label resolution and SAARTHI default mark
├── scripts/
│   └── saarthi-golden-path.ts    End-to-end India layer demo without Docker or keys
├── supabase/
│   ├── migrations/               Versioned migrations, including the India layer (9900)
│   └── baseline.sql              Fresh-install schema, with the India mirror appended
├── demo-film/                    Source, treatment, credits and build script for the 2:53 film
├── docs/                         Documentation set and the live showcase (docs/index.html)
│   ├── demo/                     Film MP4, GIF preview, poster, subtitles, stills
│   └── assets/                   Logo
├── tests/                        Unit, invariant, E2E and journey suites
├── vps-setup-kit/                Self-host install, update, backup and healthcheck scripts
└── workers/                      Event-log drain, agent worker and scheduled crons
```

---

## Documentation

| Document | Read it for |
|---|---|
| [docs/SUBMISSION.md](docs/SUBMISSION.md) | Hackathon package: form fields, Round 2 requirement mapping, evaluator quickstart, rubric mapping, checklist |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the app, database, agent engine, channels, workers, MCP and India layer fit together |
| [docs/INDIA-LAYER.md](docs/INDIA-LAYER.md) | India layer modules, rules, tools, schema, examples, test matrix and current boundaries |
| [docs/API-MCP.md](docs/API-MCP.md) | REST conventions, MCP setup, the 11 India tools and how an agent calls them |
| [docs/SETUP.md](docs/SETUP.md) | Local setup for the no-Docker demo and the full-stack app |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Live showcase on GitHub Pages, Vercel notes, VPS self-hosting and post-deploy checks |
| [docs/TESTING.md](docs/TESTING.md) | Test layers, commands, verification status and environment limits |
| [docs/BRANDING.md](docs/BRANDING.md) | SAARTHI brand defaults, palette, white-label resolution and developer rules |
| [docs/README.md](docs/README.md) | Documentation index and reading paths by role |
| [demo-film/README.md](demo-film/README.md) | Film deliverables, source map and one-command rebuild |

---

## Roadmap

**Done in this build**

- [x] Deterministic India library: GSTIN, HSN/GST math and invoice builder, UPI link and matching, Hinglish/voice parsing, COD/RTO state machine, six playbooks, approvals and 8 PM brief.
- [x] Eleven India MCP tools registered in the MCP runtime and catalog, with tests.
- [x] Nine-table Supabase migration with tenant RLS and role policies, baseline mirror and static tests.
- [x] Golden-path demo script and printable GST invoice artifact.
- [x] 2:53 story film with source, treatment, captions, poster and rebuild script.
- [x] Live GitHub Pages showcase, submission package and full documentation set.

**Next 30 to 60 days**

- [ ] Apply the India migration to a live Supabase/Postgres instance and register the nine tables in `tests/invariants/`.
- [ ] Wire runtime queries and persistence-backed write MCP tools to the India tables.
- [ ] India UI screens for the approval queue, UPI payments, GST invoices and owner brief, plus English/Hinglish localisation of the inherited UI.
- [ ] Live wiring: WhatsApp Cloud API sending, UPI webhook to order matching, GST invoice delivery, courier and NDR events.
- [ ] Seed the six playbooks and `SAARTHI_AGENT_INSTRUCTIONS` into onboarding and agent creation.
- [ ] 30-day design-partner pilot with 10 D2C and food brands in Mumbai and Pune.

---

## Hackathon context: UNTHOUGHT 2026

**Round 2 - Intelligence in Action (Buildathon)** asks confirmed teams to submit a new or improved **working project that demonstrates meaningful AI implementation**, with a project title, a GitHub repository URL and an implementation demonstration video URL. Live deployment is optional.

| Round 2 requirement | Where SAARTHI satisfies it |
|---|---|
| Working project with meaningful AI | Agent loop with 11 deterministic tools, structured order intent, guardrails, human approvals and audit; runnable golden path in this repo. |
| Project title | **SAARTHI - WhatsApp Order-to-Cash AI Agent for Indian SMBs** |
| GitHub repository URL | <https://github.com/Team-Chappal/saarthi> |
| Implementation demonstration video URL | <https://team-chappal.github.io/saarthi/demo/saarthi-demo.mp4> (2:53 English story film; also attached to [release v0.2.0](https://github.com/Team-Chappal/saarthi/releases/tag/v0.2.0)) |
| Live deployment URL (optional) | <https://team-chappal.github.io/saarthi/> |
| Track fit | **Agentic AI for Business**: customer operations, business workflows, intelligent automation and decision support. |

Full form-ready text, project description, demo script and rubric mapping: [docs/SUBMISSION.md](docs/SUBMISSION.md).

**Team SAARTHI** - UNTHOUGHT 2026 - Track 01: Agentic AI for Business.

---

## Verification

Verified on the pushed repository (2026-12-23):

| Check | Result |
|---|---|
| Golden-path script (`pnpm tsx scripts/saarthi-golden-path.ts`) | Passes; writes printable GST invoice HTML |
| India library tests (`lib/india/india.test.ts`) | 22 passing |
| India MCP tool tests (`lib/mcp/tools/india.test.ts`) | 4 passing |
| India persistence schema tests (`tests/unit/saarthi-india-layer-persistence.test.ts`) | 8 passing |
| Targeted branding and core unit files | 121 passing across 9 files |
| Film render and master | 4,158 frames, 2:53, -14.0 LUFS, true peak -1.6 dBFS, no black frames |
| Live showcase and video URLs | HTTP 200; video `video/mp4`, 23.7 MB |
| Database and E2E suites (`pnpm test:db`, `pnpm test:e2e`) | Not run in the authoring environment (no Docker, no `.env`) |

> [!TIP]
> Re-run the three core commands from [Try it in five minutes](#try-it-in-five-minutes) on any commit to reproduce the India-layer verification locally.

---

<div align="center">
<sub>MIT licensed. See <a href="LICENSE">LICENSE</a>. Film fonts, voice engine, music and data sources are listed in <a href="demo-film/CREDITS">demo-film/CREDITS</a>. Built for UNTHOUGHT 2026.</sub>
</div>
