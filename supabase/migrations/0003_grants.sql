-- ============================================================
-- GRANT privileges para los roles de Supabase.
-- Sin estos grants, el frontend (anon/authenticated) y las Edge
-- Functions (service_role) reciben "permission denied".
-- ============================================================

-- service_role: acceso total a todas las tablas (lo usan las Edge Functions)
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- anon: lecturas públicas (marketplace, config, leaderboard, etc.)
-- Las políticas RLS de 0001/0002 restringen filas por auth.uid().
grant select on all tables in schema public to anon;

-- authenticated: select de todo + insert/update propios
-- (las políticas RLS de las migraciones 0001/0002 restringen filas por auth.uid())
grant select on all tables in schema public to authenticated;
grant insert, update on public.users to authenticated;
grant insert, update on public.farms to authenticated;
grant insert, update on public.inventory to authenticated;
grant insert, update on public.marketplace_listings to authenticated;
grant insert, update on public.economy_ledger to authenticated;
grant insert, update on public.withdrawals to authenticated;
grant insert, update on public.crypto_deposits to authenticated;
grant insert, update on public.referral_relations to authenticated;
grant insert, update on public.user_notifications to authenticated;
grant insert, update on public.user_transactions to authenticated;
grant insert, update on public.farm_job_requests to authenticated;
grant insert, update on public.farm_job_assignments to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Realtime: los roles necesitan poder leer para las suscripciones.
-- DO block para que sea idempotente (evita "already member of publication").
do $$
declare
  tbl text;
begin
  foreach tbl in array array['users','farms','inventory','marketplace_listings','withdrawals','crypto_deposits','user_notifications','user_transactions','config'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then null;
    end;
  end loop;
end
$$;