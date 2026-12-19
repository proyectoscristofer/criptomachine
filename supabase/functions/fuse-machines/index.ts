/// <reference lib="deno.ns" />
// fuseMachines — fusiona 2 máquinas del mismo tipo en una superior.
// Equivalente a la Cloud Function fuseMachines de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import { MACHINE_CONFIGS, REPAIR_CYCLE_MS, round2 } from '../_shared/economy.ts';

const FRAGMENTS_REQUIRED_FOR_EVOLUTION = 5;

// Mapa de fusión: base → fusionado
const FUSION_BY_BASE: Record<string, string> = {
  'Andromeda-V0': 'Andromeda-V1',
  'Andromeda-V1': 'Andromeda-V2',
  'Andromeda-V2': 'Andromeda-V3',
  'Andromeda-V3': 'Andromeda-V4',
  'Andromeda-V4': 'Andromeda-V5',
  'Nebula-V1': 'Nebula-V2',
  'Nebula-V2': 'Nebula-V3',
  'Nebula-V3': 'Nebula-V4',
  'Nebula-V4': 'Nebula-V5',
  'TitanGrid-V1': 'TitanGrid-V2',
  'TitanGrid-V2': 'TitanGrid-V3',
  'TitanGrid-V3': 'TitanGrid-V4',
  'TitanGrid-V4': 'TitanGrid-V5',
};

interface UserDoc {
  uid: string;
  balance: number;
  fragments?: Record<string, number>;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { id: string; type: string; status: string; production: number; energyCost: number }>;
  totalProduction: number;
  totalEnergyCost: number;
  [key: string]: unknown;
}

function getRequiredFragmentId(machineType: string): string {
  return `${machineType.toLowerCase()}-evo-1`;
}

function calcEvolutionFuseCost(production: number): number {
  return round2(production * 10);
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
    const machineType = String(body.machineType ?? body.baseType ?? '');

    if (!machineType || !FUSION_BY_BASE[machineType]) {
      return new Response(JSON.stringify({ error: 'Invalid machine type for fusion' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    const fusionType = FUSION_BY_BASE[machineType];
    const fusionConfig = MACHINE_CONFIGS[fusionType];
    if (!fusionConfig) {
      return new Response(JSON.stringify({ error: 'Fusion config not found' }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }

    const allowedTypes = [machineType];
    const evolutionCost = calcEvolutionFuseCost(fusionConfig.production);
    const fragmentId = getRequiredFragmentId(machineType);

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('User not found');
        if (farmRows.length === 0) throw new Error('Farm not found');

        const userData = userRows[0].data as unknown as UserDoc;
        const farmData = farmRows[0].data as unknown as FarmDoc;

        if ((userData.balance ?? 0) < evolutionCost) {
          throw new Error(`Insufficient balance for evolution (${evolutionCost} MCM)`);
        }

        const owned = userData.fragments?.[fragmentId] ?? 0;
        if (owned < FRAGMENTS_REQUIRED_FOR_EVOLUTION) {
          throw new Error(
            `Need ${FRAGMENTS_REQUIRED_FOR_EVOLUTION} fragments (${fragmentId}); you have ${owned}`
          );
        }

        const eligible = farmData.asics.filter(
          (a) => allowedTypes.includes(a.type) && a.status === 'active'
        );
        if (eligible.length < 2) {
          throw new Error('Need 2 active machines of the same type to fuse');
        }

        const toFuse = eligible.slice(0, 2);
        const fuseIds = new Set(toFuse.map((a) => a.id));
        const remainingAsics = farmData.asics.filter((a) => !fuseIds.has(a.id));

        const productionRemoved = toFuse.reduce((s, a) => s + a.production, 0);
        const energyRemoved = toFuse.reduce((s, a) => s + a.energyCost, 0);

        const now = Date.now();
        const fusedAsic = {
          id: `${fusionType}-${now}`,
          type: fusionType,
          level: fusionConfig.level ?? 1,
          status: 'active',
          durability: 100,
          maxDurability: 100,
          energyCost: fusionConfig.energyCost,
          production: fusionConfig.production,
          lastClaim: now,
          lastEnergyPaid: now,
          profitMultiplier: 1,
          createdAt: now,
          boughtAt: now,
          nextRepairDue: now + REPAIR_CYCLE_MS,
        };

        const updatedAsics = [...remainingAsics, fusedAsic];
        const newBalance = round2((userData.balance ?? 0) - evolutionCost);

        const fragments = { ...(userData.fragments ?? {}) };
        fragments[fragmentId] = (fragments[fragmentId] ?? 0) - FRAGMENTS_REQUIRED_FOR_EVOLUTION;

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...userData, balance: newBalance, fragments, updatedAt: now })]
        );
        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({
            ...farmData,
            asics: updatedAsics,
            totalProduction: round2((farmData.totalProduction ?? 0) - productionRemoved + fusionConfig.production),
            totalEnergyCost: round2((farmData.totalEnergyCost ?? 0) - energyRemoved + fusionConfig.energyCost),
            updatedAt: now,
          })]
        );

        return {
          success: true,
          message: `Evolucionaste 2x ${machineType} → ${fusionType}`,
          data: {
            fusionType,
            asicId: fusedAsic.id,
            machinesConsumed: toFuse.map((a) => a.id),
            evolutionCost,
            fragmentId,
            fragmentsConsumed: FRAGMENTS_REQUIRED_FOR_EVOLUTION,
            newBalance,
          },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = msg.includes('not found') ? 404
        : msg.includes('Insufficient') || msg.includes('Need') ? 400
        : 500;
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
