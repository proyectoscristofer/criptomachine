-- ============================================================
-- Fix: trigger handle_new_user insertaba users sin id (NOT NULL).
-- users.id es text (adaptador Firestore→Postgres), sin default.
-- Ahora usa new.id (uuid del auth.users) como id del perfil, de
-- modo que id == auth_uid y el frontend puede leer/actualizar
-- con data->>'uid' = auth.uid().
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (
    id,
    auth_uid,
    email,
    nickname,
    data,
    created_at,
    updated_at
  ) values (
    new.id::text,
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'nickname', split_part(new.email, '@', 1)),
    jsonb_build_object(
      'uid', new.id::text,
      'email', new.email,
      'balance', 0,
      'coupons', 0,
      'hasRecharged', false,
      'welcomeBonusClaimed', false,
      'profileComplete', false,
      'tutorialCompleted', false,
      'tutorialAreasSeen', '{}'::jsonb,
      'createdAt', extract(epoch from now()) * 1000,
      'updatedAt', extract(epoch from now()) * 1000
    ),
    extract(epoch from now()) * 1000,
    extract(epoch from now()) * 1000
  );
  return new;
end;
$$;

-- Recrear el trigger (por si acaso)
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();