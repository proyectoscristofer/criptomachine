/// <reference lib="deno.ns" />
// removeReferralFirstPurchasePromoUser — elimina un usuario de la promo (admin).
// Equivalente a la Cloud Function removeReferralFirstPurchasePromoUser de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { getDoc, setDoc } from '../_shared/db.ts';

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
    const uid = String(body.uid ?? '').trim();
    if (!uid) {
      return new Response(JSON.stringify({ error: 'uid required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const doc = await getDoc<{ users?: PromoUser[] }>('public.config', 'referralFirstPurchasePromo');
      const users = doc?.users ?? [];
      const filtered = users.filter((u) => u.uid !== uid);

      if (filtered.length === users.length) {
        return new Response(
          JSON.stringify({ success: false, message: 'El usuario no está en la lista promo.', error: 'NOT_FOUND' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      await setDoc('public.config', 'referralFirstPurchasePromo', { users: filtered });

      return new Response(
        JSON.stringify({ success: true, message: 'Usuario eliminado de la promo de primera compra.' }),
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