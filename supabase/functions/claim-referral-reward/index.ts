/// <reference lib="deno.ns" />
// claimReferralReward — reclama la máquina de recompensa por puntos de referidos.
// Equivalente a la Cloud Function claimReferralReward de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import { MACHINE_CONFIGS, REPAIR_CYCLE_MS } from '../_shared/economy.ts';

const REFERRAL_POINTS_FOR_REWARD = 5;
const REFERRAL_REWARD_MACHINE = 'Spark-V1';

interface UserDoc {
  uid: string;
  referralPoints?: number;
  farmExtraSlots?: number;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown>>;
  totalProduction: number;
  totalEnergyCost: number;
  [key: string]: unknown;
}

interface InventoryDoc {
  uid: string;
  machines: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

const BASE_FARM_SLOTS = 4;

function createAsic(machineType: string, cfg: { production: number; energyCost: number }, asicId: string) {
  const now = Date.now();
  return {
    id: asicId,
    type: machineType,
    level: 1,
    status: 'active',
    durability: 100,
    maxDurability: 100,
    energyCost: cfg.energyCost,
    production: cfg.production,
    lastClaim: now,
    lastEnergyPaid: now,
    profitMultiplier: 1,
    createdAt: now,
    boughtAt: now,
    nextRepairDue: now + REPAIR_CYCLE_MS,
  };
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const machineType = REFERRAL_REWARD_MACHINE;
    const machineConfig = MACHINE_CONFIGS[machineType];
    if (!machineConfig) {
      return new Response(JSON.stringify({ error: 'Recompensa de referidos no configurada.' }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('Usuario no encontrado');
        const userData = userRows[0].data as unknown as UserDoc;

        const points = userData.referralPoints ?? 0;
        if (points < REFERRAL_POINTS_FOR_REWARD) {
          throw new Error(
            `Necesitas ${REFERRAL_POINTS_FOR_REWARD} puntos de referidos para reclamar la máquina Spark.`
          );
        }

        const now = Date.now();
        const asicId = `${machineType}-${now}`;
        const newAsic = createAsic(machineType, machineConfig, asicId);
        const newPoints = points - REFERRAL_POINTS_FOR_REWARD;

        // Añadir a farm o inventory
        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        const farm = farmRows.length > 0
          ? (farmRows[0].data as unknown as FarmDoc)
          : { uid: user.uid, asics: [], totalProduction: 0, totalEnergyCost: 0 };

        const slotCapacity = BASE_FARM_SLOTS + (userData.farmExtraSlots ?? 0);
        let destination = 'farm';
        if ((farm.asics ?? []).length < slotCapacity) {
          farm.asics = [...(farm.asics ?? []), newAsic];
          farm.totalProduction = (farm.totalProduction ?? 0) + machineConfig.production;
          farm.totalEnergyCost = (farm.totalEnergyCost ?? 0) + machineConfig.energyCost;
          await exec(
            `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
            [user.uid, JSON.stringify({ ...farm, updatedAt: now })]
          );
        } else {
          destination = 'inventory';
          const invRows = await exec('SELECT data FROM public.inventory WHERE id = $1', [user.uid]);
          const inventory = invRows.length > 0
            ? (invRows[0].data as unknown as InventoryDoc)
            : { uid: user.uid, machines: [] };
          inventory.machines = [...(inventory.machines ?? []), { ...newAsic, status: 'offline', inventoryPaused: true }];
          await exec(
            `INSERT INTO public.inventory (id, data) VALUES ($1, $2::jsonb)
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
            [user.uid, JSON.stringify({ ...inventory, updatedAt: now })]
          );
        }

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...userData, referralPoints: newPoints, updatedAt: now })]
        );

        return { asicId, referralPoints: newPoints, machineType, destination };
      });

      return new Response(
        JSON.stringify({
          success: true,
          message: `¡Máquina ${machineType} reclamada! Se descontaron ${REFERRAL_POINTS_FOR_REWARD} puntos de referidos.`,
          data: result,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
