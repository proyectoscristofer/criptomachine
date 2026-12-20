/// <reference lib="deno.ns" />
// adminClearNaturalDisaster — borra el desastre natural activo (admin).
// Equivalente a la Cloud Function adminClearNaturalDisaster de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { getDoc, query } from '../_shared/db.ts';
import { recalcFarmTotalsFromAsics } from '../_shared/economy.ts';

interface ActiveNaturalDisasterDoc {
  type: string;
  startedAt: number;
  endsAt: number;
  triggeredBy?: string;
  triggeredAt?: number;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { id: string; type: string; status: string; production: number; energyCost: number; disasterPaused?: boolean }>;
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

    try {
      const previous = await getDoc<ActiveNaturalDisasterDoc>('public.config', 'naturalDisaster');
      if (!previous) {
        return new Response(JSON.stringify({ success: true, data: { cleared: false }, message: 'No active disaster' }), {
          status: 200, headers: { 'Content-Type': 'application/json' },
        });
      }

      // Limpiar disasterPaused de todas las granjas
      const farmRows = await query<{ id: string; data: FarmDoc }>('SELECT id, data FROM public.farms');
      let farmsUpdated = 0;
      for (const row of farmRows) {
        const farm = row.data;
        const changed = farm.asics.some((a) => a.disasterPaused === true);
        if (!changed) continue;
        const updatedAsics = farm.asics.map((a) => {
          const next = { ...a };
          delete next.disasterPaused;
          return next;
        });
        const totals = recalcFarmTotalsFromAsics(updatedAsics);
        await query(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [String(row.id), JSON.stringify({ ...farm, asics: updatedAsics, ...totals, updatedAt: Date.now() })]
        );
        farmsUpdated += 1;
      }

      // Eliminar la config
            await query('DELETE FROM public.config WHERE key = $1', ['naturalDisaster']);

      return new Response(
        JSON.stringify({ success: true, data: { cleared: true, previous, farmsUpdated }, message: 'Natural disaster cleared' }),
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