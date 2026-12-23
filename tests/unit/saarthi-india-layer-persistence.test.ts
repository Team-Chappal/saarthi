import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..", "..");
const MIGRATION_FILE = "20261223100000_9900_saarthi_india_layer.sql";
const MIGRATION = readFileSync(
  join(ROOT, "supabase", "migrations", MIGRATION_FILE),
  "utf8",
);
const BASELINE = readFileSync(join(ROOT, "supabase", "baseline.sql"), "utf8");
const DOC = readFileSync(join(ROOT, "docs", "INDIA-LAYER.md"), "utf8");

const MIRROR_HEADER = [
  "-- ---- SAARTHI India layer persistence (migration 9900) ----",
  "-- Espelho EXATO de supabase/migrations/20261223100000_9900_saarthi_india_layer.sql.",
  "-- Sem funcoes novas; idempotente; bloco depois da VARREDURA anon.",
].join("\n");

const TABLES = [
  "india_business_profiles",
  "india_catalog_items",
  "india_orders",
  "india_order_items",
  "india_invoices",
  "india_upi_payments",
  "india_shipments",
  "india_approval_requests",
  "india_audit_events",
] as const;

const TABLES_COM_UPDATED_AT = [
  "india_business_profiles",
  "india_catalog_items",
  "india_orders",
  "india_invoices",
  "india_upi_payments",
  "india_shipments",
  "india_approval_requests",
] as const;

const TABELAS_COM_ESCRITA_DE_AGENTE = [
  "india_catalog_items",
  "india_orders",
  "india_order_items",
  "india_invoices",
  "india_upi_payments",
  "india_shipments",
] as const;

function corpoDaTabela(table: string): string {
  const inicio = MIGRATION.indexOf(`create table if not exists public.${table} (`);
  expect(inicio, `create table ausente para ${table}`).toBeGreaterThanOrEqual(0);
  const fim = MIGRATION.indexOf("\n);", inicio);
  expect(fim, `fim da tabela ausente para ${table}`).toBeGreaterThan(inicio);
  return MIGRATION.slice(inicio, fim);
}

function blocoEntre(inicio: string, fim: string): string {
  const i = MIGRATION.indexOf(inicio);
  const f = MIGRATION.indexOf(fim, i);
  expect(i, `inicio ausente: ${inicio}`).toBeGreaterThanOrEqual(0);
  expect(f, `fim ausente: ${fim}`).toBeGreaterThan(i);
  return MIGRATION.slice(i, f);
}

describe("SAARTHI India layer persistence", () => {
  it("a migration é versionada, descrita no cabeçalho e espelhada no baseline", () => {
    expect(MIGRATION).toMatch(/^-- manifest:[ \t]*\S/m);
    expect(MIGRATION).toContain("Persist the SAARTHI India layer in Supabase with tenant RLS");
    expect(BASELINE.includes(MIRROR_HEADER + "\n" + MIGRATION)).toBe(true);
  });

  it("cria exatamente as nove tabelas, todas com organization_id em cascata", () => {
    expect(TABLES).toHaveLength(9);
    const criadas = [...MIGRATION.matchAll(/create table if not exists public\.([a-z0-9_]+) \(/g)].map(
      (m) => m[1],
    );
    expect(criadas.sort()).toEqual([...TABLES].sort());
    for (const table of TABLES) {
      expect(corpoDaTabela(table)).toContain(
        "organization_id uuid not null references public.organizations(id) on delete cascade",
      );
    }
  });

  it("habilita RLS e isola tenant por fn_user_org_ids em todas as tabelas", () => {
    for (const table of TABLES) {
      expect(MIGRATION).toContain(`alter table public.${table} enable row level security;`);
      expect(MIGRATION).toContain(`drop policy if exists tenant_isolation_${table}_all on public.${table};`);
      const policy = blocoEntre(
        `create policy tenant_isolation_${table}_all`,
        "with check (",
      );
      expect(policy).toContain(`on public.${table}`);
      expect(policy).toContain("for all");
      expect(policy).toContain("to authenticated");
      expect(policy).toContain("public.fn_is_platform_admin_full()");
      expect(policy).toContain("organization_id in (select public.fn_user_org_ids())");
    }
  });

  it("concede privilégios explícitos sem anon e mantém auditoria append-only", () => {
    const revoke = blocoEntre("revoke all on table", "from public, anon, authenticated;");
    const select = blocoEntre("grant select on table", "to authenticated;");
    const escrita = blocoEntre("grant insert, update, delete on table", "to authenticated;");
    const serviceRole = blocoEntre("grant select, insert, update, delete on table", "to service_role;");

    for (const table of TABLES) {
      expect(revoke).toContain(`public.${table}`);
      expect(select).toContain(`public.${table}`);
      expect(serviceRole).toContain(`public.${table}`);
    }
    for (const table of TABLES.filter((t) => t !== "india_audit_events")) {
      expect(escrita).toContain(`public.${table}`);
    }
    expect(escrita).not.toContain("india_audit_events");
    expect(MIGRATION).toContain(
      "grant insert on table public.india_audit_events to authenticated;",
    );
    expect(MIGRATION).not.toMatch(/\bgrant\b[^;]*\bto\b[^;]*\banon\b/i);
  });

  it("aplica as travas restritivas de papel por comando", () => {
    const tenant = blocoEntre("tenant_isolation_india_audit_events_all", "papel_minimo_insert");

    for (const comando of ["insert", "update", "delete"] as const) {
      expect(MIGRATION).toContain(
        `drop policy if exists papel_da_rota_${comando} on public.india_business_profiles;`,
      );
      expect(MIGRATION).toMatch(
        new RegExp(
          `create policy papel_da_rota_${comando}\\s+on public\\.india_business_profiles\\s+as restrictive for ${comando} to authenticated[\\s\\S]{0,600}?fn_role_at_least\\(organization_id, 'admin'\\)`,
        ),
      );
    }

    // Approval requests: agents create the request; only admin/owner decides (update) or deletes.
    expect(MIGRATION).toMatch(
      /create policy papel_minimo_insert\s+on public\.india_approval_requests\s+as restrictive for insert to authenticated[\s\S]{0,600}?fn_role_at_least\(organization_id, 'agent'\)/,
    );
    for (const comando of ["update", "delete"] as const) {
      expect(MIGRATION).toContain(
        `drop policy if exists papel_da_rota_${comando} on public.india_approval_requests;`,
      );
      expect(MIGRATION).toMatch(
        new RegExp(
          `create policy papel_da_rota_${comando}\\s+on public\\.india_approval_requests\\s+as restrictive for ${comando} to authenticated[\\s\\S]{0,600}?fn_role_at_least\\(organization_id, 'admin'\\)`,
        ),
      );
    }

    for (const table of TABELAS_COM_ESCRITA_DE_AGENTE) {
      for (const comando of ["insert", "update", "delete"]) {
        expect(MIGRATION).toContain(`drop policy if exists papel_minimo_${comando} on public.${table};`);
        expect(MIGRATION).toMatch(
          new RegExp(
            `create policy papel_minimo_${comando}\\s+on public\\.${table}\\s+as restrictive for ${comando} to authenticated[\\s\\S]{0,600}?fn_role_at_least\\(organization_id, 'agent'\\)`,
          ),
        );
      }
    }

    expect(MIGRATION).toMatch(
      /create policy papel_minimo_insert\s+on public\.india_audit_events\s+as restrictive for insert to authenticated[\s\S]{0,600}?fn_role_at_least\(organization_id, 'agent'\)/,
    );
    expect(MIGRATION).not.toMatch(
      /create policy papel_[a-z_]+(?:update|delete)\s+on public\.india_audit_events/,
    );
    expect(tenant.length).toBeGreaterThan(0);
  });

  it("usa fn_set_updated_at nas tabelas com updated_at e não cria funções ou views", () => {
    for (const table of TABLES_COM_UPDATED_AT) {
      expect(MIGRATION).toContain(
        `drop trigger if exists trg_${table}_updated_at on public.${table};`,
      );
      expect(MIGRATION).toMatch(
        new RegExp(
          `create trigger trg_${table}_updated_at\\s+before update on public\\.${table}\\s+for each row execute function public\\.fn_set_updated_at\\(\\);`,
        ),
      );
    }
    expect(MIGRATION).not.toContain("trg_india_order_items_updated_at");
    expect(MIGRATION).not.toContain("trg_india_audit_events_updated_at");
    expect(MIGRATION).not.toMatch(
      /^\s*create\s+(?:or\s+replace\s+)?(?:function|view|materialized\s+view)\b/gim,
    );
  });

  it("re-executa as travas de suporte e termina recarregando o schema", () => {
    expect(MIGRATION).toContain("alter table public.india_orders enable row level security;");
    expect(MIGRATION).toContain(
      "do $f$ begin perform public.fn_aplicar_travas_de_suporte(); end $f$;\n\nnotify pgrst, 'reload schema';",
    );
    expect(MIGRATION.trimEnd().endsWith("notify pgrst, 'reload schema';")).toBe(true);
  });

  it("documenta schema, RLS e a verificação estática sem Docker", () => {
    expect(DOC).toContain("## Persistence schema");
    expect(DOC).toContain(`supabase/migrations/${MIGRATION_FILE}`);
    expect(DOC).not.toContain("TODO");
    for (const table of TABLES) expect(DOC).toContain(`\`${table}\``);
    expect(DOC).toContain("static tests");
    expect(DOC).toContain("Docker and Postgres were not available");
    expect(DOC).toContain("tests/invariants/");
  });
});
