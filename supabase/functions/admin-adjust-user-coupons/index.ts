/// <reference lib="deno.ns" />
// adminAdjustUserCoupons — admin ajusta cupones de un usuario.
// Equivalente a la Cloud Function adminAdjustUserCoupons de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

const MAX_ADMIN_COUPONS_ADD = 100_000;
const MAX_ADMIN_COUPONS_SET = 1_000_000;

interface UserDoc {
  coupons?: number;
  [key: string]: unknown;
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
    const mode = String(body.mode ?? '').trim();
    const amount = Number(body.amount);
    const note = String(body.note ?? '').trim().slice(0, 200);

    if (!uid) {
      return new Response(JSON.stringify({ error: 'uid required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (mode !== 'add' && mode !== 'set') {
      return new Response(JSON.stringify({ error: 'Invalid mode' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!Number.isInteger(amount)) {
      return new Response(JSON.stringify({ error: 'Invalid coupon amount' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (mode === 'add' && (amount <= 0 || amount > MAX_ADMIN_COUPONS_ADD)) {
      return new Response(JSON.stringify({ error: 'Invalid coupon amount' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (mode === 'set' && (amount < 0 || amount > MAX_ADMIN_COUPONS_SET)) {
      return new Response(JSON.stringify({ error: 'Invalid coupon amount' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [uid]);
        if (rows.length === 0) throw new Error('User not found');
        const userData = rows[0].data as unknown as UserDoc;

        const now = Date.now();
        const previousCoupons = userData.coupons ?? 0;
        const newCoupons = mode === 'add' ? previousCoupons + amount : amount;

        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [uid, JSON.stringify({ ...userData, coupons: newCoupons, updatedAt: now })]
        );

        const delta = newCoupons - previousCoupons;
        return { success: true, data: { uid, previousCoupons, newCoupons, delta }, message: 'Coupons updated' };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: msg.includes('not found') ? 404 : 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);