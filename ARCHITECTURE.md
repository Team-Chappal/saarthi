# SAARTHI — Architecture Overview

SAARTHI is a single Next.js application backed by Supabase Postgres, with background workers and an event-log queue. It is designed to be self-hosted per business (or per reseller) and to be operated by AI agents as well as humans.

## Layers

```
┌─────────────────────────────────────────────────────────────┐
│  Next.js 16 App Router (app/)                               │
│  Tenant UI · Platform Admin · REST API /api/v1 · MCP /api/mcp │
└───────────────┬───────────────────────────────┬─────────────┘
                │                               │
        ┌───────▼────────┐              ┌───────▼────────┐
        │  Supabase      │              │  Workers       │
        │  Postgres+RLS  │◄──event_log──│  agent-worker  │
        │  Auth/Realtime │              │  crons         │
        │  Storage       │              └───────┬────────┘
        └───────┬────────┘                      │
                │                       ┌───────▼────────┐
        ┌───────▼────────┐              │  AI agent      │
        │  WhatsApp      │◄────────────►│  engine        │
        │  WAHA / Cloud  │  RAG + tools │  (lib/agent-   │
        │  API           │              │   engine, ai/) │
        └────────────────┘              └────────────────┘
```

- **App (`app/`)**: Server Components by default; `"use client"` only where browser state is needed. Route handlers live in `app/api/`; edge middleware in `proxy.ts` authenticates sessions, injects request IDs and handles path routing.
- **Database (`supabase/`)**: Supabase Postgres with Row-Level Security on every tenant-aware table via `fn_user_org_ids()` / role helpers. Schema is versioned in `supabase/migrations/`; `supabase/baseline.sql` is what fresh self-host installs apply. Service-role queries always filter `organization_id` resolved from a trusted source.
- **Auth**: Supabase Auth via `@supabase/ssr`, `SameSite=Strict` cookies, always `getUser()` on the server. Optional TOTP MFA policies at platform and organization level (`lib/auth/`).
- **Realtime & Storage**: Supabase Realtime (`postgres_changes` for inbox/kanban, broadcast for light signals); private `whatsapp-media` storage bucket with signed URLs.
- **Queues**: lightweight event sourcing — inbound events land in `event_log`; workers drain rows and process idempotently. Database triggers never call HTTP.
- **AI (`lib/agent-engine/`, `lib/ai/`)**: agent turn runtime with per-tenant RAG (pgvector), tool calls (MCP), guardrails, budgets, sentiment and handoff. Vercel AI SDK with Anthropic primary and OpenAI/Google for embeddings/fallback.
- **Channels (`lib/channels/`, `lib/waha/`)**: channel abstraction; WhatsApp through WAHA (multi-number, pacing, media, STOP detection) or the official WhatsApp Cloud API.
- **MCP (`lib/mcp/`, `app/api/mcp/`)**: built-in MCP server lets external agents operate the CRM with scoped Bearer tokens and per-agent tool grants.
- **Workers (`workers/`)**: event-log drain, agent worker, crons for follow-ups, budgets, sync and cleanup.
- **Observability**: Sentry with PII scrubbing; structured logger; append-only audit log (`lib/audit/`).
- **Branding (`lib/branding/`)**: runtime white-label resolution (database → env seed → default `SAARTHI`). See [BRANDING.md](BRANDING.md).
- **Extensibility**: declarative extensions and niche playbooks in `extensoes/` and `lib/`.

## Request flow (authenticated tenant route)

```
request → proxy.ts (request id, session) → Zod validation → requireRole()/guard
        → organization_id from trusted source → query (RLS) → audit() if mutation
        → ok()/fail() response with X-Request-Id
```

## AI turn flow

```
inbound WhatsApp message → webhook (HMAC + idempotency) → event_log → worker
→ runAgentTurn (RAG + tools/MCP) → guardrails → WhatsApp adapter → human handoff if triggered
```

## Money & date conventions

- Money stored in integer minor units (`_cents`) with `currency`; dates ISO-8601 UTC; UUID v4.
- JSON API uses snake_case; wrappers in `lib/api/wrappers.ts`; error codes in `lib/api/errors.ts`.

## India layer

See [INDIA-LAYER.md](INDIA-LAYER.md) for the SAARTHI-specific extension points: Hinglish/voice intake, UPI reconciliation, GST invoicing and validation, COD/RTO flows, India playbooks and owner briefs.
