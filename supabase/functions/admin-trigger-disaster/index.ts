/// <reference lib="deno.ns" />
// adminTriggerNaturalDisaster — activa un desastre natural (solo admin).
// Equivalente a la Cloud Function adminTriggerNaturalDisaster de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { setDoc } from '../_shared/db.ts';

const DISASTER_TYPES = ['blizzard', 'storm', 'sandstorm', 'tornado'];
const DISASTER_DURATION_MS = 24 * 60 * 60 * 1000; // 24h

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
    const type = String(body.type ?? '');

    if (!DISASTER_TYPES.includes(type)) {
      return new Response(JSON.stringify({ error: 'Tipo de desastre inválido' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const now = Date.now();
      const disaster = {
        type,
        startedAt: now,
        endsAt: now + DISASTER_DURATION_MS,
        triggeredAt: now,
        triggeredBy: user.email ?? user.uid,
      };

      await setDoc('public.config', 'naturalDisaster', disaster);

      return new Response(
        JSON.stringify({ success: true, message: `Desastre ${type} activado`, data: disaster }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
