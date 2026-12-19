/// <reference lib="deno.ns" />
// adminRechargeMcm — recarga MCM a un usuario (solo admin).
// Equivalente a la Cloud Function adminRechargeMcm de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

interface UserDoc {
  uid: string;
  balance: number;
  hasRecharged?: boolean;
  totalDepositedMcm?: number;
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

    const adminOrRes = await requireAdmin(user);
    if (adminOrRes instanceof Response) return adminOrRes;

    const body = await req.json().catch(() => ({}));
    const targetUid = String(body.uid ?? '');
    const amountMcm = round2(Number(body.amountMcm ?? body.amountUsd));

    if (!targetUid || !Number.isFinite(amountMcm) || amountMcm <= 0) {
      return new Response(JSON.stringify({ error: 'uid y amountMcm requeridos' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [targetUid]);
        if (rows.length === 0) throw new Error('Usuario no encontrado');
        const target = rows[0].data as unknown as UserDoc;

        const newBalance = round2((target.balance ?? 0) + amountMcm);
        const updates: Record<string, unknown> = {
          ...target,
          balance: newBalance,
          hasRecharged: true,
          totalDepositedMcm: round2((target.totalDepositedMcm ?? 0) + amountMcm),
          updatedAt: Date.now(),
        };

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [targetUid, JSON.stringify(updates)]
        );

        return { success: true, message: 'MCM recargados', data: { uid: targetUid, amountMcm, newBalance } };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
