/// <reference lib="deno.ns" />
// resumeMining — reanuda la minería tras una pausa por desastre.
// Equivalente a la Cloud Function resumeMining de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import { resumeOfflinePause, recalcFarmTotalsFromAsics, type EnergyAsic } from '../_shared/economy.ts';

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { id: string; status: string; disasterPaused?: boolean; durability?: number }>;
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

    const body = await req.json().catch(() => ({}));
    const asicId = String(body.asicId ?? '');

    if (!asicId) {
      return new Response(JSON.stringify({ error: 'ASIC ID required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        if (farmRows.length === 0) throw new Error('Farm not found');
        const farmData = farmRows[0].data as unknown as FarmDoc;

        const asic = farmData.asics.find((a) => a.id === asicId);
        if (!asic) throw new Error('ASIC not found');
        if (!asic.disasterPaused) throw new Error('Machine is not frozen');
        if ((asic.durability ?? 100) < 5) {
          throw new Error('Repair the machine before resuming');
        }

        const resumed = { ...asic, disasterPaused: false, status: 'active' };
        resumeOfflinePause(resumed as unknown as EnergyAsic);

        const updatedAsics = farmData.asics.map((a) => (a.id === asicId ? resumed : a));
        const totals = recalcFarmTotalsFromAsics(
          updatedAsics as unknown as Array<{ production: number; energyCost: number }>
        );

        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...farmData, asics: updatedAsics, ...totals, updatedAt: Date.now() })]
        );

        return { success: true, message: 'Mining resumed', data: { asicId } };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = msg.includes('not found') ? 404 : 400;
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
