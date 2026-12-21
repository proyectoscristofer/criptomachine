/// <reference lib="deno.ns" />
// addReferralFirstPurchasePromoUser — agrega un usuario (por nickname) a la promo (admin).
// Equivalente a la Cloud Function addReferralFirstPurchasePromoUser de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { getDoc, setDoc, query } from '../_shared/db.ts';

interface PromoUser {
  uid: string;
  nickname: string;
  addedAt: number;
  addedBy: string;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const adminOrRes = await requireAdmin(user);
    if (adminOrRes instanceof Response) return adminOrRes;

    const body = await req.json().catch(() => ({}));
    const nickname = String(body.nickname ?? '').trim().toLowerCase();
    if (!nickname) {
      return new Response(JSON.stringify({ error: 'nickname required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      // Buscar usuario por nickname (case-insensitive).
      const userRows = await query<{ id: string; data: { uid?: string; nickname?: string } }>(
        "SELECT id, data FROM public.users WHERE lower(data->>'nickname') = $1 LIMIT 1",
        [nickname]
      );
      if (userRows.length === 0) {
        return new Response(
          JSON.stringify({ success: false, message: 'Usuario no encontrado con ese nickname.', error: 'USER_NOT_FOUND' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      const target = userRows[0];
      const uid = String(target.data.uid ?? target.id);

      const doc = await getDoc<{ users?: PromoUser[] }>('public.config', 'referralFirstPurchasePromo');
      const users = doc?.users ?? [];
      if (users.some((u) => u.uid === uid)) {
        return new Response(
          JSON.stringify({ success: false, message: 'El usuario ya está en la lista promo.', error: 'ALREADY_EXISTS' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const newUser: PromoUser = {
        uid,
        nickname: target.data.nickname ?? nickname,
        addedAt: Date.now(),
        addedBy: user.uid,
      };
      await setDoc('public.config', 'referralFirstPurchasePromo', { users: [...users, newUser] });

      return new Response(
        JSON.stringify({ success: true, message: 'Usuario agregado a la promo de primera compra.', data: newUser }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);