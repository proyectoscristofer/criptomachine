/// <reference lib="deno.ns" />
// buyLootRouletteSpin — compra un giro de la ruleta de premios.
// Equivalente a la Cloud Function buyLootRouletteSpin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

const LOOT_ROULETTE_PRICE = 4;
const FRAGMENTS_PER_LOOT_ROULETTE_BOX = 30;

interface LootRewardDef {
  id: string;
  kind: 'fragment' | 'box' | 'machine';
  label: string;
  weight: number;
  fragmentId?: string;
  boxLine?: string;
  machineType?: string;
}

const LOOT_POOL: LootRewardDef[] = [
  { id: 'frag-spark-1', kind: 'fragment', label: 'SPARK · EVO 1', weight: 155, fragmentId: 'spark-evo-1' },
  { id: 'frag-andromeda-1', kind: 'fragment', label: 'ANDROMEDA · EVO 1', weight: 135, fragmentId: 'andromeda-evo-1' },
  { id: 'frag-nebula-1', kind: 'fragment', label: 'NEBULA · EVO 1', weight: 90, fragmentId: 'nebula-evo-1' },
  { id: 'frag-spark-2', kind: 'fragment', label: 'SPARK · EVO 2', weight: 70, fragmentId: 'spark-evo-2' },
  { id: 'frag-andromeda-2', kind: 'fragment', label: 'ANDROMEDA · EVO 2', weight: 60, fragmentId: 'andromeda-evo-2' },
  { id: 'frag-titangrid-1', kind: 'fragment', label: 'TITAN-GRID · EVO 1', weight: 60, fragmentId: 'titangrid-evo-1' },
  { id: 'frag-nebula-2', kind: 'fragment', label: 'NEBULA · EVO 2', weight: 50, fragmentId: 'nebula-evo-2' },
  { id: 'frag-andromeda-3', kind: 'fragment', label: 'ANDROMEDA · EVO 3', weight: 30, fragmentId: 'andromeda-evo-3' },
  { id: 'frag-andromeda-4', kind: 'fragment', label: 'ANDROMEDA · EVO 4', weight: 20, fragmentId: 'andromeda-evo-4' },
  { id: 'box-spark', kind: 'box', label: 'Caja SPARK', weight: 110, boxLine: 'spark' },
  { id: 'box-andromeda', kind: 'box', label: 'Caja ANDROMEDA', weight: 90, boxLine: 'andromeda' },
  { id: 'box-nebula', kind: 'box', label: 'Caja NEBULA', weight: 65, boxLine: 'nebula' },
  { id: 'box-titangrid', kind: 'box', label: 'Caja TITAN-GRID', weight: 45, boxLine: 'titangrid' },
  { id: 'machine-spark-v1', kind: 'machine', label: 'Spark-V1', weight: 10, machineType: 'Spark-V1' },
  { id: 'machine-andromeda-v0', kind: 'machine', label: 'Andromeda-V0', weight: 7, machineType: 'Andromeda-V0' },
  { id: 'machine-nebula-v1', kind: 'machine', label: 'Nebula-V1', weight: 3, machineType: 'Nebula-V1' },
];

interface UserDoc {
  uid: string;
  balance: number;
  fragments?: Record<string, number>;
  [key: string]: unknown;
}

interface InventoryDoc {
  uid: string;
  unopenedBoxes?: Record<string, number>;
  machines?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function pickReward(): LootRewardDef {
  const total = LOOT_POOL.reduce((s, r) => s + r.weight, 0);
  let roll = Math.random() * total;
  for (const reward of LOOT_POOL) {
    roll -= reward.weight;
    if (roll <= 0) return reward;
  }
  return LOOT_POOL[LOOT_POOL.length - 1];
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('User not found');
        const userData = userRows[0].data as unknown as UserDoc;

        if ((userData.balance ?? 0) < LOOT_ROULETTE_PRICE) {
          throw new Error('Saldo insuficiente');
        }

        const reward = pickReward();
        const now = Date.now();
        const newBalance = round2((userData.balance ?? 0) - LOOT_ROULETTE_PRICE);
        const fragments = { ...(userData.fragments ?? {}) };

        if (reward.kind === 'fragment' && reward.fragmentId) {
          fragments[reward.fragmentId] = (fragments[reward.fragmentId] ?? 0) + 1;
        }

        // Actualizar inventario si es caja o máquina
        if (reward.kind === 'box' || reward.kind === 'machine') {
          const invRows = await exec('SELECT data FROM public.inventory WHERE id = $1', [user.uid]);
          const inventory = invRows.length > 0
            ? (invRows[0].data as unknown as InventoryDoc)
            : { uid: user.uid, unopenedBoxes: {}, machines: [] };

          if (reward.kind === 'box' && reward.boxLine) {
            inventory.unopenedBoxes = {
              ...(inventory.unopenedBoxes ?? {}),
              [reward.boxLine]: (inventory.unopenedBoxes?.[reward.boxLine] ?? 0) + 1,
            };
          } else if (reward.kind === 'machine' && reward.machineType) {
            const machine = {
              id: `${reward.machineType}-${now}`,
              type: reward.machineType,
              level: 1,
              status: 'offline',
              durability: 100,
              maxDurability: 100,
              energyCost: 1,
              production: 1.2,
              lastClaim: now,
              createdAt: now,
              boughtAt: now,
              inventoryPaused: true,
            };
            inventory.machines = [...(inventory.machines ?? []), machine];
          }

          await exec(
            `INSERT INTO public.inventory (id, data) VALUES ($1, $2::jsonb)
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
            [user.uid, JSON.stringify({ ...inventory, updatedAt: now })]
          );
        }

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...userData, balance: newBalance, fragments, updatedAt: now })]
        );

        return {
          success: true,
          message: 'Giro completado',
          data: { reward: { id: reward.id, kind: reward.kind, label: reward.label }, newBalance },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
