# Setup

This guide has two paths: a no-Docker quickstart for the India layer, tests and golden path, and full-stack setup for the Next.js application. Run the quickstart first; it takes a few minutes and needs no credentials.

## Path A: no-Docker quickstart

**Requirements:** Node.js 22 or later and pnpm 9 or later.

```bash
git clone https://github.com/Team-Chappal/saarthi.git
cd saarthi
pnpm install
```

Run the golden path and the India tests:

```bash
pnpm tsx scripts/saarthi-golden-path.ts
pnpm vitest run lib/india/india.test.ts lib/mcp/tools/india.test.ts tests/unit/saarthi-india-layer-persistence.test.ts
```

Expected result: the golden path prints the eight stages for one Hinglish order (parse, quote Rs 1,152.50, UPI link, matched payment, GST invoice `SRT/26-27/0012`, COD risk, approval check, 8 PM brief) and writes a printable GST invoice HTML file. The test command reports 34 passing tests across 3 files.

No `.env`, Supabase, Docker or AI keys are needed for Path A. If Vitest runs out of memory on a small machine, set `NODE_OPTIONS=--max-old-space-size=6144` and `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` before running it.

## Path B: full-stack application

**Requirements**

- Node.js 22 or later, pnpm 9 or later
- Docker Desktop (for local Supabase or WAHA) **or** a Supabase cloud project and a running WhatsApp channel
- A Supabase project URL, anon key, service-role key and database connection string
- An AI provider key (Anthropic, OpenAI or Google through Vercel AI SDK)

**1. Install**

```bash
git clone https://github.com/Team-Chappal/saarthi.git
cd saarthi
pnpm install
```

**2. Configure environment**

```bash
cp .env.example .env
```

Fill in `.env`. `.env.example` documents every variable accepted by `lib/env.ts`.

| Area | Variables | Notes |
|---|---|---|
| App URL | `NEXT_PUBLIC_APP_URL`, `APP_URL` | Public base URL used in links and webhooks |
| Database and Auth | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` | Service-role key stays server-side only |
| Security secrets | `INTERNAL_SECRET`, `INTERNAL_CRON_SECRET`, `LGPD_SIGNING_KEY`, `IMPERSONATE_COOKIE_SECRET` | Generate long random values; cron and internal routes fail closed without them |
| AI providers | Provider API keys used by the AI dispatcher | Anthropic is primary; OpenAI and Google are used where configured for embeddings or fallback |
| WhatsApp | WAHA base URL and API key, or WhatsApp Cloud API credentials | Either channel adapter can be configured |
| Redis rate limit | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional for local development |
| Branding (optional) | `APP_NAME=SAARTHI`, `APP_LOGO_URL`, `APP_ACCENT_HEX` | Defaults to SAARTHI. See [BRANDING.md](BRANDING.md) |

**3. Database**

Two supported paths:

- **Fresh self-host install:** apply `supabase/baseline.sql` to a new Postgres/Supabase database. The baseline already contains the core schema and an idempotent mirror of the India layer migration.
- **Development with migrations:** apply the versioned files in `supabase/migrations/` in order. The India layer is migration `20261223100000_9900_saarthi_india_layer.sql`.

```bash
pnpm db:reset        # local Supabase reset when the Supabase CLI is configured
```

The India migration has been verified statically and against the baseline mirror; apply it to a disposable database before production and run the invariant suites. See [TESTING.md](TESTING.md).

**4. Run**

```bash
pnpm dev
```

Open the printed local URL, complete onboarding (platform admin or organization, then WhatsApp connection) and invite your team.

## Common commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Start the Next.js development server |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint with the flat config |
| `pnpm typecheck` | TypeScript strict check, including tests |
| `pnpm test:unit` | Vitest unit suite (excludes database, E2E and journeys) |
| `pnpm test:db` | Database invariants and baseline gate (requires Docker) |
| `pnpm test:e2e` | Playwright end-to-end suite (requires built app and seeded database) |
| `pnpm tsx scripts/saarthi-golden-path.ts` | India layer golden path and invoice artifact |

## Rebuild the demo film

The film source is in `demo-film/` and requires the Lemo-Opuscar library with core, voice and music packages installed (Node 20+, ffmpeg 7+, Python 3.11+).

```bash
cd demo-film
LIB=/c/Users/13725/lemo-opuscar sh build.sh
```

`build.sh` regenerates missing narration WAVs with Kokoro, rebuilds `timing.json` and `events.json`, renders video frames, synthesises the score, mixes voice, foley and music, writes subtitles and muxes to `../docs/demo/saarthi-demo.mp4`. See [../demo-film/README.md](../demo-film/README.md).

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Vitest fails with heap out of memory | Set `NODE_OPTIONS=--max-old-space-size=6144` and `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` |
| `pnpm typecheck` runs long on a busy machine | The repository is large; run it alone rather than beside other heavy builds, and allow several minutes |
| Golden path cannot find files | Run it from the repository root with `pnpm tsx scripts/saarthi-golden-path.ts` |
| `pnpm dev` fails on environment validation | Copy `.env.example` to `.env` and fill required Supabase variables; missing secrets fail fast by design |
| Database tests refuse to start | `pnpm test:db` requires Docker and a local Postgres/Supabase instance |
| Film build fails at TTS | Ensure the Kokoro model files exist in the Lemo-Opuscar library and the library path is under 160 characters |

## Next steps

- New to the codebase: [ARCHITECTURE.md](ARCHITECTURE.md)
- India layer details: [INDIA-LAYER.md](INDIA-LAYER.md)
- Deployment: [DEPLOYMENT.md](DEPLOYMENT.md)
