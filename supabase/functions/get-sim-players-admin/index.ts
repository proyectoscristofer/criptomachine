/// <reference lib="deno.ns" />
// getSimPlayersAdmin — lista jugadores simulados (solo admin).
// Equivalente a la Cloud Function getSimPlayersAdmin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

interface SimPlayerDoc {
  uid: string;
  nickname: string;
  isSim: boolean;
  [key: string]: unknown;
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
      const rows = await query<{ data: SimPlayerDoc }>(
        "SELECT data FROM public.users WHERE data->>'isSim' = 'true' ORDER BY data->>'createdAt' DESC"
      );
      const players = rows.map((r) => r.data);

      return new Response(JSON.stringify({ success: true, data: { players } }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
