/// <reference lib="deno.ns" />
// getReferralFirstPurchasePromoAdmin — lista usuarios en promo de primera compra (admin).
// Equivalente a la Cloud Function getReferralFirstPurchasePromoAdmin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { getDoc } from '../_shared/db.ts';

interface PromoUser {
  uid: string;
  nickname: string;
  addedAt: number;
  addedBy: string;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const adminOrRes = await requireAdmin(user);
    if (adminOrRes instanceof Response) return adminOrRes;

    try {
      const doc = await getDoc<{ users?: PromoUser[] }>('public.config', 'referralFirstPurchasePromo');
      const users = (doc?.users ?? []).sort((a, b) => b.addedAt - a.addedAt);

      return new Response(
        JSON.stringify({ success: true, data: { users, total: users.length } }),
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