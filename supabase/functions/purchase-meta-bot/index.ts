/// <reference lib="deno.ns" />
// purchaseMetaBot — compra/renueva el Meta Bot.
// Equivalente a la Cloud Function purchaseMetaBot de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

const META_BOT_PRICE = 100;
const META_BOT_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 días
const META_BOT_PERMANENT_EXPIRY = 9999999999999;

interface UserDoc {
  uid: string;
  balance: number;
  metaBotExpiresAt?: number;
  metaBotEnabled?: boolean;
  [key: string]: unknown;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const body = await req.json().catch(() => ({}));
    const permanent = body.permanent === true;

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('User not found');
        const userData = userRows[0].data as unknown as UserDoc;

        if ((userData.balance ?? 0) < META_BOT_PRICE) {
          throw new Error('Saldo insuficiente');
        }

        const now = Date.now();
        const currentExpiry = userData.metaBotExpiresAt ?? 0;
        const base = Math.max(now, currentExpiry);
        const newExpiry = permanent ? META_BOT_PERMANENT_EXPIRY : base + META_BOT_DURATION_MS;
        const newBalance = round2((userData.balance ?? 0) - META_BOT_PRICE);

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({
            ...userData,
            balance: newBalance,
            metaBotExpiresAt: newExpiry,
            metaBotEnabled: true,
            updatedAt: now,
          })]
        );

        return {
          success: true,
          message: 'Meta Bot activado',
          data: { metaBotExpiresAt: newExpiry, newBalance },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
