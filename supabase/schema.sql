-- ============================================================
-- VIGÍA — Esquema Multi-tenant para Supabase (PostgreSQL + RLS)
-- ============================================================
-- Incluye:
--   1. Tablas: companies, profiles, items, documents_history,
--      automation_rules, automation_logs, upload_requests
--   2. Trigger automático updated_at
--   3. Funciones helper SECURITY DEFINER para RLS por company_id
--   4. Políticas RLS estrictas por empresa y rol
--   5. RPC públicas seguras para el Portal de Carga Externa sin login
--   6. Referencia de políticas para Supabase Storage (bucket vigia-documents)

create extension if not exists "pgcrypto";

-- ── 1. Tipos enumerados ──────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_type where typname = 'vigia_role') then
    create type public.vigia_role as enum ('admin', 'operativo', 'auditoria');
  end if;
  if not exists (select 1 from pg_type where typname = 'vigia_category') then
    create type public.vigia_category as enum ('rrhh', 'flota', 'habilitaciones', 'contratos');
  end if;
  if not exists (select 1 from pg_type where typname = 'vigia_channel') then
    create type public.vigia_channel as enum ('email', 'whatsapp', 'webhook');
  end if;
  if not exists (select 1 from pg_type where typname = 'vigia_upload_status') then
    create type public.vigia_upload_status as enum (
      'pendiente_envio',
      'pendiente_revision',
      'aprobado',
      'rechazado'
    );
  end if;
end $$;

-- ── 2. Tablas multi-tenant ───────────────────────────────────
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text not null,
  cuit text,
  currency text not null default 'ARS' check (currency in ('ARS', 'USD')),
  initials text not null default 'VG',
  logo_color text not null default '#2563EB',
  notifications_enabled boolean not null default true,
  webhook_url text not null default '',
  enabled_categories public.vigia_category[] not null default array['rrhh', 'flota', 'habilitaciones', 'contratos']::public.vigia_category[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  department text not null default 'Administración',
  role public.vigia_role not null default 'operativo',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  title text not null,
  category public.vigia_category not null,
  entity_name text not null,
  issue_date date not null default current_date,
  due_date date not null,
  auto_renewal boolean not null default false,
  auto_renewal_notice_days integer not null default 0 check (auto_renewal_notice_days >= 0),
  estimated_cost numeric(14, 2) not null default 0 check (estimated_cost >= 0),
  owner_name text not null,
  owner_email text not null,
  owner_phone text,
  notes text,
  attachment_path text,
  attachment_name text,
  attachment_size bigint,
  attachment_mime text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.documents_history (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  issue_date date not null,
  due_date date not null,
  notes text,
  attachment_path text,
  attachment_name text,
  attachment_size bigint,
  source text not null default 'manual_renewal' check (source in ('manual_renewal', 'external_portal', 'initial_edit')),
  archived_by_name text not null,
  archived_by uuid references public.profiles (id) on delete set null,
  archived_at timestamptz not null default now()
);

create table if not exists public.automation_rules (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  category public.vigia_category not null,
  enabled boolean not null default true,
  days_before integer[] not null default array[45, 30, 15, 7, 1],
  post_due_escalation_days integer not null default 2,
  channels public.vigia_channel[] not null default array['email', 'whatsapp']::public.vigia_channel[],
  cc_management boolean not null default true,
  management_email text,
  updated_at timestamptz not null default now(),
  unique (company_id, category)
);

create table if not exists public.automation_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  item_id uuid references public.items (id) on delete set null,
  item_title text not null,
  category public.vigia_category,
  channel public.vigia_channel not null,
  trigger_label text not null,
  recipient text not null,
  subject text not null,
  message_preview text not null,
  webhook_payload jsonb,
  status text not null default 'programada' check (status in ('programada', 'enviada', 'simulada', 'error')),
  created_at timestamptz not null default now()
);

create table if not exists public.upload_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  token text not null unique,
  recipient_name text not null,
  recipient_email text,
  recipient_phone text,
  instructions text,
  status public.vigia_upload_status not null default 'pendiente_envio',
  expires_at timestamptz not null default (now() + interval '15 days'),
  -- Datos cargados por el proveedor/empleado externo
  submitted_at timestamptz,
  submitted_by_name text,
  submitted_by_contact text,
  submitted_issue_date date,
  submitted_due_date date,
  submitted_notes text,
  submitted_attachment_path text,
  submitted_attachment_name text,
  submitted_attachment_size bigint,
  submitted_attachment_mime text,
  -- Revisión interna
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── 3. Índices de rendimiento ────────────────────────────────
create index if not exists idx_profiles_company on public.profiles (company_id);
create index if not exists idx_items_company_due on public.items (company_id, due_date);
create index if not exists idx_items_company_category on public.items (company_id, category);
create index if not exists idx_history_item on public.documents_history (item_id, archived_at desc);
create index if not exists idx_logs_company_created on public.automation_logs (company_id, created_at desc);
create index if not exists idx_upload_requests_company on public.upload_requests (company_id, status);
create index if not exists idx_upload_requests_token on public.upload_requests (token);

-- ── 4. Trigger updated_at ────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_companies_updated on public.companies;
create trigger trg_companies_updated before update on public.companies
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_items_updated on public.items;
create trigger trg_items_updated before update on public.items
  for each row execute function public.set_updated_at();

drop trigger if exists trg_automation_rules_updated on public.automation_rules;
create trigger trg_automation_rules_updated before update on public.automation_rules
  for each row execute function public.set_updated_at();

drop trigger if exists trg_upload_requests_updated on public.upload_requests;
create trigger trg_upload_requests_updated before update on public.upload_requests
  for each row execute function public.set_updated_at();

-- ── 5. Helpers RLS SECURITY DEFINER ──────────────────────────
create or replace function public.current_user_company_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select company_id from public.profiles where id = auth.uid() and active = true limit 1;
$$;

create or replace function public.current_user_role()
returns public.vigia_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and active = true limit 1;
$$;

-- ── 6. Habilitar Row Level Security (RLS) ────────────────────
alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.documents_history enable row level security;
alter table public.automation_rules enable row level security;
alter table public.automation_logs enable row level security;
alter table public.upload_requests enable row level security;

-- companies
create policy "companies_select_own" on public.companies
  for select using (id = public.current_user_company_id());

create policy "companies_update_admin" on public.companies
  for update using (id = public.current_user_company_id() and public.current_user_role() = 'admin')
  with check (id = public.current_user_company_id());

-- profiles
create policy "profiles_select_same_company" on public.profiles
  for select using (company_id = public.current_user_company_id());

create policy "profiles_manage_admin" on public.profiles
  for all using (company_id = public.current_user_company_id() and public.current_user_role() = 'admin')
  with check (company_id = public.current_user_company_id());

-- items
create policy "items_select_company" on public.items
  for select using (company_id = public.current_user_company_id());

create policy "items_insert_editor" on public.items
  for insert with check (
    company_id = public.current_user_company_id()
    and public.current_user_role() in ('admin', 'operativo')
  );

create policy "items_update_editor" on public.items
  for update using (
    company_id = public.current_user_company_id()
    and public.current_user_role() in ('admin', 'operativo')
  )
  with check (company_id = public.current_user_company_id());

create policy "items_delete_admin" on public.items
  for delete using (
    company_id = public.current_user_company_id()
    and public.current_user_role() = 'admin'
  );

-- documents_history
create policy "history_select_company" on public.documents_history
  for select using (company_id = public.current_user_company_id());

create policy "history_insert_editor" on public.documents_history
  for insert with check (
    company_id = public.current_user_company_id()
    and public.current_user_role() in ('admin', 'operativo')
  );

-- automation_rules
create policy "rules_select_company" on public.automation_rules
  for select using (company_id = public.current_user_company_id());

create policy "rules_manage_admin" on public.automation_rules
  for all using (
    company_id = public.current_user_company_id()
    and public.current_user_role() = 'admin'
  )
  with check (company_id = public.current_user_company_id());

-- automation_logs
create policy "logs_select_company" on public.automation_logs
  for select using (company_id = public.current_user_company_id());

create policy "logs_insert_editor" on public.automation_logs
  for insert with check (
    company_id = public.current_user_company_id()
    and public.current_user_role() in ('admin', 'operativo')
  );

-- upload_requests
create policy "upload_requests_select_company" on public.upload_requests
  for select using (company_id = public.current_user_company_id());

create policy "upload_requests_insert_editor" on public.upload_requests
  for insert with check (
    company_id = public.current_user_company_id()
    and public.current_user_role() in ('admin', 'operativo')
  );

create policy "upload_requests_update_admin" on public.upload_requests
  for update using (
    company_id = public.current_user_company_id()
    and public.current_user_role() = 'admin'
  )
  with check (company_id = public.current_user_company_id());

-- ── 7. RPC públicas para Portal de Carga Externa (sin login) ──
create or replace function public.get_upload_request_by_token(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'request', jsonb_build_object(
      'id', r.id,
      'token', r.token,
      'item_title', i.title,
      'entity_name', i.entity_name,
      'category', i.category,
      'current_due_date', i.due_date,
      'recipient_name', r.recipient_name,
      'instructions', r.instructions,
      'status', r.status,
      'expires_at', r.expires_at
    ),
    'company', jsonb_build_object(
      'name', c.name,
      'initials', c.initials,
      'logo_color', c.logo_color,
      'industry', c.industry
    )
  )
  from public.upload_requests r
  join public.items i on i.id = r.item_id
  join public.companies c on c.id = r.company_id
  where r.token = p_token
    and r.expires_at > now()
  limit 1;
$$;

grant execute on function public.get_upload_request_by_token(text) to anon, authenticated;

create or replace function public.submit_external_upload(
  p_token text,
  p_submitted_by_name text,
  p_submitted_by_contact text,
  p_new_issue_date date,
  p_new_due_date date,
  p_notes text,
  p_attachment_path text,
  p_attachment_name text,
  p_attachment_size bigint,
  p_attachment_mime text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  select id into v_id
  from public.upload_requests
  where token = p_token
    and expires_at > now()
    and status <> 'aprobado'
  limit 1;

  if v_id is null then
    return false;
  end if;

  update public.upload_requests
  set
    status = 'pendiente_revision',
    submitted_at = now(),
    submitted_by_name = p_submitted_by_name,
    submitted_by_contact = p_submitted_by_contact,
    submitted_issue_date = p_new_issue_date,
    submitted_due_date = p_new_due_date,
    submitted_notes = p_notes,
    submitted_attachment_path = p_attachment_path,
    submitted_attachment_name = p_attachment_name,
    submitted_attachment_size = p_attachment_size,
    submitted_attachment_mime = p_attachment_mime,
    rejection_reason = null
  where id = v_id;

  return true;
end;
$$;

grant execute on function public.submit_external_upload(
  text, text, text, date, date, text, text, text, bigint, text
) to anon, authenticated;

-- ── 8. Referencia Supabase Storage (bucket privado) ──────────
-- 1) Crear bucket privado llamado: vigia-documents
-- 2) Guardar archivos bajo prefijo: <company_id>/<item_id>/<filename>
-- 3) Políticas sugeridas en storage.objects:
--
-- create policy "vigia_storage_read_company" on storage.objects
--   for select to authenticated
--   using (
--     bucket_id = 'vigia-documents'
--     and (storage.foldername(name))[1] = public.current_user_company_id()::text
--   );
--
-- create policy "vigia_storage_write_editor" on storage.objects
--   for insert to authenticated
--   with check (
--     bucket_id = 'vigia-documents'
--     and (storage.foldername(name))[1] = public.current_user_company_id()::text
--     and public.current_user_role() in ('admin', 'operativo')
--   );
