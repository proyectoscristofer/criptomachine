/// <reference lib="deno.ns" />
// adminSetUserBalance — establece el balance de un usuario (solo admin).
// Equivalente a la Cloud Function adminSetUserBalance de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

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

    const adminOrRes = await requireAdmin(user);
    if (adminOrRes instanceof Response) return adminOrRes;

    const body = await req.json().catch(() => ({}));
    const targetUid = String(body.uid ?? '');
    const balance = round2(Number(body.balance));

    if (!targetUid || !Number.isFinite(balance) || balance < 0) {
      return new Response(JSON.stringify({ error: 'uid y balance requeridos' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [targetUid]);
        if (rows.length === 0) throw new Error('Usuario no encontrado');
        const target = rows[0].data as unknown as UserDoc;

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [targetUid, JSON.stringify({ ...target, balance, updatedAt: Date.now() })]
        );

        return { success: true, message: 'Balance actualizado', data: { uid: targetUid, balance } };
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
