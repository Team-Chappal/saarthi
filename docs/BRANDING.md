# Branding and white-label

SAARTHI is the default product brand. Branding is resolved at runtime so a deployment, reseller or organization can white-label the interface, emails and metadata without rebuilding the application.

## Default brand

| Element | Value |
|---|---|
| Product name | `SAARTHI` (`DEFAULT_APP_NAME` in `lib/branding.ts`) |
| Symbol | Orange rounded tile with a cream `S` monogram |
| Wordmark | `S` tile plus `SAARTHI` wordmark in `components/branding/MarcaDoProduto.tsx` |
| Favicon | Runtime letter tile using the brand initial (`app/icon.tsx`) |
| App and PWA icon | Runtime PNG tile using the initial (`lib/branding/icone-do-app.tsx`) |
| Tagline | WhatsApp Order-to-Cash AI for Indian SMBs |

## Palette

| Role | Light theme | Dark theme |
|---|---|---|
| Signal orange (symbol, accent) | `#e2673b` | `#f08a5f` |
| Ink (name, primary text) | `#1c1a16` | `#f5f4ef` |
| Muted (suffix and secondary text) | `#5d594f` | `#8e8b7f` |
| Paper (background) | `#f3efe6` | n/a |
| Cream on accent (monogram letter) | `#fff9ed` | `#fff9ed` |

The palette lives in `CORES_DA_MARCA` in `lib/branding/desenho.ts`. Component classes in `components/branding/MarcaDoProduto.tsx` repeat the literal hex values because Tailwind generates utilities only for literal class names. The test `tests/unit/marca-do-produto.test.tsx` asserts that the classes and the palette match exactly across both themes.

## Resolution order

Brand values resolve in this order:

1. **Organization branding:** `organizations.settings.branding` (name and logo), edited from the organization settings.
2. **Platform branding:** `platform_branding` row, edited from the platform admin branding screen.
3. **Environment seed:** `APP_NAME`, `APP_LOGO_URL`, `APP_ACCENT_HEX` in `.env`.
4. **Product default:** **SAARTHI**.

Helpers in `lib/branding.ts` (`resolveBranding`, `marcaEhADoProduto`) and `lib/branding/contexto.tsx` (`MarcaDaInstalacaoProvider`) apply the resolution. Outputs such as emails, favicon, PWA icon and MFA issuer use `marcaDaSaida()` so they follow the resolved brand.

## Runtime components

| Component or file | Purpose |
|---|---|
| `components/branding/MarcaDoProduto.tsx` | `SimboloDoProduto` (monogram tile) and `LogotipoDoProduto` (monogram plus wordmark) SVGs with `CLASSES_DE_COR` palette classes |
| `app/icon.tsx` | Dynamic favicon: letter tile with the brand initial on the accent colour |
| `lib/branding/icone-do-app.tsx` | Dynamic app and PWA icon PNGs at 180, 192 and 512 pixels, with uploaded logo fallback |
| `lib/branding/desenho.ts` | Shared brand palette for components and tests |
| `lib/branding/saida.ts` | Output-side brand resolution used by metadata and generated assets |
| `lib/branding/icone.ts` | Initial-letter helper (`letraDoIcone`) |
| `docs/assets/saarthi-logo.svg` | Static logo used in the README |
| `docs/demo/poster.jpg` | Film poster with the SAARTHI palette |

## White-label configuration

**Temporarily through environment variables**

```env
APP_NAME=My Brand
APP_LOGO_URL=https://cdn.example.com/logo.png
APP_ACCENT_HEX=#1F3FFF
```

**From the interface**

- Tenant branding: **Settings, Branding** (name and optional logo URL).
- Platform branding: **Platform Admin, Branding**.
- Changes apply on the next request; no rebuild is required.
- When a logo URL is set, the interface renders the uploaded logo instead of the typographic SAARTHI mark. Without a logo URL and with the default name, the SAARTHI SVG mark is shown.

## Rules for contributors

- **Never hard-code the product name** in user-facing UI or outbound text. Read it from the branding context or `marcaDaSaida()`.
- **Keep the brand in runtime assets.** Do not add static `public/` copies of the product logo that would appear for white-labelled deployments.
- **Use literal hex values in Tailwind classes** and keep them in sync with `CORES_DA_MARCA`. The tests fail if they diverge.
- **Respect the brand guards.** `tests/unit/branding.test.ts` freezes brand literals in non-UI files and tracks the closed list of external hosts. New product literals need a documented entry rather than a looser check.
- **Keep copy India-friendly.** Prefer short, clear sentences and Hinglish-capable reply templates from `lib/india/language.ts`.
- **Do not name upstream or legacy brands** in UI, docs or the film. `LICENSE` retains the original MIT notice as required by the licence.

## Related tests

| Test | What it checks |
|---|---|
| `tests/unit/branding.test.ts` | Runtime resolution, brand literals outside UI, closed external host list |
| `tests/unit/marca-do-produto.test.tsx` | Sidebar SVG logo and monogram, palette classes, accessibility attributes, favicon rules |
| `tests/unit/marca-do-produto-nao-se-edita-no-codigo.test.ts` | Default brand resolution returns SAARTHI with initial `S` |
| `tests/unit/pedido-de-estrela.test.tsx` | Repository/star request URL handling with the fork brand |
| `tests/unit/branding-icone-do-app.test.ts` | App icon PNG generation and fallbacks |
| `tests/unit/catalogo-tools-leigo-friendly.test.ts` | Every MCP tool has readable catalog copy |

## Related documents

- [../docs/DEPLOYMENT.md](DEPLOYMENT.md) - branding after deployment
- [../ARCHITECTURE.md](../ARCHITECTURE.md) - application layers
- [../README.md](../README.md) - product overview
