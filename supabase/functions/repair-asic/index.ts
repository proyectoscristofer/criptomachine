/// <reference lib="deno.ns" />
// repairAsic — repara una máquina ASIC.
// Equivalente a la Cloud Function repairAsic de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import {
  MACHINE_CONFIGS,
  REPAIR_CYCLE_MS,
  applyRepairPenalties,
  recalcFarmTotalsFromAsics,
  round2,
  type AsicRepairFields,
  type ASICLike,
} from '../_shared/economy.ts';

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { id: string; type: string; status: string }>;
  totalProduction: number;
  totalEnergyCost: number;
  createdAt: number;
  updatedAt: number;
}

interface UserDoc {
  uid: string;
  balance: number;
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
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        if (userRows.length === 0 || farmRows.length === 0) {
          throw new Error('User or farm not found');
        }

        const userData = userRows[0].data as unknown as UserDoc;
        const farmData = farmRows[0].data as unknown as FarmDoc;

        const asic = farmData.asics.find((a) => a.id === asicId);
        if (!asic) {
          throw new Error('ASIC not found');
        }

        const machineConfig = MACHINE_CONFIGS[asic.type];
        if (!machineConfig) {
          throw new Error('Unknown machine type');
        }
        const repairCost = machineConfig.repairCost;

        if ((userData.balance ?? 0) < repairCost) {
          throw new Error('Insufficient balance for repair');
        }

        const repaired = applyRepairPenalties({
          ...asic,
          status: 'active',
          nextRepairDue: Date.now() + REPAIR_CYCLE_MS,
        } as unknown as AsicRepairFields);

        const updatedAsics = farmData.asics.map((a) => (a.id === asicId ? repaired : a));
        const totals = recalcFarmTotalsFromAsics(updatedAsics as ASICLike[]);
        const newBalance = round2((userData.balance ?? 0) - repairCost);

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...userData, balance: newBalance, updatedAt: Date.now() })]
        );
        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...farmData, asics: updatedAsics, ...totals, updatedAt: Date.now() })]
        );

        return {
          success: true,
          message: `ASIC ${asicId} repaired successfully`,
          data: { asicId, newBalance, repairCost },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = msg.includes('not found') ? 404
        : msg.includes('Insufficient') ? 400
        : 500;
      return new Response(JSON.stringify({ error: msg }), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
