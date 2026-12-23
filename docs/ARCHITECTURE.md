# Architecture

SAARTHI is a self-hosted, multi-tenant Next.js application backed by Supabase Postgres, background workers and an event-log queue. AI agents operate WhatsApp sales and support with real tools, and an India layer adds deterministic order-to-cash logic on top.

This document describes the architecture as implemented in this repository. Where a layer is designed but not yet wired into runtime paths, it is marked as a boundary.

## Design principles

1. **The model orchestrates; deterministic code decides.** Prices, tax, discounts, payment matching, RTO risk and approval policy are computed in code. Agents call tools and receive structured results.
2. **Tenant isolation is enforced by the database.** Every tenant table has `organization_id` and Postgres RLS keyed on `fn_user_org_ids()`. Service-role code still filters by an organization resolved from a trusted source.
3. **Mutations are auditable.** User-facing mutations call `audit()`; agent actions, owner approvals and India audit events are timestamped.
4. **Humans own exceptions.** Discounts above policy, refunds, unmatched payments, GST exceptions and cancellations route to the owner.
5. **Money is integer paise.** India amounts use `*_minor` integer columns and basis points (`*_bps`) for rates and thresholds.
6. **Idempotent ingestion.** Webhooks and event-log workers process messages idempotently; database triggers never make HTTP calls.

## System context

```mermaid
flowchart LR
  CUSTOMER["Customer on WhatsApp"] -->|"text, voice, media"| CH["WAHA or WhatsApp Cloud API"]
  CH -->|"webhook"| APP["SAARTHI app<br/>Next.js 16"]
  OWNER["Owner and team"] -->|"browser"| APP
  EXT["External AI agent<br/>or automation"] -->|"MCP over HTTP"| APP
  APP -->|"SQL + RLS"| DB[("Supabase Postgres<br/>+ Auth + Storage")]
  APP -->|"enqueue"| LOG[("event_log")]
  WORKERS["Workers and crons"] -->|"drain"| LOG
  WORKERS -->|"agent turn, tools"| APP
  APP -->|"messages and templates"| CH
  APP -->|"errors and traces"| SENTRY["Sentry"]
```

## Application layers

| Layer | Locations | Responsibility |
|---|---|---|
| **App Router UI** | `app/`, `components/` | Tenant workspace (`app/app/`), platform admin (`app/admin/`), onboarding, auth screens, shared shell and inbox components. Server Components by default; client components only for browser state. |
| **API routes** | `app/api/v1/`, `app/api/mcp/`, `app/api/webhooks/` | REST endpoints, MCP Streamable HTTP endpoint, webhook receivers with HMAC and idempotency. |
| **Edge proxy** | `proxy.ts` | Session handling, request id injection and path routing before route handlers. |
| **Auth and authorization** | `lib/auth/`, guards in route handlers | Supabase Auth through `@supabase/ssr` with `SameSite=Strict` cookies; server-side `getUser()`; `requireRole()` and platform admin checks; optional TOTP MFA. |
| **Domain modules** | `lib/` | CRM, inbox, pipelines, automation, finance, LGPD utilities, branding and the India layer under `lib/india/`. |
| **Agent runtime** | `lib/agent-engine/`, `lib/ai/` | Agent turn orchestration, RAG with pgvector, tool calls through MCP, guardrails, budgets, sentiment and audited handoff. |
| **Channels** | `lib/channels/`, `lib/waha/` | Channel abstraction with WAHA and WhatsApp Business Cloud API adapters, media handling and STOP detection. |
| **MCP** | `lib/mcp/`, `app/api/mcp/` | Built-in MCP server with scoped bearer tokens, per-agent tool grants, read/write scopes and rate limits. |
| **Workers** | `workers/` | Event-log drain, agent worker, follow-up and budget crons, cleanup. |
| **Database** | `supabase/migrations/`, `supabase/baseline.sql` | Versioned schema; `baseline.sql` is applied by fresh self-host installs and carries an idempotent mirror of each migration, including the India layer. |
| **Observability** | `lib/audit/`, structured logger, Sentry | Append-only audit log, request-scoped logs and PII-scrubbed error reporting. |
| **Branding** | `lib/branding/`, `components/branding/` | Runtime white-label resolution with `SAARTHI` as the product default. See [BRANDING.md](BRANDING.md). |

## Primary request flows

### Authenticated tenant route

```text
request
  -> proxy.ts (request id, session)
  -> Zod validation of input
  -> requireRole() or guard
  -> organization_id from session, JWT or path token (never the request body)
  -> query through RLS (or service role with explicit organization filter)
  -> audit() on mutations
  -> ok() / fail() response with X-Request-Id
```

### Inbound WhatsApp message and agent turn

```mermaid
sequenceDiagram
  autonumber
  participant WA as WhatsApp / WAHA
  participant HOOK as Webhook route
  participant LOG as event_log
  participant W as Agent worker
  participant AG as Agent runtime
  participant TOOL as India MCP tools
  participant DB as Postgres (RLS)
  participant CH as Channel adapter

  WA->>HOOK: Inbound message (HMAC signed)
  HOOK->>LOG: Append idempotent event
  W->>LOG: Drain pending event
  W->>AG: runAgentTurn(org, conversation, message)
  AG->>DB: Load context, RAG chunks, policy and budgets
  AG->>TOOL: Call deterministic tool (GST, UPI, COD, approval, brief)
  TOOL-->>AG: Structured JSON result
  AG->>DB: Persist messages, tool calls, budget and audit entries
  AG->>CH: Send reply or template
  CH->>WA: WhatsApp API call
  Note over AG,CH: Handoff to a human when sentiment, policy or confidence requires it
```

### Golden-path order flow (India layer)

The order-to-cash path is implemented as deterministic functions in `lib/india/` and exposed as MCP tools. Today it runs end to end through `scripts/saarthi-golden-path.ts` and unit tests; wiring persistence and channel delivery into the app runtime is the next step.

```mermaid
sequenceDiagram
  autonumber
  participant C as Customer
  participant A as SAARTHI agent
  participant T as India MCP tools
  participant O as Owner

  C->>A: Hinglish voice note or message
  A->>T: india_parse_order_message(text, catalog)
  T-->>A: items, quantity, pincode, payment preference, language
  A->>T: india_calculate_gst + india_validate_hsn + india_validate_gstin
  T-->>A: quote in paise (taxable, CGST/SGST or IGST, total)
  A->>T: india_build_upi_link(payee, amount, reference)
  T-->>A: upi://pay deep link
  C->>A: Pays via UPI
  A->>T: india_match_upi_payment(event, open orders)
  T-->>A: matched order or ambiguous/unmatched result
  A->>T: india_build_gst_invoice(invoice context)
  T-->>A: validated invoice or explicit errors
  A->>T: india_assess_cod_risk + india_next_cod_action
  T-->>A: risk level and next action (confirm, hold, dispatch, NDR)
  A->>T: india_evaluate_approval(discount, refund, unmatched payment)
  T-->>A: approval required or within policy
  A->>O: Approval request on WhatsApp
  O->>A: Approve or reject
  A->>T: india_build_owner_brief(day data)
  T-->>A: structured brief and ready WhatsApp message
  A->>O: 8 PM owner brief
```

## India layer architecture

The India layer keeps every rule outside the model so the agent cannot invent prices, tax or payment matches.

| Component | Files | Depends on | Role |
|---|---|---|---|
| Domain library | `lib/india/*.ts` | Nothing (pure TypeScript) | GSTIN, HSN/GST math, invoice builder and HTML renderer, UPI matching, language and intent parsing, COD/RTO rules, playbooks, approvals, owner brief |
| MCP tools | `lib/mcp/tools/india.ts` | Domain library, Zod, tool registry | Eleven read-only tools with input schemas, `requiresRole: "agent"` and `requiresScope: "mcp:read"` |
| Tool catalog | `lib/mcp/tools/catalogo/india.ts` | Catalog registry | Presentation metadata and package placement (`organizar`) for onboarding and UI |
| Persistence schema | `supabase/migrations/20261223100000_9900_saarthi_india_layer.sql`, `supabase/baseline.sql` | Core `organizations` and helper functions | Nine tenant-scoped `india_*` tables, RLS, role policies, triggers and audit events |
| Golden path | `scripts/saarthi-golden-path.ts` | Domain library | Runnable demonstration of the full order flow without infrastructure |
| Tests | `lib/india/india.test.ts`, `lib/mcp/tools/india.test.ts`, `tests/unit/saarthi-india-layer-persistence.test.ts` | Vitest | 22 library tests, 4 tool tests, 8 schema static tests |

### Tool placement constraint

The repository enforces a per-agent tool budget in `tests/unit/capacidades-padrao-do-onboarding.test.ts`. Adding India tools to the `vender` package exceeded that budget (expected 33 to be less than or equal to 31), so all India tools live in the `organizar` package. New India tools must keep that gate green.

### Data model

The nine India tables follow the repository convention: `id uuid primary key`, `organization_id uuid not null references public.organizations(id) on delete cascade`, timestamps, explicit checks and tenant-scoped indexes.

- **Profiles and catalog:** `india_business_profiles` (one row per organization), `india_catalog_items` (unique `(organization_id, sku)` and `(organization_id, id)` for composite foreign keys).
- **Orders and items:** `india_orders` (unique `(organization_id, order_number)`, money in paise, language and status checks, parsed intent JSON, COD attempts, RTO score and level) and `india_order_items`.
- **Billing and payments:** `india_invoices` (unique `(organization_id, invoice_number)`), `india_upi_payments` (UTR unique per organization when present, match confidence and reason, raw event).
- **Fulfilment and control:** `india_shipments` (courier, AWB, COD amount, NDR attempts and reason, RTO score), `india_approval_requests`, `india_audit_events`.

Details, column notes and policy names are in [INDIA-LAYER.md](INDIA-LAYER.md#persistence-schema).

## Security model

| Control | Implementation |
|---|---|
| Tenant isolation | RLS on all tenant tables with `tenant_isolation_<table>_all` limited to `public.fn_user_org_ids()` or platform admins. |
| Role-based writes | RESTRICTIVE per-command policies call `fn_role_at_least(organization_id, '<role>')`. India tables use `admin` for business profile and approval decisions and `agent` for operational writes. |
| Trusted organization id | Resolved from session, JWT, webhook secret or path token; never accepted from request bodies. |
| Input validation | Zod at every external boundary, including MCP tool input schemas. |
| Append-only audit | `india_audit_events` grants select and insert only to authenticated sessions; update and delete are reserved for service role and retention. |
| Secrets | Environment variables only, never logged; file and CRM outputs are sanitised. |
| Webhooks | HMAC signature plus path token; replay and duplicate delivery handled through idempotent event rows. |
| Support access | `fn_aplicar_travas_de_suporte()` applies read-only support locks; the India migration re-runs it after creating tables. |

## Money, dates and API conventions

- India amounts are integer paise (`*_minor`) with `currency = "INR"` implied. The base platform uses `_cents` with explicit currency.
- Rates and thresholds are basis points (`10000 = 100%`).
- Dates and timestamps are ISO-8601 UTC; invoice dates are ISO dates.
- REST JSON uses snake_case. Responses use `ok()` and `fail()` from `lib/api/wrappers.ts`; error codes live in `lib/api/errors.ts`.
- Every response carries `X-Request-Id` matching logs and audit entries.

## Deployment topology

| Target | What runs there | Status |
|---|---|---|
| GitHub Pages (`/docs`) | Live showcase with embedded film, architecture, walkthrough and links | Live at <https://team-chappal.github.io/saarthi/> |
| Vercel (or any Node host) | The Next.js app with Supabase and provider credentials | Supported by the codebase; requires environment variables and a Supabase project. Not deployed in this submission. |
| Single VPS with Docker | App, workers, WAHA, optional Supabase, Caddy/Traefik/Cloudflare ingress | Supported by `vps-setup-kit/` and Docker Compose files. See [DEPLOYMENT.md](DEPLOYMENT.md). |

## Design decisions and trade-offs

| Decision | Why | Cost or limitation |
|---|---|---|
| Deterministic India library separate from the agent | Removes arithmetic and tax hallucination; testable without infrastructure | Runtime must pass structured inputs; model cannot improvise beyond policy |
| Eleven read-only MCP tools today | Proves tool contracts and agent capability without risking unverified writes | Write-back tools and persistence wiring remain next steps |
| Tenant RLS with restrictive role policies | Defence in depth; a bug in a query filter cannot leak across organizations | Requires careful policy maintenance and invariant tests |
| Composite tenant foreign keys on child tables | Prevents attaching a child row to another tenant's parent | Slightly more verbose schema |
| India audit log separate from platform `api_audit_log` | Platform log serves API auditing; India layer needs order, payment and approval events | Two audit destinations to reason about |
| Event-log queue instead of an external broker | No extra infrastructure for self-hosted SMB deployments | Throughput bounded by workers and database; suitable for SMB volumes |
| Self-hosted First, no customer funds held | SMB owns data and receives UPI settlements directly | SMB or reseller operates the deployment |

## Known boundaries

- Runtime queries and write-back tools for the nine India tables are not implemented yet. The migration is verified statically; Docker and Postgres were unavailable in the authoring environment.
- The inherited interface is largely Portuguese; English/Hinglish localisation and dedicated India screens (approvals, payments, invoices, owner brief) are pending.
- Live UPI webhook ingestion, GST invoice delivery on WhatsApp and courier/NDR event ingestion are pending.
- Playbooks and `SAARTHI_AGENT_INSTRUCTIONS` are defined but not yet seeded into onboarding or agent creation.
- India tables are not yet registered in `tests/invariants/`, which covers the core platform tables.

The boundaries and next steps in [INDIA-LAYER.md](INDIA-LAYER.md#boundaries-and-next-steps) track these items.
