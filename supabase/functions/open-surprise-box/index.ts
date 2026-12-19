/// <reference lib="deno.ns" />
// openSurpriseBox — abre una caja sorpresa y otorga fragmentos.
// Equivalente a la Cloud Function openSurpriseBox de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

const FRAGMENTS_PER_BOX = 3;

const SERIES_LABELS: Record<string, string> = {
  spark: 'SPARK',
  andromeda: 'ANDROMEDA',
  nebula: 'NEBULA',
  titangrid: 'TITAN-GRID',
  voidrunner: 'VOID-RUNNER',
  genesisprime: 'GENESIS-PRIME',
  ironfoundry: 'IRON-FOUNDRY',
  coredrill: 'CORE-DRILL',
  fluxreactor: 'FLUX-REACTOR',
  steelforge: 'STEEL-FORGE',
  gridmaster: 'GRID-MASTER',
  megahash: 'MEGA-HASH',
};

const WEIGHTS: Record<string, [number, number, number, number, number]> = {
  spark: [40, 28, 18, 10, 4],
  andromeda: [38, 28, 18, 11, 5],
  nebula: [35, 27, 20, 12, 6],
  titangrid: [34, 26, 21, 13, 6],
  voidrunner: [32, 25, 22, 14, 7],
  genesisprime: [30, 24, 23, 15, 8],
  ironfoundry: [28, 24, 22, 16, 10],
  coredrill: [27, 24, 22, 17, 10],
  fluxreactor: [26, 23, 22, 18, 11],
  steelforge: [25, 23, 21, 19, 12],
  gridmaster: [24, 22, 21, 20, 13],
  megahash: [23, 22, 20, 21, 14],
};

interface UserDoc {
  uid: string;
  fragments?: Record<string, number>;
  [key: string]: unknown;
}

interface InventoryDoc {
  uid: string;
  unopenedBoxes: Record<string, number>;
  [key: string]: unknown;
}

function pickWeightedStep(weights: [number, number, number, number, number]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < 5; i++) {
    roll -= weights[i];
    if (roll <= 0) return i + 1;
  }
  return 5;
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
    const line = String(body.line ?? '');

    if (!WEIGHTS[line]) {
      return new Response(JSON.stringify({ error: 'Línea de caja inválida' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const invRows = await exec('SELECT data FROM public.inventory WHERE id = $1', [user.uid]);
        if (invRows.length === 0) throw new Error('Inventario no encontrado');
        const inv = invRows[0].data as unknown as InventoryDoc;

        const available = inv.unopenedBoxes?.[line] ?? 0;
        if (available <= 0) {
          throw new Error('No tienes cajas de esta línea');
        }

        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('Usuario no encontrado');
        const userData = userRows[0].data as unknown as UserDoc;

        // Roll de fragmentos
        const fragments = { ...(userData.fragments ?? {}) };
        const results: Array<{ fragmentId: string; label: string; step: number }> = [];
        for (let i = 0; i < FRAGMENTS_PER_BOX; i++) {
          const step = pickWeightedStep(WEIGHTS[line]);
          const fragmentId = `${line}-evo-${step}`;
          fragments[fragmentId] = (fragments[fragmentId] ?? 0) + 1;
          results.push({
            fragmentId,
            label: `${SERIES_LABELS[line]} · EVO ${step}`,
            step,
          });
        }

        // Actualizar inventario y usuario
        inv.unopenedBoxes = { ...inv.unopenedBoxes, [line]: available - 1 };
        await exec(
          `INSERT INTO public.inventory (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...inv, updatedAt: Date.now() })]
        );
        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...userData, fragments, updatedAt: Date.now() })]
        );

        return { success: true, message: 'Caja abierta', data: { results, fragments } };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
