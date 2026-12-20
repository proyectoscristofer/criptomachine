/// <reference lib="deno.ns" />
// getServerPresence — presencia de jugadores por servidor.
// Equivalente a la Cloud Function getServerPresence de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

type GameServerId = 'asia' | 'europe' | 'latam';

const GAME_SERVERS: GameServerId[] = ['asia', 'europe', 'latam'];

const LOAD_CAP: Record<GameServerId, number> = { asia: 60, europe: 26, latam: 26 };
const BASE_LOAD: Record<GameServerId, number> = { asia: 47, europe: 14, latam: 11 };

function hourWiggle(serverId: GameServerId, now = Date.now()): number {
  const hour = new Date(now).getUTCHours();
  const seed = serverId.charCodeAt(0) + hour * 7;
  return Math.sin(seed * 0.41) * 3 + Math.cos(seed * 0.17) * 2;
}

function computeServerLoadPercent(
  serverId: GameServerId,
  simCount: number,
  now = Date.now()
): number {
  const cap = LOAD_CAP[serverId];
  const floor = 6;
  const raw = BASE_LOAD[serverId] + simCount * 0.8 + hourWiggle(serverId, now);
  return Math.round(Math.min(cap, Math.max(floor, raw)));
}

interface UserDoc {
  uid: string;
  gameServerId?: string;
  isSim?: boolean;
  [key: string]: unknown;
}

interface ServerPresenceData {
  asia: { simCount: number; loadPercent: number };
  europe: { simCount: number; loadPercent: number };
  latam: { simCount: number; loadPercent: number };
  updatedAt: number;
}

function fallbackPresence(now = Date.now()): ServerPresenceData {
  return {
    asia: { simCount: 0, loadPercent: computeServerLoadPercent('asia', 0, now) },
    europe: { simCount: 0, loadPercent: computeServerLoadPercent('europe', 0, now) },
    latam: { simCount: 0, loadPercent: computeServerLoadPercent('latam', 0, now) },
    updatedAt: now,
  };
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST' && req.method !== 'GET') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;
    void user;

    try {
      const rows = await query<{ data: UserDoc }>('SELECT data FROM public.users');
      const counts: Record<GameServerId, number> = { asia: 0, europe: 0, latam: 0 };
      for (const row of rows) {
        const serverId = row.data.gameServerId as GameServerId;
        if (GAME_SERVERS.includes(serverId)) {
          counts[serverId] += 1;
        }
      }

      const now = Date.now();
      const presence: ServerPresenceData = {
        asia: { simCount: counts.asia, loadPercent: computeServerLoadPercent('asia', counts.asia, now) },
        europe: { simCount: counts.europe, loadPercent: computeServerLoadPercent('europe', counts.europe, now) },
        latam: { simCount: counts.latam, loadPercent: computeServerLoadPercent('latam', counts.latam, now) },
        updatedAt: now,
      };

      return new Response(JSON.stringify({ success: true, data: presence }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      console.error('getServerPresence error:', msg);
      return new Response(JSON.stringify({ success: true, data: fallbackPresence() }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);