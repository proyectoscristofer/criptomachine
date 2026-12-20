/// <reference lib="deno.ns" />
// getNaturalDisasterAdmin — lee el desastre natural activo (admin).
// Equivalente a la Cloud Function getNaturalDisasterAdmin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { getDoc } from '../_shared/db.ts';

interface ActiveNaturalDisasterDoc {
  type: string;
  startedAt: number;
  endsAt: number;
  triggeredBy?: string;
  triggeredAt?: number;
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
      const disaster = await getDoc<ActiveNaturalDisasterDoc>('public.config', 'naturalDisaster');
      if (!disaster) {
        return new Response(JSON.stringify({ success: true, data: { active: null } }), {
          status: 200, headers: { 'Content-Type': 'application/json' },
        });
      }
      if (Date.now() >= (disaster.endsAt ?? 0)) {
        return new Response(JSON.stringify({ success: true, data: { active: null, expired: disaster } }), {
          status: 200, headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ success: true, data: { active: disaster } }), {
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