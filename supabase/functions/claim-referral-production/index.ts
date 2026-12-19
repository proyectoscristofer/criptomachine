/// <reference lib="deno.ns" />
// claimReferralProductionEarnings — reclama las ganancias acumuladas de referidos.
// Equivalente a la Cloud Function claimReferralProductionEarnings de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

interface ReferralRelation {
  referrerId: string;
  referredUid: string;
  referredNickname: string;
  pendingMcm: number;
  totalAccruedMcm: number;
  linkedAt: number;
  expiresAt: number;
  lastAccrualAt: number;
  [key: string]: unknown;
}

interface UserDoc {
  uid: string;
  balance: number;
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

    try {
      const result = await transaction(async (exec) => {
        const relRows = await exec(
          "SELECT id, data FROM public.referral_relations WHERE data->>'referrerId' = $1 AND (data->>'pendingMcm')::numeric > 0",
          [user.uid]
        );

        let totalClaimed = 0;
        for (const row of relRows) {
          const relId = String(row.id);
          const rel = row.data as unknown as ReferralRelation;
          const pending = Number(rel.pendingMcm ?? 0);
          if (pending <= 0) continue;

          totalClaimed = round2(totalClaimed + pending);
          const updated: ReferralRelation = {
            ...rel,
            pendingMcm: 0,
            totalAccruedMcm: round2((rel.totalAccruedMcm ?? 0) + pending),
            lastAccrualAt: Date.now(),
          };
          await exec(
            `INSERT INTO public.referral_relations (id, data) VALUES ($1, $2::jsonb)
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
            [relId, JSON.stringify(updated)]
          );
        }

        if (totalClaimed <= 0) {
          return { success: true, message: 'No hay ganancias pendientes', data: { claimed: 0 } };
        }

        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('User not found');
        const userData = userRows[0].data as unknown as UserDoc;

        const newBalance = round2((userData.balance ?? 0) + totalClaimed);
        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...userData, balance: newBalance, updatedAt: Date.now() })]
        );

        return { success: true, message: 'Ganancias reclamadas', data: { claimed: totalClaimed, newBalance } };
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
