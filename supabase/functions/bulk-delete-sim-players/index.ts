/// <reference lib="deno.ns" />
// bulkDeleteSimPlayers — elimina varios jugadores simulados (solo admin).
// Equivalente a la Cloud Function bulkDeleteSimPlayers de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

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
    const uids: string[] = Array.isArray(body.uids)
      ? body.uids.map(String).filter(Boolean)
      : [];

    if (uids.length === 0 || uids.length > 100) {
      return new Response(JSON.stringify({ error: 'Entre 1 y 100 uids requeridos' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        let deleted = 0;
        for (const uid of uids) {
          const rows = await exec('SELECT data FROM public.users WHERE id = $1', [uid]);
          if (rows.length === 0) continue;
          const sim = rows[0].data as unknown as { isSim?: boolean };
          if (sim.isSim !== true) continue;

          await exec('DELETE FROM public.users WHERE id = $1', [uid]);
          await exec('DELETE FROM public.farms WHERE id = $1', [uid]);
          await exec('DELETE FROM public.inventory WHERE id = $1', [uid]);
          deleted++;
        }
        return { success: true, message: `${deleted} jugadores eliminados`, data: { deleted } };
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
