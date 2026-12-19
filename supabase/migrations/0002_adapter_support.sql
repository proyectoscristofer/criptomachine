-- ============================================================
-- Soporte para adaptador Firestore→Postgres
-- Añade columna `data jsonb` a todas las tablas (el adaptador
-- serializa documentos completos en JSONB) y columna `id text`.
-- El adaptador NO usa foreign keys (los IDs viven en JSONB),
-- así que se eliminan las FKs de las tablas del adaptador.
-- ============================================================

-- Dropear políticas RLS que dependen de la columna id (se recrean al final)
drop policy if exists "users_select_own" on public.users;
drop policy if exists "users_update_own" on public.users;
drop policy if exists "farms_select_own" on public.farms;
drop policy if exists "farms_update_own" on public.farms;
drop policy if exists "inventory_select_own" on public.inventory;
drop policy if exists "listings_select_public" on public.marketplace_listings;
drop policy if exists "ledger_select_own" on public.economy_ledger;
drop policy if exists "withdrawals_select_own" on public.withdrawals;
drop policy if exists "deposits_select_own" on public.crypto_deposits;
drop policy if exists "referrals_select_own" on public.referral_relations;
drop policy if exists "notifications_select_own" on public.user_notifications;
drop policy if exists "tx_select_own" on public.user_transactions;
drop policy if exists "config_select_public" on public.config;

-- Dropear foreign keys de las tablas del adaptador (no se usan)
alter table public.users drop constraint if exists users_referrer_id_fkey;
alter table public.users drop constraint if exists users_auth_uid_fkey;
alter table public.farms drop constraint if exists farms_user_id_fkey;
alter table public.inventory drop constraint if exists inventory_user_id_fkey;
alter table public.marketplace_listings drop constraint if exists marketplace_listings_seller_id_fkey;
alter table public.economy_ledger drop constraint if exists economy_ledger_user_id_fkey;
alter table public.withdrawals drop constraint if exists withdrawals_user_id_fkey;
alter table public.crypto_deposits drop constraint if exists crypto_deposits_user_id_fkey;
alter table public.referral_relations drop constraint if exists referral_relations_referrer_id_fkey;
alter table public.referral_relations drop constraint if exists referral_relations_referred_uid_fkey;
alter table public.user_notifications drop constraint if exists user_notifications_user_id_fkey;
alter table public.user_transactions drop constraint if exists user_transactions_user_id_fkey;
alter table public.farm_job_requests drop constraint if exists farm_job_requests_owner_uid_fkey;
alter table public.farm_job_requests drop constraint if exists farm_job_requests_worker_uid_fkey;
alter table public.farm_job_assignments drop constraint if exists farm_job_assignments_owner_uid_fkey;
alter table public.farm_job_assignments drop constraint if exists farm_job_assignments_worker_uid_fkey;

-- Añadir columna data a todas las tablas del adaptador
alter table public.users add column if not exists data jsonb default '{}'::jsonb;
alter table public.farms add column if not exists data jsonb default '{}'::jsonb;
alter table public.inventory add column if not exists data jsonb default '{}'::jsonb;
alter table public.marketplace_listings add column if not exists data jsonb default '{}'::jsonb;
alter table public.economy_ledger add column if not exists data jsonb default '{}'::jsonb;
alter table public.withdrawals add column if not exists data jsonb default '{}'::jsonb;
alter table public.crypto_deposits add column if not exists data jsonb default '{}'::jsonb;
alter table public.referral_relations add column if not exists data jsonb default '{}'::jsonb;
alter table public.user_notifications add column if not exists data jsonb default '{}'::jsonb;
alter table public.user_transactions add column if not exists data jsonb default '{}'::jsonb;
alter table public.farm_job_requests add column if not exists data jsonb default '{}'::jsonb;
alter table public.farm_job_assignments add column if not exists data jsonb default '{}'::jsonb;
alter table public.config add column if not exists data jsonb default '{}'::jsonb;

-- El adaptador usa id como texto (los IDs de Firestore son strings)
alter table public.users alter column id drop default;
alter table public.users alter column id type text using id::text;
alter table public.farms alter column id drop default;
alter table public.farms alter column id type text using id::text;
alter table public.inventory alter column id drop default;
alter table public.inventory alter column id type text using id::text;
alter table public.marketplace_listings alter column id drop default;
alter table public.marketplace_listings alter column id type text using id::text;
alter table public.economy_ledger alter column id drop default;
alter table public.economy_ledger alter column id type text using id::text;
alter table public.withdrawals alter column id drop default;
alter table public.withdrawals alter column id type text using id::text;
alter table public.crypto_deposits alter column id drop default;
alter table public.crypto_deposits alter column id type text using id::text;
alter table public.referral_relations alter column id drop default;
alter table public.referral_relations alter column id type text using id::text;
alter table public.user_notifications alter column id drop default;
alter table public.user_notifications alter column id type text using id::text;
alter table public.user_transactions alter column id drop default;
alter table public.user_transactions alter column id type text using id::text;
alter table public.farm_job_requests alter column id drop default;
alter table public.farm_job_requests alter column id type text using id::text;
alter table public.farm_job_assignments alter column id drop default;
alter table public.farm_job_assignments alter column id type text using id::text;
-- config usa key como PK (no tiene columna id)

-- Índices para queries del adaptador (data->>'campo')
create index if not exists idx_users_data_uid on public.users ((data->>'uid'));
create index if not exists idx_users_data_email on public.users ((data->>'email'));
create index if not exists idx_farms_data_uid on public.farms ((data->>'uid'));
create index if not exists idx_inventory_data_uid on public.inventory ((data->>'uid'));
create index if not exists idx_withdrawals_data_uid on public.withdrawals ((data->>'uid'));
create index if not exists idx_deposits_data_uid on public.crypto_deposits ((data->>'uid'));
create index if not exists idx_deposits_data_payment on public.crypto_deposits ((data->>'paymentId'));
create index if not exists idx_deposits_data_order on public.crypto_deposits ((data->>'orderId'));
create index if not exists idx_ledger_data_uid on public.economy_ledger ((data->>'uid'));
create index if not exists idx_listings_data_seller on public.marketplace_listings ((data->>'sellerId'));
create index if not exists idx_referrals_data_referrer on public.referral_relations ((data->>'referrerId'));
create index if not exists idx_notifications_data_uid on public.user_notifications ((data->>'uid'));
create index if not exists idx_tx_data_uid on public.user_transactions ((data->>'uid'));

-- Recrear políticas RLS (usando data->>'uid' en lugar de columnas tipadas)
create policy "users_select_own" on public.users
  for select using (auth.uid()::text = data->>'auth_uid' or auth.uid()::text = data->>'uid');

create policy "users_update_own" on public.users
  for update using (auth.uid()::text = data->>'auth_uid' or auth.uid()::text = data->>'uid');

create policy "farms_select_own" on public.farms
  for select using (auth.uid()::text = data->>'uid');

create policy "farms_update_own" on public.farms
  for update using (auth.uid()::text = data->>'uid');

create policy "inventory_select_own" on public.inventory
  for select using (auth.uid()::text = data->>'uid');

create policy "listings_select_public" on public.marketplace_listings
  for select using (true);

create policy "ledger_select_own" on public.economy_ledger
  for select using (auth.uid()::text = data->>'uid');

create policy "withdrawals_select_own" on public.withdrawals
  for select using (auth.uid()::text = data->>'uid');

create policy "deposits_select_own" on public.crypto_deposits
  for select using (auth.uid()::text = data->>'uid');

create policy "referrals_select_own" on public.referral_relations
  for select using (auth.uid()::text = data->>'referrerId');

create policy "notifications_select_own" on public.user_notifications
  for select using (auth.uid()::text = data->>'uid');

create policy "tx_select_own" on public.user_transactions
  for select using (auth.uid()::text = data->>'uid');

create policy "config_select_public" on public.config
  for select using (true);
