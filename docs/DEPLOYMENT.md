# Deployment

This document covers three deployment paths: the live GitHub Pages showcase used in the hackathon submission, deploying the full Next.js application (Vercel or any Node host), and self-hosting on a VPS with `vps-setup-kit/`.

## Deployment options at a glance

| Target | What is deployed | Status | Needs |
|---|---|---|---|
| GitHub Pages (`/docs`) | Static showcase with embedded film, architecture, walkthrough and links | Live: <https://team-chappal.github.io/saarthi/> | Nothing beyond the repository |
| Vercel or Node host | Full Next.js app with API routes and UI | Supported by the codebase; not deployed in this submission | Supabase project, environment variables, AI provider keys, WhatsApp channel |
| Single VPS with Docker | App, workers, WAHA, optional Supabase and reverse proxy | Supported by `vps-setup-kit/` and Compose files | VPS, domain, credentials |

The hackathon makes live deployment optional. The live showcase satisfies the optional field while keeping the submission reproducible without credentials.

## Option 1: live showcase on GitHub Pages

The `docs/` folder is a self-contained static site: `docs/index.html`, the film MP4, GIF preview, poster, stills, subtitles and font. `.nojekyll` tells Pages to serve files as-is.

**Current setup**

- Source: `main` branch, `/docs` folder.
- URL: <https://team-chappal.github.io/saarthi/>.
- Video: <https://team-chappal.github.io/saarthi/demo/saarthi-demo.mp4>.
- Build status: verified `built`; site, video and release asset return HTTP 200.

**To update the site**

1. Edit `docs/index.html` or replace assets under `docs/demo/`.
2. Commit and push to `main`.
3. Pages rebuilds automatically; check the deployment status.

```bash
gh api repos/Team-Chappal/saarthi/pages/builds/latest --jq '.status, .commit'
```

**To enable Pages on another fork**

```bash
gh api -X POST repos/<owner>/<repo>/pages \
  -f "source[branch]=main" -f "source[path]=/docs"
```

## Option 2: full Next.js app on Vercel

The repository is a standard Next.js 16 application and can be imported into Vercel. It is not deployed there today because no Supabase project, WhatsApp channel or AI keys were configured in the authoring environment.

**Steps**

1. Push the repository to GitHub.
2. In Vercel, choose **Add New Project** and import the repository.
3. Keep the default Next.js build settings (`pnpm install`, `pnpm build`).
4. Add environment variables from `.env.example` in **Project Settings, Environment Variables**. At minimum: `NEXT_PUBLIC_APP_URL`, `APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `INTERNAL_SECRET`, `INTERNAL_CRON_SECRET`, the chosen AI provider key and the WhatsApp channel variables.
5. Apply `supabase/baseline.sql` (or all migrations) to the Supabase project before first boot.
6. Deploy and complete onboarding.

**Notes and caveats**

- Serverless functions have execution time limits. Long agent turns and cron workers may need Vercel cron configuration, a separate worker host, or the VPS deployment path.
- Inbound WhatsApp webhooks must reach the public deployment URL. Configure the WAHA or Cloud API webhook to point at it.
- The repo contains Docker and VPS assets; they are ignored by Vercel and do not affect the Next.js build.
- Environment variables with secrets must never use the `NEXT_PUBLIC_` prefix.

**Smoke test after deployment:** load `/`, sign in, create or join an organization, confirm the branding defaults to SAARTHI, then call `/api/mcp` with a workspace API token and `crm_get_guide`.

## Option 3: self-hosting on a VPS

SAARTHI ships with `vps-setup-kit/` for installing, updating, backing up and diagnosing a self-hosted instance.

**What the kit provides**

- Provisions or connects the Supabase database (local or cloud)
- Brings up the app, WAHA and database with Docker Compose and automatic HTTPS (Caddy or an existing reverse proxy or Cloudflare Tunnel)
- Installs automation crons for event-log drain, follow-ups and budgets
- Provides update, backup, restore and healthcheck scripts

**Production checklist**

1. Create a VPS with Docker. 4 GB RAM is recommended; use 8 GB for single-server Supabase.
2. Point an A record for your domain to the VPS.
3. Create a Supabase project and note the URL, anon key, service-role key and pooler connection string.
4. Obtain an AI provider key and choose the model stack per organization.
5. Run the installer from the kit:

```bash
cd vps-setup-kit
bash install.sh
```

See [../vps-setup-kit/README.md](../vps-setup-kit/README.md) for the step-by-step flow, upgrade commands, reverse proxy modes and troubleshooting.

**Updates and backups**

- Updates are applied from the settings screen or through the kit; `.env` values survive updates.
- Backups and restores use the kit scripts (`backup.sh`, `restore.sh`).
- Healthchecks (`healthcheck.sh`, `diagnostico.sh`) validate database, WAHA and app status.
- Treat `supabase/baseline.sql` as the fresh-install contract. Existing databases should apply versioned migrations, including the India layer migration, before updating application code.

## Post-deploy verification

| Check | Command or action | Expected |
|---|---|---|
| App health | Open the deployment URL and sign in | Login page and onboarding render |
| Branding | Inspect header and favicon | SAARTHI wordmark and orange S monogram unless overridden |
| Database | Run migrations or baseline on a disposable database | Core schema plus nine `india_*` tables with RLS |
| Invariants | `pnpm test:db` in an environment with Docker | Core invariants pass; India tables are a follow-up |
| MCP | Create an API token and call `crm_get_guide` through `/api/mcp` | Guide tool returns organisation context |
| WhatsApp | Send a test message through the configured channel | Message lands in the inbox and event log drains |
| India golden path | `pnpm tsx scripts/saarthi-golden-path.ts` | Eight stages print a valid quote, invoice and brief |

## Security checklist

- Use unique, high-entropy values for `INTERNAL_SECRET`, `INTERNAL_CRON_SECRET`, `LGPD_SIGNING_KEY`, `IMPERSONATE_COOKIE_SECRET`, webhook secrets and API tokens.
- Keep `SUPABASE_SERVICE_ROLE_KEY` and AI keys server-side only. Never expose them through `NEXT_PUBLIC_` variables.
- Enable HTTPS and secure cookies; terminate TLS at the proxy or platform.
- Confirm row-level security is enabled on tenant tables in the target database. RLS policies are the last line of defence for multi-tenant data.
- Rotate API tokens and provider keys after sharing a deployment with testers.
- Back up before applying migrations and verify restores periodically.
- Monitor Sentry and structured logs; never log secrets, tokens, phone numbers or personal data.

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Pages shows 404 | Pages source must be `main` and path `/docs`; verify `docs/index.html` exists and `.nojekyll` is present |
| Video does not play on Pages | Confirm `docs/demo/saarthi-demo.mp4` is committed and Pages has rebuilt |
| Vercel build fails without env | Add the required Supabase variables from `.env.example`; the app validates environment at boot |
| Webhooks return 401 or 403 | Check HMAC signature, path token, cron secret or the exact public URL configured in WhatsApp |
| Agent calls fail after deployment | Check provider key, model budget and rate limits; inspect the request id in logs and Sentry |
| India golden path works but app has no India data | Expected: runtime writes for the India tables are not wired yet. See [INDIA-LAYER.md](INDIA-LAYER.md#boundaries-and-next-steps) |

## Related documents

- [SETUP.md](SETUP.md) - local setup and environment variables
- [TESTING.md](TESTING.md) - verification suites and environment limits
- [BRANDING.md](BRANDING.md) - white-label configuration after deploy
- [../vps-setup-kit/README.md](../vps-setup-kit/README.md) - full VPS runbook
