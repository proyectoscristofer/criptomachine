/// <reference lib="deno.ns" />
// processSimPlayers — cron que procesa la producción de jugadores simulados.
// Equivalente a la Cloud Function processSimPlayers (onSchedule) de Firebase.

import { withCors } from '../_shared/auth.ts';
import { query, transaction } from '../_shared/db.ts';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

interface SimPlayerDoc {
  uid: string;
  isSim: boolean;
  balance: number;
  lastSimRunAt?: number;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { status: string; production: number; lastClaim: number }>;
  [key: string]: unknown;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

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
      const rows = await query<{ data: SimPlayerDoc }>(
        "SELECT data FROM public.users WHERE data->>'isSim' = 'true'"
      );
      const now = Date.now();
      let processed = 0;

      for (const row of rows) {
        const sim = row.data;
        if (now - (sim.lastSimRunAt ?? 0) < ONE_DAY_MS) continue;

        try {
          await transaction(async (exec) => {
            const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [sim.uid]);
            if (farmRows.length === 0) return;
            const farm = farmRows[0].data as unknown as FarmDoc;

            // Reclamar producción de máquinas activas
            let rewards = 0;
            const updatedAsics = (farm.asics ?? []).map((asic) => {
              if (asic.status === 'active' && now - asic.lastClaim >= ONE_DAY_MS) {
                rewards += round2(asic.production);
                return { ...asic, lastClaim: now };
              }
              return asic;
            });

            if (rewards > 0) {
              const newBalance = round2((sim.balance ?? 0) + rewards);
              await exec(
                `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
                 ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
                [sim.uid, JSON.stringify({ ...sim, balance: newBalance, lastSimRunAt: now, updatedAt: now })]
              );
              await exec(
                `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
                 ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
                [sim.uid, JSON.stringify({ ...farm, asics: updatedAsics, updatedAt: now })]
              );
            }
          });
          processed++;
        } catch (err) {
          console.error(`Sim player error for ${sim.uid}:`, err);
        }
      }

      return new Response(
        JSON.stringify({ success: true, data: { processed } }),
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
