# SAARTHI — VPS Setup Kit

Scripts to install, update, back up and monitor a self-hosted SAARTHI instance on any VPS with Docker.

## Quick start

1. Provision a VPS with Docker (2 vCPU / 4 GB RAM minimum; 8 GB if you run Supabase on the same server).
2. Point a domain (A record) at the server IP.
3. Create a Supabase project (URL, anon key, service-role key, session-pooler connection string) and get an AI provider key.
4. On the server:

```bash
git clone <your-saarthi-repo-url> saarthi
cd saarthi
bash vps-setup-kit/install.sh
```

The interactive installer validates each answer, generates secrets, applies the database schema, starts the stack with HTTPS and installs the automation cron. Re-running it is safe and resumes where it stopped.

Not sure what to prepare? Run `bash vps-setup-kit/comecar.sh` on your laptop first — it lists requirements and prints the exact install command for your setup.

## Common commands

| Script | Purpose |
|---|---|
| `install.sh` | First-time install (interactive; `--yes` for non-interactive with a prepared `.env`) |
| `comecar.sh` | Pre-install helper: lists requirements and prints the install command |
| `update.sh` | Pull new version and restart with a backup first |
| `backup.sh` / `restore.sh` | Database + configuration backup and restore |
| `healthcheck.sh` / `diagnostico.sh` | Check app, database and WhatsApp connectivity |
| `change-email.sh` / `reset-password.sh` / `reset-mfa.sh` | Account recovery helpers |

## Notes

- Works with any VPS provider (x86_64 or ARM64) that runs Docker; if a reverse proxy already owns ports 80/443 (Traefik, Caddy, Cloudflare Tunnel, etc.) the installer detects and uses it.
- Environment variables live in `.env` (copy from `.env.example` or `.env.vps.example`).
- Branding defaults to `SAARTHI`; set `APP_NAME`, `APP_LOGO_URL`, `APP_ACCENT_HEX` in `.env` or through Settings → Branding. See [../docs/BRANDING.md](../docs/BRANDING.md).
- For full documentation see [../docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md) and [../docs/SETUP.md](../docs/SETUP.md).
