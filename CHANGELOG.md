# Changelog

All notable changes to SAARTHI are documented here.

## [Unreleased]

- Overhauled the documentation set for UNTHOUGHT 2026 Round 2: flagship `README.md` with logo, badges, GIF preview, film stills, architecture diagram, India layer and tool tables, business case, quickstart, documentation index and verification record; expanded `docs/ARCHITECTURE.md`, `docs/INDIA-LAYER.md`, `docs/API-MCP.md`, `docs/SETUP.md`, `docs/DEPLOYMENT.md`, `docs/TESTING.md`, `docs/BRANDING.md` and `docs/README.md`; rewrote `docs/SUBMISSION.md` against the official Round 2 requirements with final URLs and form-ready text; refreshed `SAARTHI.md`, `VISION.md`, `AGENTS.md` and `demo-film/README.md`.
- Added the live showcase under `docs/` (static site with embedded film, poster, stills, GIF preview, logo and `.nojekyll`) deployed on GitHub Pages at <https://team-chappal.github.io/saarthi/>, and published GitHub release `v0.2.0` with the MP4 and poster attached.
- Moved the demo film inside the repository: final render and share assets in `docs/demo/`, source in `demo-film/`. Removed the duplicate film copy and narration WAVs from version control; `demo-film/build.sh` regenerates missing voice files and writes the final master to `docs/demo/saarthi-demo.mp4`.
- Repository cleanup: removed the legacy upstream `experiments/` directory and an unused still; tracked files are limited to the product, tests, deployment assets, film and documentation.
- Added the golden-path demo script (`scripts/saarthi-golden-path.ts`): one Hinglish order for Godavari Masale & Pickles, Pune through order-intent parsing, GST quote (₹1,152.50), UPI link + payment match, GST invoice `SRT/26-27/0012` + printable HTML artifact, COD risk/next action, owner-approval check and the 8 PM owner brief.
- Added India MCP tool tests (`lib/mcp/tools/india.test.ts`) covering registration of all 11 India tools and their handler paths — 26 India tests in total across `lib/india/india.test.ts` and `lib/mcp/tools/india.test.ts`.
- Added the hackathon submission package (`docs/SUBMISSION.md`): submission snapshot, long/short overview, form-ready fields, demo script, evaluator quickstart with the 11-tool table, rubric mapping and checklist.
- Added the India persistence schema: versioned migration `supabase/migrations/20261223100000_9900_saarthi_india_layer.sql` (mirrored idempotently in `supabase/baseline.sql`) with nine org-scoped `india_*` tables, tenant RLS via `fn_user_org_ids()`, restrictive role policies via `fn_role_at_least()`, append-only audit events and `updated_at` triggers; 8 static tests in `tests/unit/saarthi-india-layer-persistence.test.ts` pass (live Postgres apply pending — Docker unavailable locally).
- Added the two newest India MCP tools (`india_parse_order_message`, `india_build_gst_invoice`) to MCP catalog/test coverage and updated `docs/INDIA-LAYER.md` + `docs/API-MCP.md` to the full 11-tool list.
- Updated `README.md`, `docs/README.md` and `docs/SUBMISSION.md` with submission/demo pointers, a 5-minute no-Docker quickstart, verified roadmap status and repository map entries for `lib/india/`, `scripts/` and the persistence schema.
- Rebrand QA: aligned `CORES_DA_MARCA` with the SAARTHI palette, updated stale upstream branding/favicon/sidebar test expectations, fixed the product-logo sidebar assertions for the SAARTHI wordmark/monogram, and recorded `saarthi.app` in the closed-host allowlist in `tests/unit/branding.test.ts`.
- Delivered the demo film in `../saarthi-demo/` (outside this repo): 2:53 English story film, Lemo-Opuscar Stick-figure Explainer theme, original score + procedural foley, `subtitles_en.srt`, poster, treatment, credits and `build.sh`.
- Note: runtime wiring of the India tables, UI screens and live WhatsApp/UPI wiring are not part of this entry; they are tracked as next steps in `README.md` and `docs/INDIA-LAYER.md`.

## [0.2.0] — 2026-12-23

- Added the SAARTHI India layer core library (`lib/india/`): GSTIN validation, HSN/SAC + GST math + invoice builder, UPI link builder + payment reconciliation, Hinglish/English language detection + reply templates + order-intent parser + voice-note handler, COD/RTO risk + state machine, six India SMB playbooks + agent instructions, owner approval rules + 8 PM brief.
- Added 22 unit tests covering the India layer (`lib/india/india.test.ts`).
- Registered 9 India tools in the MCP catalog and runtime (`india_validate_gstin`, `india_validate_hsn`, `india_calculate_gst`, `india_build_upi_link`, `india_match_upi_payment`, `india_assess_cod_risk`, `india_next_cod_action`, `india_evaluate_approval`, `india_build_owner_brief`).
- Updated India layer and API/MCP documentation with implemented modules, tools and pending steps.

## [0.1.0] — 2026-12-23

- Initial SAARTHI baseline: WhatsApp-native AI Sales & Order-to-Cash OS for Indian SMBs.
- Rebranded product identity (SAARTHI name, wordmark, favicon, docs).
- Removed legacy project data, legacy lists, sponsor/partner references and old history.
- Kept core WhatsApp CRM, AI agent engine, MCP, audit log and self-host kit ready for the India layer build.
