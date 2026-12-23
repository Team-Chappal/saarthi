# API and MCP

SAARTHI exposes three integration surfaces: a REST API for the application, a built-in MCP server for AI agents, and signed webhooks for channel and payment providers. Every surface validates input with Zod, resolves `organization_id` from a trusted source, and returns structured responses.

## REST API

**Base path:** `/api/v1/`

**Authentication**

- Browser clients use the Supabase session cookie (`SameSite=Strict`).
- Server-to-server clients send `Authorization: Bearer <token>` through the dual-auth helper.
- Cron endpoints under `/api/v1/cron/` require `INTERNAL_CRON_SECRET` and fail closed.
- Webhook endpoints under `/api/v1/webhooks/` verify HMAC signatures and a path token.

**Conventions**

| Topic | Convention |
|---|---|
| JSON casing | `snake_case` request and response fields |
| Identifiers | UUID v4 |
| Time | ISO-8601 UTC timestamps |
| Money | Integer minor units with a currency. The base platform uses `_cents` plus `currency`; India domain outputs use `_minor` paise with INR implied. |
| Responses | `ok()` and `fail()` wrappers from `lib/api/wrappers.ts`; error codes in `lib/api/errors.ts` |
| Tracing | Every response carries `X-Request-Id`, matching logs and audit entries |

**Handler checklist**

1. Validate input with Zod.
2. Guard with `requireRole()`, `requirePlatformAdmin`, or secret/HMAC verification.
3. Resolve `organization_id` from the session, JWT, webhook secret or path token. Never accept it from the request body.
4. Query through RLS; when using the service role, filter explicitly by the trusted organization id.
5. Call `audit()` on mutations.
6. Respond with `ok()` or `fail()`.

## MCP server

The built-in MCP server runs at `/api/mcp` using Streamable HTTP. It lets external agents such as Claude, Codex or custom agents operate the CRM with scoped API tokens.

**Setup**

1. Open **API Tokens** in a SAARTHI workspace and create a token for the agent. Tokens use the `dsk_` prefix and are shown once.
2. Configure the MCP client with the deployment URL and bearer token.

```json
{
  "mcpServers": {
    "saarthi": {
      "type": "http",
      "url": "https://your-saarthi-host/api/mcp",
      "headers": {
        "Authorization": "Bearer dsk_your_token_here"
      }
    }
  }
}
```

3. Ask the agent to call `crm_get_guide` first. It returns the server's operating guide, tool list and usage notes.

**Controls**

- Per-agent tool permissions: only tools granted to the agent are callable.
- Read and write scopes: India tools require `mcp:read` and the `agent` role.
- Rate limits and budgets are enforced server-side.
- Every tool call is attributed to the token's organization and recorded for audit.

## India-layer tools

The India tools are registered in `lib/mcp/tools/india.ts`, wired into the runtime in `lib/mcp/tools/index.ts`, and described in the catalog in `lib/mcp/tools/catalogo/india.ts`. All eleven are `category: "read"`, `requiresRole: "agent"`, `requiresScope: "mcp:read"`, and placed in the `organizar` package.

They are pure functions over the deterministic library in `lib/india/`. They do not write to the database.

| Tool | Inputs | Outputs |
|---|---|---|
| `india_validate_gstin` | `gstin` string | `input`, `normalized`, `valid`, `stateCode`, `stateName`, `pan`, `errors` |
| `india_validate_hsn` | `hsn` string | `input`, `valid`, `length`, `indicativeRateBps`, `errors` |
| `india_calculate_gst` | `amountMinor`, `rateBps`, supply type, `taxInclusive` | `taxableMinor`, `taxMinor`, `cgstMinor`, `sgstMinor`, `igstMinor`, `totalMinor` |
| `india_build_upi_link` | `vpa`, `payeeName`, `amountMinor`, `note`, `reference` | `ok`, `uri` or `errors` |
| `india_match_upi_payment` | Payment event (`amountMinor`, `status`, optional `reference`, `utr`, `orderId`) and candidate list (`orderId`, `amountMinor`, optional `reference`, `createdAt`) | `status` (`matched`, `ambiguous`, `unmatched`, `pending`, `failed`), `orderId`, `confidence`, `reason`, candidates when ambiguous |
| `india_assess_cod_risk` | `paymentMethod`, `orderValueMinor`, `confirmation`, optional `confirmationAttempts`, `pincodeTier`, `customerHistory`, `ndrAttempts` | `score` (0-100), `level`, `reasons`, `recommendedAction` |
| `india_next_cod_action` | Shipment state: payment method, confirmation, attempts, dispatched, NDR reported, NDR attempts, delivered, days since delivery | Action string such as `send_confirmation`, `hold_dispatch`, `dispatch`, `handle_ndr_reschedule`, `escalate_owner`, `send_reorder_nudge` |
| `india_evaluate_approval` | `action` (`discount`, `refund`, `unmatched_payment`, `gst_exception`, `cancel`), amounts, context, optional policy overrides | `requiresApproval`, `reason`, `discountPct`, normalised request |
| `india_build_owner_brief` | Date label, orders, pending approvals, unresolved questions | Structured `brief` counts and totals plus `message` |
| `india_parse_order_message` | Message text and catalog items (`id`, `name`, optional `aliases`, `priceMinor`) | `language`, `items`, `pincode`, `paymentPreference`, `confidence` |
| `india_build_gst_invoice` | Invoice number, date, seller (`name`, `gstin`, optional state code, address), optional buyer, place of supply, lines (`description`, `hsn`, `quantity`, `unitPriceMinor`, `gstRateBps`, optional `discountMinor`), shipping, tax mode | `ok: true` with complete invoice or `ok: false` with validation errors |

### Example: parse and quote an order

```json
{
  "tool": "india_parse_order_message",
  "input": {
    "text": "2 kg kanda lasun masala aur 1 mango pickle bhej do, Kothrud 411038, COD",
    "catalog": [
      { "id": "masala", "name": "kanda lasun masala", "priceMinor": 40000 },
      { "id": "pickle", "name": "mango pickle", "aliases": ["aam ka achar"], "priceMinor": 25000 }
    ]
  }
}
```

Result:

```json
{
  "language": "hi-Latn",
  "items": [
    { "itemId": "masala", "name": "kanda lasun masala", "quantity": 2, "unit": "kg" },
    { "itemId": "pickle", "name": "mango pickle", "quantity": 1, "unit": null }
  ],
  "pincode": "411038",
  "paymentPreference": "cod",
  "confidence": 0.91
}
```

Then build the invoice:

```json
{
  "tool": "india_build_gst_invoice",
  "input": {
    "invoiceNumber": "SRT/26-27/0012",
    "invoiceDate": "2026-12-23",
    "seller": { "name": "Godavari Masale & Pickles", "gstin": "27AAPFU0939F1ZV", "stateCode": "27" },
    "buyer": { "name": "Asha Kulkarni", "stateCode": "27", "phone": "+91-98XXXXXX10" },
    "lines": [
      { "description": "Kanda Lasun Masala", "hsn": "2001", "quantity": 2, "unitPriceMinor": 40000, "gstRateBps": 500 },
      { "description": "Mango Pickle", "hsn": "2001", "quantity": 1, "unitPriceMinor": 25000, "gstRateBps": 500 }
    ],
    "shippingMinor": 5000
  }
}
```

The invoice reports taxable value Rs 1,050.00, CGST Rs 26.25, SGST Rs 26.25 and grand total Rs 1,152.50, all in paise.

### Tool behaviour rules

- **No invented tax numbers.** `india_build_gst_invoice` validates GSTINs and HSN codes and returns `{ ok: false, errors }` instead of guessing. Callers must not proceed on an error result.
- **No guessed payments.** `india_match_upi_payment` returns `ambiguous` or `unmatched` when the reference and amount do not identify exactly one order. The agent must open an owner approval request.
- **State machines, not opinions.** COD and approval decisions come from `india_next_cod_action` and `india_evaluate_approval`.
- **Read-only tools.** Persistence-backed write tools (create order, record payment, issue invoice, record approval decision, append audit event) are next steps on top of the India schema described in [INDIA-LAYER.md](INDIA-LAYER.md#persistence-schema).

## Webhooks and events

- WhatsApp channel webhooks verify HMAC and idempotency, then append to `event_log`; workers drain the log.
- UPI provider webhook ingestion and courier/NDR event ingestion are not wired yet. `normalizeUpiProviderEvent` in `lib/india/upi.ts` defines the canonical payment event shape for that route.
- Database triggers never make HTTP calls.

## Error handling

| Situation | Behaviour |
|---|---|
| Invalid input | Zod validation error returned through `fail()` with a stable code and field details |
| Missing or insufficient role | Guard rejects before handler logic; 401 or 403 through `fail()` |
| Tool validation failure (for example invalid GSTIN or HSN) | Structured `{ ok: false, errors }` inside a successful tool response; the agent must surface or escalate |
| Unmatched or ambiguous UPI payment | Match result status `unmatched` or `ambiguous`; the agent opens an approval request |
| Provider timeout | Route returns a failure response with the request id; retries are idempotent where a key is available |

## Related documents

- [ARCHITECTURE.md](ARCHITECTURE.md) - system layers, request flow and security model
- [INDIA-LAYER.md](INDIA-LAYER.md) - rules behind every India tool
- [SETUP.md](SETUP.md) - local app and environment setup
