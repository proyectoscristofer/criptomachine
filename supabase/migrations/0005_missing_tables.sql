-- ============================================================
-- Tablas faltantes para funciones portadas de Firebase.
-- id text (adaptador Firestore→Postgres), data jsonb, updated_at bigint.
-- ============================================================

-- Solicitudes de creadores
create table if not exists public.creator_applications (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at bigint not null default (extract(epoch from now()) * 1000)
);

create index if not exists idx_creator_applications_created
  on public.creator_applications ((data->>'createdAt'));

-- Reportes de bugs
create table if not exists public.bug_reports (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at bigint not null default (extract(epoch from now()) * 1000)
);

create index if not exists idx_bug_reports_created
  on public.bug_reports ((data->>'createdAt'));

-- Transferencias de máquinas (solicitudes admin)
create table if not exists public.machine_transfer_requests (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at bigint not null default (extract(epoch from now()) * 1000)
);

create index if not exists idx_machine_transfer_requests_created
  on public.machine_transfer_requests ((data->>'createdAt'));

-- Grants para las tablas nuevas (service_role es el usado por Edge Functions)
grant select, insert, update, delete on public.creator_applications to service_role;
grant select, insert, update, delete on public.bug_reports to service_role;
grant select, insert, update, delete on public.machine_transfer_requests to service_role;
grant select, insert, update on public.creator_applications to authenticated;
grant select, insert, update on public.bug_reports to authenticated;
grant select, insert, update on public.machine_transfer_requests to authenticated;