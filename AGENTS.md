# SAARTHI - repository guide

## Product

SAARTHI is a **WhatsApp-native AI sales and order-to-cash agent for Indian SMBs**, self-hosted and multi-tenant. It combines a CRM and AI-agent platform for WhatsApp with an India-first layer built in this repository: Hinglish and voice order intake, UPI collection and reconciliation, GST invoice generation with GSTIN/HSN validation, COD/NDR/RTO control, six SMB playbooks, owner approvals, an 8 PM owner brief, and eleven deterministic India MCP tools.

Read the flagship overview in [README.md](README.md) and the full documentation index in [docs/README.md](docs/README.md).

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui
- Supabase (Postgres + Auth + Realtime + Storage), Zod, Vercel AI SDK (Anthropic, OpenAI, Google)
- WAHA or WhatsApp Business Cloud API for WhatsApp; Upstash Redis; Sentry
- pnpm 9, Node 22+, Vitest, Playwright

## Repository map

| Path | Contents |
|---|---|
| `app/` | App Router pages, route handlers (`app/api/`), tenant UI (`app/app/`), platform admin (`app/admin/`), server actions |
| `components/` | Shared React components: inbox, kanban, shell, branding, settings |
| `lib/agent-engine/`, `lib/ai/` | Agent runtime, RAG, guardrails, providers, budgets |
| `lib/india/` | India layer modules: GSTIN, GST/HSN and invoice, UPI, language, COD, playbooks, approvals |
| `lib/mcp/tools/india.ts` | Eleven India MCP tools and their Zod schemas |
| `lib/mcp/tools/catalogo/` | MCP catalog presentation and package placement (`organizar`) |
| `lib/branding/` | Runtime brand resolution and the SAARTHI mark |
| `lib/channels/`, `lib/waha/` | Channel abstraction and WhatsApp adapters |
| `lib/mcp/` | Built-in MCP server and tools |
| `workers/` | Event-log workers and crons |
| `scripts/saarthi-golden-path.ts` | Runnable India layer order-to-cash demo |
| `supabase/migrations/` | Versioned migrations, including India layer `9900` |
| `supabase/baseline.sql` | Fresh-install schema with the India mirror appended |
| `demo-film/` | Source, treatment, credits and rebuild script for the 2:53 film |
| `docs/` | Documentation set and live showcase (`docs/index.html`, `docs/demo/`, `docs/assets/`) |
| `vps-setup-kit/` | VPS install, update, backup and healthcheck scripts |
| `tests/` | Unit, invariants (DB), E2E and journeys |

## Commands

```bash
pnpm install
pnpm dev
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:db      # requires Docker
pnpm test:e2e     # requires app and seeded database

# India layer, no Docker or keys required
pnpm tsx scripts/saarthi-golden-path.ts
pnpm vitest run lib/india/india.test.ts lib/mcp/tools/india.test.ts tests/unit/saarthi-india-layer-persistence.test.ts
```

For memory-constrained machines set `NODE_OPTIONS=--max-old-space-size=6144` and `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` before running Vitest.

## Conventions

- Validate all external input with Zod. Resolve `organization_id` from a trusted source (session, JWT, path token), never from the request body.
- Use `requireRole()` and `requirePlatformAdmin` for authorization, and `ok()` and `fail()` wrappers for API responses.
- Mutations call `audit()`. Never log secrets, tokens, phone numbers, emails or personal data.
- Branding resolves at runtime (`lib/branding.ts`); the default name is `SAARTHI`. Never hard-code the product name in user-facing UI. Overrides use `APP_NAME`, `APP_LOGO_URL` and `APP_ACCENT_HEX`, or the branding screens.
- Schema changes use the migration triple: a versioned migration under `supabase/migrations/` with a `-- manifest:` header, a matching idempotent appendix in `supabase/baseline.sql`, and no manual edits to `supabase/migrations/MANIFEST.md`. Tenant tables carry `organization_id`, enable RLS and gate writes by role.
- India money is integer paise (`*_minor`); rates and thresholds use basis points (`*_bps`).
- India tools live in the `organizar` package to stay within the per-agent tool budget checked by `tests/unit/capacidades-padrao-do-onboarding.test.ts`.
- Documentation uses plain punctuation (no em dashes or en dashes) and sentence-case headings. Keep claims traceable to code, tests, a pinned commit or a cited source; label targets as targets.
- Prefer existing patterns in surrounding code; keep files UTF-8 and comments minimal.

## Current boundaries

The India library, 11 MCP tools, persistence schema, golden path, film and documentation are in place. Runtime queries and write-back tools for the nine India tables, dedicated India UI screens, English/Hinglish localisation of the inherited interface, live UPI webhook and WhatsApp delivery, playbook seeding and a 30-day pilot are next steps. See the roadmap in [README.md](README.md#roadmap) and [docs/INDIA-LAYER.md](docs/INDIA-LAYER.md#boundaries-and-next-steps).

## Demo film and live showcase

- Film source: `demo-film/`. Rebuild with `LIB=/c/Users/13725/lemo-opuscar sh build.sh` inside `demo-film/`. The canonical output is `docs/demo/saarthi-demo.mp4`.
- Live showcase: `docs/index.html` deployed by GitHub Pages from `main` and `/docs` at <https://team-chappal.github.io/saarthi/>.
- Keep large outputs out of version control. The duplicate film copy and narration WAVs are not committed; `build.sh` regenerates missing voice files with Kokoro.
