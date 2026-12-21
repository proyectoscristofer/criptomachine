-- ============================================================
-- Políticas RLS de UPDATE/INSERT para tablas que el frontend
-- modifica directamente (vía supabase.from().upsert()).
-- El adaptador guarda el uid en data->>'uid', por eso se filtra
-- con auth.uid()::text = data->>'uid'.
-- ============================================================

-- Inventory: el usuario solo puede insertar/actualizar su propio inventario
drop policy if exists "inventory_insert_own" on public.inventory;
create policy "inventory_insert_own" on public.inventory
  for insert with check (auth.uid()::text = data->>'uid');

drop policy if exists "inventory_update_own" on public.inventory;
create policy "inventory_update_own" on public.inventory
  for update using (auth.uid()::text = data->>'uid');

-- Notificaciones: el usuario puede marcar las suyas como leídas
drop policy if exists "notifications_insert_own" on public.user_notifications;
create policy "notifications_insert_own" on public.user_notifications
  for insert with check (auth.uid()::text = data->>'uid');

drop policy if exists "notifications_update_own" on public.user_notifications;
create policy "notifications_update_own" on public.user_notifications
  for update using (auth.uid()::text = data->>'uid');