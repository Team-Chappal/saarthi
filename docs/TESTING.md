# Testing and verification

SAARTHI uses four test layers plus dedicated checks for the India layer, the persistence schema and the demo film. This document lists the commands, what each suite proves, what was verified in the authoring environment and how to add tests.

## Commands

```bash
pnpm lint            # ESLint (flat config)
pnpm typecheck       # TypeScript strict check, including tests
pnpm test:unit       # Vitest unit suite (excludes database, E2E and journeys)
pnpm test:db         # Database invariants and baseline gate (requires Docker)
pnpm test:e2e        # Playwright E2E (requires built app and seeded database)
pnpm test:journeys   # Channel journeys (Playwright, separate config)
pnpm test:shell      # Self-host kit shell tests (bash)
pnpm gov:verify      # Typecheck, lint, channel and role lints, unit tests
```

Targeted commands:

```bash
pnpm tsx scripts/saarthi-golden-path.ts
pnpm vitest run lib/india/india.test.ts lib/mcp/tools/india.test.ts tests/unit/saarthi-india-layer-persistence.test.ts
pnpm vitest run path/to/file.test.ts
pnpm vitest run -t "case name"
```

On a memory-constrained machine, set `NODE_OPTIONS=--max-old-space-size=6144` and `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` before running Vitest. Run one heavy suite at a time.

## Test layers

| Layer | Location | What it proves | Requirements |
|---|---|---|---|
| Unit | `tests/unit/**` and `*.test.ts(x)` next to code | Pure logic, components, helpers, branding guards, India library, MCP tool handlers, schema static checks | Node and pnpm only |
| Invariants | `tests/invariants/**` | RLS and cross-tenant isolation, RBAC, governance, baseline gate | Docker and Postgres |
| E2E | `tests/e2e/**` | Real user journeys in Playwright against a seeded app | Built app, seeded database, browser |
| Journeys | `tests/journeys/**` | Channel-level WhatsApp and agent flows | Seeded app and channel harness |
| Shell | `tests/shell/**` | VPS setup kit install, update and backup behaviour | Bash |

## India layer test coverage

### `lib/india/india.test.ts` - 22 tests

- **GSTIN:** valid and invalid formats, state codes, embedded PAN, checksum computation and helpers.
- **HSN and GST:** valid HSN lengths, hints, exclusive and inclusive GST math in paise, intra-state CGST/SGST split, inter-state IGST, financial-year label and invoice numbering.
- **Invoice builder and renderer:** validation failures, intra-state and inter-state invoices, line totals and HTML output including invoice number, GSTIN, item names and formatted totals.
- **UPI:** VPA validation, deep-link construction, matching precedence (`exact_order_id`, `exact_reference`, `unique_amount`, `ambiguous`, `unmatched`), pending and failed payments, provider payload normalisation.
- **Language:** Hindi, Hinglish and English detection; reply templates; Hinglish order-intent parsing with quantities, units, pincode and COD or prepaid preference; voice-note handler with an injected transcriber.
- **COD:** risk scoring, levels and recommended actions; state machine transitions for confirmation, hold, dispatch, NDR reschedule, escalation and reorder nudge.
- **Playbooks:** six playbooks exist, lookup by id works and `SAARTHI_AGENT_INSTRUCTIONS` is populated.
- **Approvals and brief:** discounts above and within policy, refunds, unmatched payments, GST exceptions, cancellations and owner brief totals and message rendering.

### `lib/mcp/tools/india.test.ts` - 4 tests

- India tools register in the expected order and count (11).
- GSTIN validation handler and amount conversion for UPI link.
- Owner brief handler and exception handling.
- Hinglish order parse handler and GST invoice build handler.

### `tests/unit/saarthi-india-layer-persistence.test.ts` - 8 tests

- Migration has a manifest header and is mirrored exactly in `supabase/baseline.sql`.
- Exactly nine `india_*` tables exist and every one has a cascading `organization_id` foreign key.
- RLS is enabled on all nine tables with tenant isolation policies for `authenticated`.
- Grants revoke access from `public`, `anon` and `authenticated` first, grant only required privileges and keep `india_audit_events` append-only.
- Restrictive role policies match the intended model: admin for profile writes and approval decisions, agent for operational writes and approval inserts.
- `updated_at` triggers exist on the seven tables that need them, and no functions or views are created.
- The migration re-applies support locks and reloads the PostgREST schema.
- `docs/INDIA-LAYER.md` documents the schema and the static verification limit.

### Branding and tool-cap guards

The repository includes unit gates that protect branding and agent capabilities:

- `tests/unit/branding.test.ts` checks brand resolution, the closed-host allowlist and the frozen brand literal list.
- `tests/unit/marca-do-produto.test.tsx`, `tests/unit/marca-do-produto-nao-se-edita-no-codigo.test.ts` and `tests/unit/pedido-de-estrela.test.tsx` check the SAARTHI mark, palette and favicon rules.
- `tests/unit/capacidades-padrao-do-onboarding.test.ts` enforces the per-agent tool budget. India tools live in the `organizar` package to stay within the cap.
- `tests/unit/catalogo-tools-leigo-friendly.test.ts` requires catalog entries for every registered tool.

## Verification status

Verified on the pushed commit in the authoring environment (Windows, Node 26, pnpm 9.15.9):

| Check | Result |
|---|---|
| Golden path `pnpm tsx scripts/saarthi-golden-path.ts` | Passes; prints eight stages and writes printable GST invoice HTML |
| `lib/india/india.test.ts` | 22 passing |
| `lib/mcp/tools/india.test.ts` | 4 passing |
| `tests/unit/saarthi-india-layer-persistence.test.ts` | 8 passing |
| Targeted branding and core unit files (9 files including the three above) | 121 passing |
| Demo film | 4,158 frames rendered, 2:53 master, -14.0 LUFS, true peak -1.6 dBFS, no black frames detected |
| Live showcase and video | HTTP 200; video `video/mp4`, 23.7 MB; Pages build `built` |
| `pnpm test:db`, `pnpm test:e2e`, `pnpm test:journeys` | Not run: Docker is not installed and no `.env` is configured |
| Full `pnpm typecheck` | Not completed in the authoring environment: the run exceeded the 15-minute timeout while other jobs were active; no errors were emitted before termination |

> [!IMPORTANT]
> Environment limits are part of the verification record. Docker-dependent suites, live database application of the India migration and full-stack E2E were not executed. Run them in an environment with Docker and credentials before a production rollout.

## Adding tests

- **India rules:** add deterministic unit tests in `lib/india/india.test.ts` (or a focused file) covering happy paths, boundary values and rejection paths. Use synthetic GSTINs, phone numbers and payment references only.
- **MCP tools:** add handler tests in `lib/mcp/tools/india.test.ts` and keep the registered tool list assertion in sync when adding tools.
- **Schema changes:** update the versioned migration, mirror it idempotently in `supabase/baseline.sql`, extend `tests/unit/saarthi-india-layer-persistence.test.ts`, and register tenant tables in `tests/invariants/` once a database is available.
- **UI and branding:** follow existing test patterns next to components; do not hard-code the product name in user-facing UI, read it from branding helpers.
- **Rules for deterministic tests:** no ordering dependencies, no live network calls, no real customer data, and explicit assertions for money, tax and matching logic.

## Film quality checks

The film pipeline in `demo-film/` includes its own verification steps:

```bash
# inside demo-film/
node ../../lemo-opuscar/core/render/readcheck.mjs .          # optional text hold-time check
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate saarthi-demo.mp4
ffmpeg -hide_banner -i saarthi-demo.mp4 -vf "blackdetect=d=0.1:pix_th=0.10" -an -f null -
ffmpeg -hide_banner -nostats -i saarthi-demo.mp4 -filter_complex ebur128=peak=true -f null -
```

The final master was checked for frame count, duration, codecs, loudness, true peak and black frames. Still frames were reviewed at more than 40 timestamps across all 17 scenes for clipping, overlap and missing characters. The local speech-to-text check flagged only expected name and number variants; the narration script and ASR log are in `demo-film/lines.json` and `demo-film/out/asr.log` upstream in the authoring workspace.

## Related documents

- [INDIA-LAYER.md](INDIA-LAYER.md) - rules behind the tests
- [SETUP.md](SETUP.md) - commands and environment
- [SUBMISSION.md](SUBMISSION.md) - verification summary for evaluators
