/// <reference lib="deno.ns" />
// getServerLeaderboard — devuelve el ranking de jugadores.
// Equivalente a la Cloud Function getServerLeaderboard de Firebase.

import { withCors } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

interface UserDoc {
  uid: string;
  nickname?: string;
  balance: number;
  totalProduction?: number;
  [key: string]: unknown;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const url = new URL(req.url);
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') ?? 20)));
    const serverId = url.searchParams.get('server') ?? 'europe';

    try {
      const rows = await query<{ data: UserDoc }>(
        "SELECT data FROM public.users WHERE data->>'gameServerId' = $1 ORDER BY (data->>'balance')::numeric DESC LIMIT $2",
        [serverId, limit]
      );

      const leaderboard = rows.map((r, i) => ({
        rank: i + 1,
        nickname: r.data.nickname ?? 'Anónimo',
        balance: Number(r.data.balance ?? 0),
        uid: r.data.uid,
      }));

      return new Response(JSON.stringify({ success: true, data: { leaderboard } }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
