/// <reference lib="deno.ns" />
// syncGameServer — sincroniza la población de servidores de juego.
// Equivalente a la Cloud Function syncGameServer de Firebase.

import { withCors } from '../_shared/auth.ts';
import { query, setDoc } from '../_shared/db.ts';

interface UserDoc {
  uid: string;
  gameServerId?: string;
  [key: string]: unknown;
}

const GAME_SERVERS = ['europe', 'asia', 'americas'];

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST' && req.method !== 'GET') {
      return new Response('Method not allowed', { status: 405 });
    }

    const authHeader = req.headers.get('authorization') ?? '';
    const cronSecret = Deno.env.get('CRON_SECRET') ?? '';
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return new Response('Unauthorized', { status: 401 });
    }

    try {
      const rows = await query<{ data: UserDoc }>('SELECT data FROM public.users');

      const population: Record<string, number> = {};
      for (const server of GAME_SERVERS) population[server] = 0;
      for (const row of rows) {
        const server = row.data.gameServerId ?? 'europe';
        population[server] = (population[server] ?? 0) + 1;
      }

      const snapshot = {
        updatedAt: Date.now(),
        population,
        totalPlayers: rows.length,
      };
      await setDoc('public.config', 'gameServerPopulation', snapshot);

      return new Response(JSON.stringify({ success: true, data: snapshot }), {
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
