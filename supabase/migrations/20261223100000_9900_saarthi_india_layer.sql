-- manifest: **Persist the SAARTHI India layer in Supabase with tenant RLS.** Adds nine org-scoped tables for business GST profiles, catalog HSN/GST rates, orders and line items, GST invoices, UPI payment reconciliation, COD shipments/NDR, owner approval requests and an append-only India audit trail. Every table carries organization_id, enables RLS, uses tenant_isolation_<table>_all via fn_user_org_ids(), and gates writes with restrictive policies using fn_role_at_least(organization_id, ...). Tables, indexes, triggers and policies are idempotent; the baseline appendix mirrors this migration exactly.
--
-- Schema notes
--   * All money columns are integer paise (`*_minor`); GST rates and approval
--     thresholds are basis points (`*_bps`, 10000 = 100%).
--   * `india_*` tables are deliberately prefixed so the India layer can be
--     dropped or provisioned per module later without touching core tables.
--   * No functions or views are created here; functions called by policies and
--     triggers (`fn_user_org_ids`, `fn_role_at_least`, `fn_is_platform_admin_full`,
--     `fn_set_updated_at`, `fn_aplicar_travas_de_suporte`) already live in the
--     baseline and in the migration chain.
--   * Child tables use composite tenant FKs `(organization_id, parent_id)` so a
--     session cannot attach a row to another organization's order or catalog item.
--   * The baseline has no general tenant-facing business audit table (only the
--     platform `api_audit_log`), so the India layer owns `india_audit_events`:
--     append-only for authenticated sessions (SELECT + INSERT, insert floor
--     `agent`), with update/delete reserved for service_role/retention.
--   * `fn_aplicar_travas_de_suporte()` is called after the new tables so
--     support read-only locks match the tables created after the baseline's
--     last sweep.

-- ---------------------------------------------------------------------------
-- 1. Business profile (one per organization)
-- ---------------------------------------------------------------------------
create table if not exists public.india_business_profiles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  legal_name text not null check (char_length(legal_name) between 1 and 200),
  trade_name text check (trade_name is null or char_length(trade_name) between 1 and 200),
  gstin text check (gstin is null or char_length(gstin) = 15),
  state_code text not null check (state_code ~ '^[0-9]{2}$'),
  address text,
  phone text,
  upi_vpa text,
  invoice_prefix text not null default 'SRT'
    check (char_length(invoice_prefix) between 1 and 20),
  default_gst_rate_bps integer not null default 1800
    check (default_gst_rate_bps between 0 and 10000),
  discount_approval_threshold_bps integer not null default 1000
    check (discount_approval_threshold_bps between 0 and 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint india_business_profiles_org_key unique (organization_id)
);

comment on table public.india_business_profiles is
  'One GST/business profile per organization: legal name, nullable GSTIN, state code, address, phone, UPI VPA, invoice prefix and approval thresholds. Money/rates are not stored here except basis-point policies.';
comment on column public.india_business_profiles.gstin is
  'Nullable 15-character GSTIN; validated offline by lib/india/gstin.ts before write.';
comment on column public.india_business_profiles.invoice_prefix is
  'Prefix used by GST invoice numbering (default SRT, e.g. SRT/26-27/0001).';
comment on column public.india_business_profiles.discount_approval_threshold_bps is
  'Discount percentage above which owner approval is required, in basis points (default 1000 = 10%).';
comment on column public.india_business_profiles.default_gst_rate_bps is
  'Default GST rate in basis points (default 1800 = 18%) when a catalog item does not set one.';

-- ---------------------------------------------------------------------------
-- 2. Catalog items
-- ---------------------------------------------------------------------------
create table if not exists public.india_catalog_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  sku text not null check (char_length(sku) between 1 and 80),
  name text not null check (char_length(name) between 1 and 200),
  aliases text[] not null default '{}'::text[],
  hsn_code text check (hsn_code is null or hsn_code ~ '^[0-9]{2}([0-9]{2}){0,3}$'),
  gst_rate_bps integer not null default 1800
    check (gst_rate_bps between 0 and 10000),
  price_minor bigint not null check (price_minor >= 0),
  unit text not null default 'pc' check (char_length(unit) between 1 and 20),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint india_catalog_items_org_sku_key unique (organization_id, sku),
  constraint india_catalog_items_org_id_key unique (organization_id, id)
);

comment on table public.india_catalog_items is
  'Tenant catalog used by the India layer: SKU, name, spoken aliases, nullable HSN/SAC code, GST rate and price in paise.';
comment on column public.india_catalog_items.hsn_code is
  'Nullable HSN/SAC code (2, 4, 6 or 8 digits), validated offline by lib/india/gst.ts.';
comment on column public.india_catalog_items.price_minor is
  'Selling price in integer paise (INR minor units).';

-- ---------------------------------------------------------------------------
-- 3. Orders
-- ---------------------------------------------------------------------------
create table if not exists public.india_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_number text not null check (char_length(order_number) between 1 and 80),
  customer_name text not null check (char_length(customer_name) between 1 and 200),
  customer_phone text not null check (char_length(customer_phone) between 6 and 30),
  customer_gstin text check (customer_gstin is null or char_length(customer_gstin) = 15),
  ship_pincode text check (ship_pincode is null or ship_pincode ~ '^[1-9][0-9]{5}$'),
  ship_state_code text check (ship_state_code is null or ship_state_code ~ '^[0-9]{2}$'),
  language text not null default 'en' check (language in ('en', 'hi', 'hi-Latn')),
  channel text not null default 'whatsapp' check (char_length(channel) between 1 and 40),
  payment_method text check (payment_method in ('upi', 'cod', 'prepaid')),
  status text not null default 'draft' check (status in (
    'draft', 'quoted', 'awaiting_payment', 'paid', 'confirmed', 'dispatched',
    'delivered', 'ndr', 'rto', 'cancelled'
  )),
  subtotal_minor bigint not null default 0 check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  taxable_minor bigint not null default 0 check (taxable_minor >= 0),
  cgst_minor bigint not null default 0 check (cgst_minor >= 0),
  sgst_minor bigint not null default 0 check (sgst_minor >= 0),
  igst_minor bigint not null default 0 check (igst_minor >= 0),
  shipping_minor bigint not null default 0 check (shipping_minor >= 0),
  grand_total_minor bigint not null default 0 check (grand_total_minor >= 0),
  paid_minor bigint not null default 0 check (paid_minor >= 0),
  raw_message text,
  parsed_intent jsonb,
  cod_confirmation_attempts integer not null default 0
    check (cod_confirmation_attempts >= 0),
  rto_risk_score integer check (rto_risk_score is null or rto_risk_score between 0 and 100),
  rto_risk_level text check (rto_risk_level is null or rto_risk_level in ('low', 'medium', 'high')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint india_orders_org_number_key unique (organization_id, order_number),
  constraint india_orders_org_id_key unique (organization_id, id)
);

comment on table public.india_orders is
  'India-layer order header captured from WhatsApp/Hinglish intake through payment, dispatch and delivery. All money is paise; parsed_intent stores the deterministic parser output.';
comment on column public.india_orders.order_number is
  'Human-facing order number, unique within the organization.';
comment on column public.india_orders.payment_method is
  'upi, cod or prepaid; nullable while an order is still a draft.';
comment on column public.india_orders.parsed_intent is
  'JSON snapshot of the deterministic Hinglish/Hindi/English order-intent parser (items, pincode, language, payment preference).';
comment on column public.india_orders.rto_risk_level is
  'low, medium or high; mirrors lib/india/cod.ts.';

create index if not exists idx_india_orders_org_created_at
  on public.india_orders (organization_id, created_at desc);
create index if not exists idx_india_orders_org_status
  on public.india_orders (organization_id, status);

-- ---------------------------------------------------------------------------
-- 4. Order items
-- ---------------------------------------------------------------------------
create table if not exists public.india_order_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_id uuid not null,
  catalog_item_id uuid,
  description text not null check (char_length(description) between 1 and 300),
  hsn_code text check (hsn_code is null or hsn_code ~ '^[0-9]{2}([0-9]{2}){0,3}$'),
  quantity numeric(12, 3) not null check (quantity > 0),
  unit text not null default 'pc' check (char_length(unit) between 1 and 20),
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  gst_rate_bps integer not null check (gst_rate_bps between 0 and 10000),
  taxable_minor bigint not null check (taxable_minor >= 0),
  cgst_minor bigint not null default 0 check (cgst_minor >= 0),
  sgst_minor bigint not null default 0 check (sgst_minor >= 0),
  igst_minor bigint not null default 0 check (igst_minor >= 0),
  line_total_minor bigint not null check (line_total_minor >= 0),
  sort_order integer not null default 0 check (sort_order >= 0),
  constraint india_order_items_order_fk foreign key (organization_id, order_id)
    references public.india_orders (organization_id, id) on delete cascade,
  constraint india_order_items_catalog_item_fk foreign key (organization_id, catalog_item_id)
    references public.india_catalog_items (organization_id, id)
    on delete set null (catalog_item_id)
);

comment on table public.india_order_items is
  'Order line snapshot: description, HSN code, quantity, price and GST breakup in paise. Composite organization FKs keep lines inside the owning tenant.';
comment on column public.india_order_items.quantity is
  'Quantity with three decimal places (supports kg, litre and piece units).';

create index if not exists idx_india_order_items_org_order
  on public.india_order_items (organization_id, order_id);
create index if not exists idx_india_order_items_catalog_item
  on public.india_order_items (catalog_item_id)
  where catalog_item_id is not null;

-- ---------------------------------------------------------------------------
-- 5. GST invoices
-- ---------------------------------------------------------------------------
create table if not exists public.india_invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_id uuid not null,
  invoice_number text not null check (char_length(invoice_number) between 1 and 80),
  invoice_date date not null default current_date,
  seller_snapshot jsonb not null default '{}'::jsonb
    check (jsonb_typeof(seller_snapshot) = 'object'),
  buyer_snapshot jsonb not null default '{}'::jsonb
    check (jsonb_typeof(buyer_snapshot) = 'object'),
  supply_type text not null check (supply_type in ('intra_state', 'inter_state')),
  place_of_supply_state_code text not null
    check (place_of_supply_state_code ~ '^[0-9]{2}$'),
  taxable_total_minor bigint not null default 0 check (taxable_total_minor >= 0),
  cgst_total_minor bigint not null default 0 check (cgst_total_minor >= 0),
  sgst_total_minor bigint not null default 0 check (sgst_total_minor >= 0),
  igst_total_minor bigint not null default 0 check (igst_total_minor >= 0),
  shipping_minor bigint not null default 0 check (shipping_minor >= 0),
  grand_total_minor bigint not null default 0 check (grand_total_minor >= 0),
  status text not null default 'draft'
    check (status in ('draft', 'issued', 'cancelled')),
  html text,
  issued_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint india_invoices_org_number_key unique (organization_id, invoice_number),
  constraint india_invoices_order_fk foreign key (organization_id, order_id)
    references public.india_orders (organization_id, id) on delete cascade
);

comment on table public.india_invoices is
  'GST invoice header built from lib/india/gst.ts: invoice number unique per organization, seller/buyer snapshots, supply type, tax totals in paise, optional printable HTML and issued timestamp.';
comment on column public.india_invoices.supply_type is
  'intra_state (CGST + SGST) or inter_state (IGST).';
comment on column public.india_invoices.html is
  'Optional printable invoice HTML (from renderGstInvoiceHtml) for WhatsApp/PDF delivery.';

create index if not exists idx_india_invoices_org_order
  on public.india_invoices (organization_id, order_id);
create index if not exists idx_india_invoices_org_date
  on public.india_invoices (organization_id, invoice_date desc);

-- ---------------------------------------------------------------------------
-- 6. UPI payment reconciliation
-- ---------------------------------------------------------------------------
create table if not exists public.india_upi_payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_id uuid,
  vpa text check (vpa is null or char_length(vpa) between 3 and 320),
  payee_name text,
  amount_minor bigint not null check (amount_minor >= 0),
  note text,
  reference text,
  utr text check (utr is null or char_length(utr) between 1 and 120),
  provider text check (provider is null or char_length(provider) between 1 and 60),
  status text not null default 'pending' check (status in (
    'pending', 'success', 'failed', 'unmatched', 'matched', 'ambiguous'
  )),
  match_confidence text check (match_confidence is null or match_confidence in (
    'exact_reference', 'exact_order_id', 'unique_amount', 'none'
  )),
  match_reason text,
  raw_event jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint india_upi_payments_order_fk foreign key (organization_id, order_id)
    references public.india_orders (organization_id, id)
    on delete set null (order_id)
);

comment on table public.india_upi_payments is
  'Incoming UPI payment event and reconciliation result: payer VPA, payee name, amount in paise, note, order reference (UPI tr), UTR, provider and match outcome. Unmatched/ambiguous rows route to india_approval_requests.';
comment on column public.india_upi_payments.reference is
  'Order reference sent in the UPI tr parameter or provider merchant reference.';
comment on column public.india_upi_payments.utr is
  'UPI transaction reference / RRN / UTR; unique per organization when present.';
comment on column public.india_upi_payments.match_confidence is
  'Mirrors lib/india/upi.ts UpiMatchResult confidence: exact_reference, exact_order_id, unique_amount or none.';

create index if not exists idx_india_upi_payments_org_status
  on public.india_upi_payments (organization_id, status);
create unique index if not exists uq_india_upi_payments_org_utr
  on public.india_upi_payments (organization_id, utr)
  where utr is not null;

-- ---------------------------------------------------------------------------
-- 7. Shipments / COD / NDR / RTO
-- ---------------------------------------------------------------------------
create table if not exists public.india_shipments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_id uuid not null,
  courier_name text,
  tracking_number text,
  pincode text check (pincode is null or pincode ~ '^[1-9][0-9]{5}$'),
  payment_method text not null check (payment_method in ('cod', 'prepaid')),
  cod_amount_minor bigint not null default 0 check (cod_amount_minor >= 0),
  status text not null default 'pending' check (status in (
    'pending', 'confirmed', 'dispatched', 'in_transit', 'delivered', 'ndr',
    'rto_delivered', 'cancelled'
  )),
  ndr_attempts integer not null default 0 check (ndr_attempts >= 0),
  last_ndr_reason text,
  rto_risk_score integer check (rto_risk_score is null or rto_risk_score between 0 and 100),
  rto_risk_level text check (rto_risk_level is null or rto_risk_level in ('low', 'medium', 'high')),
  dispatched_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint india_shipments_order_fk foreign key (organization_id, order_id)
    references public.india_orders (organization_id, id) on delete cascade
);

comment on table public.india_shipments is
  'COD/prepaid shipment state, courier tracking, NDR attempts and RTO risk score/level used by lib/india/cod.ts.';
comment on column public.india_shipments.tracking_number is
  'Courier AWB or tracking number.';
comment on column public.india_shipments.cod_amount_minor is
  'Cash to collect on delivery in paise (0 for prepaid).';

create index if not exists idx_india_shipments_org_status
  on public.india_shipments (organization_id, status);
create index if not exists idx_india_shipments_org_order
  on public.india_shipments (organization_id, order_id);

-- ---------------------------------------------------------------------------
-- 8. Owner approval requests
-- ---------------------------------------------------------------------------
create table if not exists public.india_approval_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_id uuid,
  action text not null check (action in (
    'discount', 'refund', 'unmatched_payment', 'gst_exception', 'cancel'
  )),
  requested_by uuid references auth.users(id) on delete set null,
  amount_minor bigint not null default 0 check (amount_minor >= 0),
  order_total_minor bigint not null default 0 check (order_total_minor >= 0),
  reason text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  decision_note text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint india_approval_requests_order_fk foreign key (organization_id, order_id)
    references public.india_orders (organization_id, id)
    on delete set null (order_id)
);

comment on table public.india_approval_requests is
  'Owner approval queue for discounts above threshold, refunds, unmatched payments, GST exceptions and cancellations. Agents create requests (insert floor agent); owner/admin decisions update/delete the row.';
comment on column public.india_approval_requests.payload is
  'Agent-proposed context and draft reply stored with the request for owner review.';

create index if not exists idx_india_approval_requests_org_status
  on public.india_approval_requests (organization_id, status);
create index if not exists idx_india_approval_requests_org_order
  on public.india_approval_requests (organization_id, order_id)
  where order_id is not null;

-- ---------------------------------------------------------------------------
-- 9. India-layer audit events (append-only for authenticated sessions)
-- ---------------------------------------------------------------------------
-- Why this exists: the baseline has no general tenant-facing business audit
-- table; the only audit log is the platform-level `api_audit_log`. Every
-- mutation in the India layer (order, payment match, invoice, shipment event,
-- approval decision) needs a tenant-visible, append-only trail. Rows are
-- immutable to authenticated sessions: SELECT + INSERT grants only, no
-- UPDATE/DELETE policy or privilege; service_role handles retention/maintenance.
create table if not exists public.india_audit_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_type text not null check (actor_type in ('agent', 'owner', 'system', 'customer')),
  actor_id uuid,
  action text not null check (char_length(action) between 1 and 120),
  entity_type text not null check (char_length(entity_type) between 1 and 80),
  entity_id uuid,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.india_audit_events is
  'Append-only India-layer audit trail (actor type/id, action, entity type/id, detail jsonb). Maintained separately from platform api_audit_log because the baseline has no tenant-facing general audit log.';

create index if not exists idx_india_audit_events_org_created_at
  on public.india_audit_events (organization_id, created_at desc);
create index if not exists idx_india_audit_events_org_entity
  on public.india_audit_events (organization_id, entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers (existing public.fn_set_updated_at)
-- ---------------------------------------------------------------------------
drop trigger if exists trg_india_business_profiles_updated_at on public.india_business_profiles;
create trigger trg_india_business_profiles_updated_at
  before update on public.india_business_profiles
  for each row execute function public.fn_set_updated_at();

drop trigger if exists trg_india_catalog_items_updated_at on public.india_catalog_items;
create trigger trg_india_catalog_items_updated_at
  before update on public.india_catalog_items
  for each row execute function public.fn_set_updated_at();

drop trigger if exists trg_india_orders_updated_at on public.india_orders;
create trigger trg_india_orders_updated_at
  before update on public.india_orders
  for each row execute function public.fn_set_updated_at();

drop trigger if exists trg_india_invoices_updated_at on public.india_invoices;
create trigger trg_india_invoices_updated_at
  before update on public.india_invoices
  for each row execute function public.fn_set_updated_at();

drop trigger if exists trg_india_upi_payments_updated_at on public.india_upi_payments;
create trigger trg_india_upi_payments_updated_at
  before update on public.india_upi_payments
  for each row execute function public.fn_set_updated_at();

drop trigger if exists trg_india_shipments_updated_at on public.india_shipments;
create trigger trg_india_shipments_updated_at
  before update on public.india_shipments
  for each row execute function public.fn_set_updated_at();

drop trigger if exists trg_india_approval_requests_updated_at on public.india_approval_requests;
create trigger trg_india_approval_requests_updated_at
  before update on public.india_approval_requests
  for each row execute function public.fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security, explicit grants and tenant/role policies
-- ---------------------------------------------------------------------------
alter table public.india_business_profiles enable row level security;
alter table public.india_catalog_items enable row level security;
alter table public.india_orders enable row level security;
alter table public.india_order_items enable row level security;
alter table public.india_invoices enable row level security;
alter table public.india_upi_payments enable row level security;
alter table public.india_shipments enable row level security;
alter table public.india_approval_requests enable row level security;
alter table public.india_audit_events enable row level security;

-- Tables are created after the baseline's default ACL entries, so privileges
-- must be explicit: revoke everything from public/anon/authenticated first,
-- then grant only the read/write shape each role uses. No anon access.
revoke all on table
  public.india_business_profiles,
  public.india_catalog_items,
  public.india_orders,
  public.india_order_items,
  public.india_invoices,
  public.india_upi_payments,
  public.india_shipments,
  public.india_approval_requests,
  public.india_audit_events
  from public, anon, authenticated;

grant select on table
  public.india_business_profiles,
  public.india_catalog_items,
  public.india_orders,
  public.india_order_items,
  public.india_invoices,
  public.india_upi_payments,
  public.india_shipments,
  public.india_approval_requests,
  public.india_audit_events
  to authenticated;

grant insert, update, delete on table
  public.india_business_profiles,
  public.india_catalog_items,
  public.india_orders,
  public.india_order_items,
  public.india_invoices,
  public.india_upi_payments,
  public.india_shipments,
  public.india_approval_requests
  to authenticated;

-- Append-only audit trail: authenticated may insert and read, never mutate.
grant insert on table public.india_audit_events to authenticated;

grant select, insert, update, delete on table
  public.india_business_profiles,
  public.india_catalog_items,
  public.india_orders,
  public.india_order_items,
  public.india_invoices,
  public.india_upi_payments,
  public.india_shipments,
  public.india_approval_requests,
  public.india_audit_events
  to service_role;

-- Permissive tenant isolation policy (one per table): every org member reads
-- and writes only rows of organizations returned by fn_user_org_ids(); platform
-- admins with the full scope keep cross-org access for support/operations.
drop policy if exists tenant_isolation_india_business_profiles_all on public.india_business_profiles;
create policy tenant_isolation_india_business_profiles_all
  on public.india_business_profiles
  for all
  to authenticated
  using (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  )
  with check (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  );

drop policy if exists tenant_isolation_india_catalog_items_all on public.india_catalog_items;
create policy tenant_isolation_india_catalog_items_all
  on public.india_catalog_items
  for all
  to authenticated
  using (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  )
  with check (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  );

drop policy if exists tenant_isolation_india_orders_all on public.india_orders;
create policy tenant_isolation_india_orders_all
  on public.india_orders
  for all
  to authenticated
  using (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  )
  with check (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  );

drop policy if exists tenant_isolation_india_order_items_all on public.india_order_items;
create policy tenant_isolation_india_order_items_all
  on public.india_order_items
  for all
  to authenticated
  using (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  )
  with check (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  );

drop policy if exists tenant_isolation_india_invoices_all on public.india_invoices;
create policy tenant_isolation_india_invoices_all
  on public.india_invoices
  for all
  to authenticated
  using (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  )
  with check (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  );

drop policy if exists tenant_isolation_india_upi_payments_all on public.india_upi_payments;
create policy tenant_isolation_india_upi_payments_all
  on public.india_upi_payments
  for all
  to authenticated
  using (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  )
  with check (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  );

drop policy if exists tenant_isolation_india_shipments_all on public.india_shipments;
create policy tenant_isolation_india_shipments_all
  on public.india_shipments
  for all
  to authenticated
  using (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  )
  with check (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  );

drop policy if exists tenant_isolation_india_approval_requests_all on public.india_approval_requests;
create policy tenant_isolation_india_approval_requests_all
  on public.india_approval_requests
  for all
  to authenticated
  using (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  )
  with check (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  );

drop policy if exists tenant_isolation_india_audit_events_all on public.india_audit_events;
create policy tenant_isolation_india_audit_events_all
  on public.india_audit_events
  for all
  to authenticated
  using (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  )
  with check (
    (select public.fn_is_platform_admin_full())
    or organization_id in (select public.fn_user_org_ids())
  );

-- Restrictive role floors, per command. A restrictive policy is ANDed with the
-- permissive tenant policy, so SELECT cost stays tenant-only and writes carry
-- the role rule from fn_role_at_least(organization_id, '<role>').

-- Admin-gated business profile writes (GSTIN, invoice prefix, UPI VPA,
-- discount threshold).
drop policy if exists papel_da_rota_insert on public.india_business_profiles;
create policy papel_da_rota_insert on public.india_business_profiles
  as restrictive for insert to authenticated
  with check (
    public.fn_role_at_least(organization_id, 'admin')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_da_rota_update on public.india_business_profiles;
create policy papel_da_rota_update on public.india_business_profiles
  as restrictive for update to authenticated
  using (
    public.fn_role_at_least(organization_id, 'admin')
    or (select public.fn_is_platform_admin_full())
  )
  with check (
    public.fn_role_at_least(organization_id, 'admin')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_da_rota_delete on public.india_business_profiles;
create policy papel_da_rota_delete on public.india_business_profiles
  as restrictive for delete to authenticated
  using (
    public.fn_role_at_least(organization_id, 'admin')
    or (select public.fn_is_platform_admin_full())
  );

-- Agent-gated catalog, order, item, invoice, UPI payment and shipment writes.
drop policy if exists papel_minimo_insert on public.india_catalog_items;
create policy papel_minimo_insert on public.india_catalog_items
  as restrictive for insert to authenticated
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_update on public.india_catalog_items;
create policy papel_minimo_update on public.india_catalog_items
  as restrictive for update to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  )
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_delete on public.india_catalog_items;
create policy papel_minimo_delete on public.india_catalog_items
  as restrictive for delete to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );

drop policy if exists papel_minimo_insert on public.india_orders;
create policy papel_minimo_insert on public.india_orders
  as restrictive for insert to authenticated
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_update on public.india_orders;
create policy papel_minimo_update on public.india_orders
  as restrictive for update to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  )
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_delete on public.india_orders;
create policy papel_minimo_delete on public.india_orders
  as restrictive for delete to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );

drop policy if exists papel_minimo_insert on public.india_order_items;
create policy papel_minimo_insert on public.india_order_items
  as restrictive for insert to authenticated
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_update on public.india_order_items;
create policy papel_minimo_update on public.india_order_items
  as restrictive for update to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  )
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_delete on public.india_order_items;
create policy papel_minimo_delete on public.india_order_items
  as restrictive for delete to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );

drop policy if exists papel_minimo_insert on public.india_invoices;
create policy papel_minimo_insert on public.india_invoices
  as restrictive for insert to authenticated
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_update on public.india_invoices;
create policy papel_minimo_update on public.india_invoices
  as restrictive for update to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  )
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_delete on public.india_invoices;
create policy papel_minimo_delete on public.india_invoices
  as restrictive for delete to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );

drop policy if exists papel_minimo_insert on public.india_upi_payments;
create policy papel_minimo_insert on public.india_upi_payments
  as restrictive for insert to authenticated
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_update on public.india_upi_payments;
create policy papel_minimo_update on public.india_upi_payments
  as restrictive for update to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  )
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_delete on public.india_upi_payments;
create policy papel_minimo_delete on public.india_upi_payments
  as restrictive for delete to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );

drop policy if exists papel_minimo_insert on public.india_shipments;
create policy papel_minimo_insert on public.india_shipments
  as restrictive for insert to authenticated
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_update on public.india_shipments;
create policy papel_minimo_update on public.india_shipments
  as restrictive for update to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  )
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_minimo_delete on public.india_shipments;
create policy papel_minimo_delete on public.india_shipments
  as restrictive for delete to authenticated
  using (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );

-- Approval requests: agents create requests, only admin/owner decides (update)
-- or removes them (delete).
drop policy if exists papel_minimo_insert on public.india_approval_requests;
create policy papel_minimo_insert on public.india_approval_requests
  as restrictive for insert to authenticated
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_da_rota_update on public.india_approval_requests;
create policy papel_da_rota_update on public.india_approval_requests
  as restrictive for update to authenticated
  using (
    public.fn_role_at_least(organization_id, 'admin')
    or (select public.fn_is_platform_admin_full())
  )
  with check (
    public.fn_role_at_least(organization_id, 'admin')
    or (select public.fn_is_platform_admin_full())
  );
drop policy if exists papel_da_rota_delete on public.india_approval_requests;
create policy papel_da_rota_delete on public.india_approval_requests
  as restrictive for delete to authenticated
  using (
    public.fn_role_at_least(organization_id, 'admin')
    or (select public.fn_is_platform_admin_full())
  );

-- Audit events are append-only for authenticated (INSERT floor agent; no UPDATE
-- or DELETE grant or policy; maintenance uses service_role).
drop policy if exists papel_minimo_insert on public.india_audit_events;
create policy papel_minimo_insert on public.india_audit_events
  as restrictive for insert to authenticated
  with check (
    public.fn_role_at_least(organization_id, 'agent')
    or (select public.fn_is_platform_admin_full())
  );

-- Support read-only locks enumerate the catalog when they run; re-run after the
-- new tables so both the baseline and the migration chain end with identical
-- support_write_* restrictive policies.
do $f$ begin perform public.fn_aplicar_travas_de_suporte(); end $f$;

notify pgrst, 'reload schema';
