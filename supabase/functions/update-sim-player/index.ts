/// <reference lib="deno.ns" />
// updateSimPlayer — actualiza un jugador simulado (solo admin).
// Equivalente a la Cloud Function updateSimPlayer de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

interface SimPlayerDoc {
  uid: string;
  nickname?: string;
  balance?: number;
  isSim?: boolean;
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
    const simUid = String(body.uid ?? '');
    const patch: Record<string, unknown> = {};
    if (body.nickname !== undefined) patch.nickname = String(body.nickname);
    if (body.balance !== undefined) patch.balance = Number(body.balance);

    if (!simUid) {
      return new Response(JSON.stringify({ error: 'uid requerido' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [simUid]);
        if (rows.length === 0) throw new Error('Jugador no encontrado');
        const sim = rows[0].data as unknown as SimPlayerDoc;
        if (sim.isSim !== true) {
          throw new Error('Solo se pueden actualizar jugadores simulados');
        }

        const updated: Record<string, unknown> = { ...sim, ...patch, updatedAt: Date.now() };
        if (patch.nickname) {
          updated.nicknameLower = String(patch.nickname).toLowerCase();
        }

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [simUid, JSON.stringify(updated)]
        );

        return { success: true, message: 'Jugador simulado actualizado' };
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
