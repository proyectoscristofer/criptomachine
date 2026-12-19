/// <reference lib="deno.ns" />
// deleteSimPlayer — elimina un jugador simulado (solo admin).
// Equivalente a la Cloud Function deleteSimPlayer de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query, transaction } from '../_shared/db.ts';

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

    if (!simUid) {
      return new Response(JSON.stringify({ error: 'uid requerido' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [simUid]);
        if (rows.length === 0) throw new Error('Jugador no encontrado');
        const sim = rows[0].data as unknown as { isSim?: boolean };
        if (sim.isSim !== true) {
          throw new Error('Solo se pueden eliminar jugadores simulados');
        }

        await exec('DELETE FROM public.users WHERE id = $1', [simUid]);
        await exec('DELETE FROM public.farms WHERE id = $1', [simUid]);
        await exec('DELETE FROM public.inventory WHERE id = $1', [simUid]);

        return { success: true, message: 'Jugador simulado eliminado' };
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
