-- ============================================================
-- Meta Crypto Machine — Supabase Schema (migración desde Firestore)
-- Proyecto: criptomachine.com
-- ============================================================

-- Extensión para UUIDs
create extension if not exists "pgcrypto";

-- ============================================================
-- USERS
-- ============================================================
create table public.users (
  id uuid primary key default gen_random_uuid(),
  auth_uid uuid unique references auth.users(id) on delete cascade,
  email text unique not null,
  nickname text,
  nickname_lower text,
  birthdate text,
  nationality text,
  profile_complete boolean default false,
  registration_ip text,
  registration_ip_at bigint,
  tutorial_completed boolean default false,
  tutorial_areas_seen jsonb default '{}'::jsonb,
  referrer_id uuid references public.users(id) on delete set null,
  referral_linked_at bigint,
  referral_first_machine_coupon_reward_granted boolean default false,
  referral_first_machine_points_granted boolean default false,
  referral_first_purchase_discount_eligible boolean default false,
  referral_first_purchase_discount_used boolean default false,
  referral_points integer default 0,
  fragments jsonb default '{}'::jsonb,
  meta_bot_expires_at bigint,
  meta_bot_last_run_at bigint,
  meta_bot_enabled boolean default false,
  farm_extra_slots integer default 0,
  loot_roulette_spend_since_machine integer default 0,
  withdrawal_address text,
  withdrawal_network text,
  withdraw_pin_set_at bigint,
  withdraw_pin_hash text,
  blocked boolean default false,
  blocked_at bigint,
  blocked_reason text,
  blocked_by text,
  withdrawals_blocked boolean default false,
  withdrawals_blocked_at bigint,
  withdrawals_blocked_by text,
  withdrawals_payout_paused boolean default false,
  withdrawals_payout_paused_at bigint,
  withdrawals_payout_paused_by text,
  withdraw_bypass_new_account_lock boolean default false,
  withdraw_bypass_new_account_lock_at bigint,
  withdraw_bypass_new_account_lock_by text,
  mcm_transfer_bypass_age_lock boolean default false,
  mcm_transfer_bypass_age_lock_at bigint,
  mcm_transfer_bypass_age_lock_by text,
  game_server_id text default 'europe',
  game_server_updated_at bigint,
  storm_shield_until bigint,
  tornado_shield_until bigint,
  blizzard_shield_until bigint,
  sandstorm_shield_until bigint,
  balance numeric(20, 8) default 0 not null,
  coupons integer default 0 not null,
  has_recharged boolean default false,
  welcome_bonus_claimed boolean default false,
  total_deposited_mcm numeric(20, 8) default 0,
  created_at bigint not null,
  updated_at bigint not null
);

create index idx_users_nickname_lower on public.users (nickname_lower);
create index idx_users_referrer on public.users (referrer_id);
create index idx_users_email on public.users (email);

-- ============================================================
-- FARMS (equipos ASIC instalados)
-- ============================================================
create table public.farms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  asics jsonb default '[]'::jsonb,
  total_production numeric(20, 8) default 0,
  total_energy_cost numeric(20, 8) default 0,
  created_at bigint not null,
  updated_at bigint not null,
  unique (user_id)
);

-- ============================================================
-- INVENTORY (máquinas y cajas sin abrir)
-- ============================================================
create table public.inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  machines jsonb default '[]'::jsonb,
  unopened_boxes jsonb default '{}'::jsonb,
  consumables jsonb default '{}'::jsonb,
  updated_at bigint not null,
  unique (user_id)
);

-- ============================================================
-- MARKETPLACE LISTINGS
-- ============================================================
create table public.marketplace_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.users(id) on delete cascade,
  seller_email text,
  asic jsonb not null,
  asking_price numeric(20, 8) not null,
  suggested_price numeric(20, 8) not null,
  listed_at bigint not null,
  status text default 'active',
  created_at bigint not null
);

create index idx_listings_seller on public.marketplace_listings (seller_id);
create index idx_listings_status on public.marketplace_listings (status);

-- ============================================================
-- ECONOMY LEDGER (historial de transacciones)
-- ============================================================
create table public.economy_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  action text not null,
  amount numeric(20, 8) not null,
  balance_after numeric(20, 8) not null,
  asic_id text,
  request jsonb,
  ts bigint not null,
  created_at bigint not null
);

create index idx_ledger_user on public.economy_ledger (user_id, ts desc);

-- ============================================================
-- WITHDRAWALS (retiros)
-- ============================================================
create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  amount_mcm numeric(20, 8) not null,
  fee_mcm numeric(20, 8) not null,
  net_mcm numeric(20, 8) not null,
  balance_after numeric(20, 8) not null,
  status text not null default 'pending',
  requested_at bigint not null,
  process_at bigint not null,
  completed_at bigint,
  refunded_at bigint,
  payout_network text,
  payout_address text,
  payout_status text,
  payout_tx_hash text,
  failure_reason text,
  payout_user_paused boolean default false,
  payout_user_paused_at bigint,
  created_at bigint not null,
  updated_at bigint not null
);

create index idx_withdrawals_user on public.withdrawals (user_id, requested_at desc);
create index idx_withdrawals_status on public.withdrawals (status);

-- ============================================================
-- CRYPTO DEPOSITS
-- ============================================================
create table public.crypto_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  order_id text not null,
  asset text not null,
  pay_currency text not null,
  network text not null,
  amount_usd numeric(20, 8) not null,
  amount_mcm numeric(20, 8) not null,
  pay_amount numeric(20, 8) not null,
  pay_address text not null,
  payment_id text not null,
  payment_status text not null default 'new',
  credited boolean default false,
  credited_at bigint,
  invoice_url text,
  provider text default 'paykassa',
  expires_at bigint not null,
  created_at bigint not null,
  updated_at bigint not null
);

create index idx_deposits_user on public.crypto_deposits (user_id, created_at desc);
create index idx_deposits_payment_id on public.crypto_deposits (payment_id);
create index idx_deposits_order_id on public.crypto_deposits (order_id);

-- ============================================================
-- REFERRAL RELATIONS
-- ============================================================
create table public.referral_relations (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.users(id) on delete cascade,
  referred_uid uuid not null references public.users(id) on delete cascade,
  referred_nickname text,
  pending_mcm numeric(20, 8) default 0,
  total_accrued_mcm numeric(20, 8) default 0,
  linked_at bigint not null,
  last_accrual_at bigint,
  expires_at bigint not null,
  created_at bigint not null,
  updated_at bigint not null,
  unique (referrer_id, referred_uid)
);

create index idx_referrals_referrer on public.referral_relations (referrer_id);
create index idx_referrals_referred on public.referral_relations (referred_uid);

-- ============================================================
-- USER NOTIFICATIONS
-- ============================================================
create table public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null,
  read boolean default false,
  params jsonb default '{}'::jsonb,
  created_at bigint not null,
  read_at bigint
);

create index idx_notifications_user on public.user_notifications (user_id, created_at desc);

-- ============================================================
-- USER TRANSACTIONS (marketplace/transferencias)
-- ============================================================
create table public.user_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null,
  amount_mcm numeric(20, 8) not null,
  status text default 'completed',
  description text,
  machine_type text,
  listing_id text,
  asic_id text,
  counterparty_uid uuid,
  transfer_id text,
  created_at bigint not null
);

create index idx_user_tx_user on public.user_transactions (user_id, created_at desc);

-- ============================================================
-- FARM JOBS (trabajos entre jugadores)
-- ============================================================
create table public.farm_job_requests (
  id uuid primary key default gen_random_uuid(),
  owner_uid uuid not null references public.users(id) on delete cascade,
  worker_uid uuid not null references public.users(id) on delete cascade,
  owner_nickname text,
  worker_nickname text,
  fee_mcm numeric(20, 8) not null,
  status text not null default 'pending',
  created_at bigint not null,
  updated_at bigint not null
);

create table public.farm_job_assignments (
  id uuid primary key default gen_random_uuid(),
  owner_uid uuid not null references public.users(id) on delete cascade,
  worker_uid uuid not null references public.users(id) on delete cascade,
  owner_nickname text,
  worker_nickname text,
  fee_mcm numeric(20, 8) not null,
  active boolean default true,
  last_run_at bigint,
  next_action_at bigint,
  created_at bigint not null,
  updated_at bigint not null
);

create index idx_farm_jobs_owner on public.farm_job_assignments (owner_uid);
create index idx_farm_jobs_worker on public.farm_job_assignments (worker_uid);

-- ============================================================
-- CONFIG (clave-valor global)
-- ============================================================
create table public.config (
  key text primary key,
  value jsonb not null,
  updated_at bigint not null
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.users enable row level security;
alter table public.farms enable row level security;
alter table public.inventory enable row level security;
alter table public.marketplace_listings enable row level security;
alter table public.economy_ledger enable row level security;
alter table public.withdrawals enable row level security;
alter table public.crypto_deposits enable row level security;
alter table public.referral_relations enable row level security;
alter table public.user_notifications enable row level security;
alter table public.user_transactions enable row level security;
alter table public.farm_job_requests enable row level security;
alter table public.farm_job_assignments enable row level security;
alter table public.config enable row level security;

-- Usuarios solo ven su propio perfil
create policy "users_select_own" on public.users
  for select using (auth.uid() = auth_uid);

create policy "users_update_own" on public.users
  for update using (auth.uid() = auth_uid);

-- Farms: solo el dueño
create policy "farms_select_own" on public.farms
  for select using (auth.uid() = (select auth_uid from public.users where id = user_id));

create policy "farms_update_own" on public.farms
  for update using (auth.uid() = (select auth_uid from public.users where id = user_id));

-- Inventory: solo el dueño
create policy "inventory_select_own" on public.inventory
  for select using (auth.uid() = (select auth_uid from public.users where id = user_id));

-- Marketplace: visible para todos (solo lectura)
create policy "listings_select_public" on public.marketplace_listings
  for select using (true);

-- Ledger: solo el dueño
create policy "ledger_select_own" on public.economy_ledger
  for select using (auth.uid() = (select auth_uid from public.users where id = user_id));

-- Withdrawals: solo el dueño
create policy "withdrawals_select_own" on public.withdrawals
  for select using (auth.uid() = (select auth_uid from public.users where id = user_id));

-- Deposits: solo el dueño
create policy "deposits_select_own" on public.crypto_deposits
  for select using (auth.uid() = (select auth_uid from public.users where id = user_id));

-- Referrals: solo el referidor
create policy "referrals_select_own" on public.referral_relations
  for select using (auth.uid() = (select auth_uid from public.users where id = referrer_id));

-- Notifications: solo el dueño
create policy "notifications_select_own" on public.user_notifications
  for select using (auth.uid() = (select auth_uid from public.users where id = user_id));

-- Transactions: solo el dueño
create policy "tx_select_own" on public.user_transactions
  for select using (auth.uid() = (select auth_uid from public.users where id = user_id));

-- Config: solo lectura pública (valores no sensibles)
create policy "config_select_public" on public.config
  for select using (true);

-- ============================================================
-- FUNCIÓN: crear perfil de usuario al registrarse (trigger)
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (
    auth_uid, email, nickname, created_at, updated_at
  ) values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'nickname', split_part(new.email, '@', 1)),
    extract(epoch from now()) * 1000,
    extract(epoch from now()) * 1000
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
