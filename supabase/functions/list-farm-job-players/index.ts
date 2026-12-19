/// <reference lib="deno.ns" />
// listFarmJobPlayers — lista jugadores disponibles como trabajadores.
// Equivalente a la Cloud Function listFarmJobPlayers de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

const MAX_PLAYERS = 200;

interface UserDoc {
  uid: string;
  nickname?: string;
  gameServerId?: string;
  blocked?: boolean;
  [key: string]: unknown;
}

interface FarmJobProfile {
  uid: string;
  availableAsWorker: boolean;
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

    const url = new URL(req.url);
    const serverId = url.searchParams.get('serverId') ?? 'europe';
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();

    try {
      const [userRows, profileRows] = await Promise.all([
        query<{ data: UserDoc }>('SELECT data FROM public.users'),
        query<{ data: FarmJobProfile }>('SELECT data FROM public.farm_job_requests'),
      ]);

      const available = new Map<string, boolean>();
      for (const p of profileRows) {
        available.set(p.data.uid, p.data.availableAsWorker === true);
      }

      const players = userRows
        .map((r) => r.data)
        .filter((u) => {
          if (u.blocked === true) return false;
          const nickname = String(u.nickname ?? '').trim();
          if (!nickname) return false;
          const assigned = u.gameServerId;
          if (assigned && assigned !== serverId) return false;
          if (search && !nickname.toLowerCase().includes(search)) return false;
          return true;
        })
        .map((u) => ({
          uid: u.uid,
          nickname: u.nickname,
          availableAsWorker: available.get(u.uid) === true,
          isSelf: u.uid === user.uid,
        }))
        .sort((a, b) => {
          if (a.availableAsWorker !== b.availableAsWorker) return a.availableAsWorker ? -1 : 1;
          return a.nickname.localeCompare(b.nickname);
        })
        .slice(0, MAX_PLAYERS);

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
