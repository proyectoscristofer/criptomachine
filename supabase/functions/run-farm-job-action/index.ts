/// <reference lib="deno.ns" />
// runFarmJobAction — ejecuta una acción concreta de farm job (energy/claim/repair).
// Equivalente a la Cloud Function runFarmJobAction de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import {
  ONE_DAY_MS,
  REPAIR_CYCLE_MS,
  applyEnergyShutdown,
  applyEnergyPayment,
  applyClaimWear,
  hasEnergyForClaim,
  round2,
  type EnergyAsic,
} from '../_shared/economy.ts';

interface FarmJobAssignment {
  ownerUid: string;
  workerUid: string;
  ownerNickname: string;
  workerNickname: string;
  feeMcm: number;
  active: boolean;
  lastRunAt: number;
  createdAt: number;
  updatedAt: number;
  [key: string]: unknown;
}

interface UserDoc {
  uid: string;
  balance: number;
  coupons: number;
  updatedAt: number;
  [key: string]: unknown;
}

interface AsicDoc {
  id: string;
  type: string;
  status: string;
  production: number;
  energyCost: number;
  lastClaim: number;
  durability?: number;
  disasterPaused?: boolean;
    nextRepairDue?: number;
    lastEnergyPaid?: number;
    [key: string]: unknown;
  }

  interface FarmDoc {
    uid: string;
    asics: AsicDoc[];
  totalProduction: number;
  totalEnergyCost: number;
  updatedAt: number;
  [key: string]: unknown;
}

function isRepairDue(asic: AsicDoc, now: number): boolean {
  return (
    (asic.nextRepairDue != null && asic.nextRepairDue <= now) ||
    asic.status === 'broken' ||
    asic.status === 'maintenance' ||
    (asic.durability ?? 100) < 5
  );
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
    const ownerUid = String(body.ownerUid ?? '').trim();
    const action = String(body.action ?? '').trim() as 'energy' | 'claim' | 'repair';

    if (!ownerUid) {
      return new Response(JSON.stringify({ error: 'ownerUid required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (action !== 'energy' && action !== 'claim' && action !== 'repair') {
      return new Response(JSON.stringify({ error: 'Invalid action' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const now = Date.now();
      const result = await transaction(async (exec) => {
        const assignmentRows = await exec('SELECT data FROM public.farm_job_assignments WHERE id = $1', [ownerUid]);
        if (assignmentRows.length === 0) throw new Error('No assignment');
        const assignment = assignmentRows[0].data as unknown as FarmJobAssignment;
        if (!assignment.active || assignment.workerUid !== user.uid) {
          throw new Error('Not the assigned worker');
        }

        const ownerRows = await exec('SELECT data FROM public.users WHERE id = $1', [ownerUid]);
        const workerRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [ownerUid]);
        if (ownerRows.length === 0 || workerRows.length === 0 || farmRows.length === 0) {
          throw new Error('Owner, worker or farm missing');
        }

        const owner = ownerRows[0].data as unknown as UserDoc;
        const worker = workerRows[0].data as unknown as UserDoc;
        const farm = farmRows[0].data as unknown as FarmDoc;
        applyEnergyShutdown(farm.asics as unknown as EnergyAsic[]);

        let ownerBalance = round2(owner.balance ?? 0);
        let ownerCoupons = owner.coupons ?? 0;
        let rewardsClaimed = 0;
        let energyPaid = 0;
        let energyCost = 0;
        let couponsUsed = 0;
        let repaired = 0;
        let repairCostTotal = 0;

        if (action === 'energy') {
          const activeAsics = farm.asics.filter((a) => a.status === 'active');
          const needsEnergy = activeAsics.filter(
            (a) => (a.lastEnergyPaid ?? 0) + ONE_DAY_MS <= now || !a.lastEnergyPaid
          );
          if (needsEnergy.length === 0) {
            throw new Error('No energy payment pending');
          }
          energyCost = round2(needsEnergy.reduce((s, a) => s + a.energyCost, 0));
          if (ownerCoupons >= 1) {
            couponsUsed = 1;
            for (const asic of farm.asics) {
              if (asic.status === 'active') applyEnergyPayment(asic as unknown as EnergyAsic, now);
            }
            energyPaid = needsEnergy.length;
          } else if (ownerBalance >= energyCost) {
            for (const asic of farm.asics) {
              if (asic.status === 'active') applyEnergyPayment(asic as unknown as EnergyAsic, now);
            }
            ownerBalance = round2(ownerBalance - energyCost);
            energyPaid = needsEnergy.length;
          } else {
            throw new Error('Owner has insufficient balance for energy');
          }
        } else if (action === 'claim') {
          applyEnergyShutdown(farm.asics as unknown as EnergyAsic[]);
          let claimed = 0;
          const updatedAsics = farm.asics.map((asic) => {
            const timeSince = now - asic.lastClaim;
            const energyOk = hasEnergyForClaim(asic as unknown as EnergyAsic, now);
            if (asic.status === 'active' && !asic.disasterPaused && timeSince >= ONE_DAY_MS && energyOk) {
              claimed += round2(asic.production);
              const next = { ...asic, lastClaim: now };
              applyClaimWear(next as unknown as EnergyAsic);
              return next;
            }
            return asic;
          });
          if (claimed <= 0) {
            throw new Error('Nothing to claim yet');
          }
          farm.asics = updatedAsics;
          rewardsClaimed = claimed;
          ownerBalance = round2(ownerBalance + claimed);
        } else {
          let repairedCount = 0;
          let repairCost = 0;
          const updatedAsics = farm.asics.map((asic) => {
            if (!isRepairDue(asic, now)) return asic;
            if (ownerBalance < 5) return asic;
            ownerBalance = round2(ownerBalance - 5);
            repairCost = round2(repairCost + 5);
            repairedCount += 1;
            return { ...asic, status: 'active', durability: 100, nextRepairDue: now + REPAIR_CYCLE_MS };
          });
          if (repairedCount === 0) {
            throw new Error('No repairs pending or owner has insufficient balance');
          }
          farm.asics = updatedAsics;
          repaired = repairedCount;
          repairCostTotal = repairCost;
        }

        // Sueldo del trabajador (una vez por ciclo de 24h)
        let feeCharged = 0;
        const feeDue = now - (assignment.lastRunAt || 0) >= ONE_DAY_MS;
        if (feeDue) {
          const feeMcm = round2(assignment.feeMcm);
          if (ownerBalance < feeMcm) {
            throw new Error('Owner has insufficient balance for worker fee');
          }
          ownerBalance = round2(ownerBalance - feeMcm);
          feeCharged = feeMcm;
        }

        applyEnergyShutdown(farm.asics as unknown as EnergyAsic[]);
        const active = farm.asics.filter((a) => a.status === 'active');
        const totals = {
          totalProduction: round2(active.reduce((s, a) => s + a.production, 0)),
          totalEnergyCost: round2(active.reduce((s, a) => s + a.energyCost, 0)),
        };

        const workerBalance = round2((worker.balance ?? 0) + feeCharged);
        if (ownerBalance < 0 || workerBalance < 0) {
          throw new Error('Invalid balance');
        }

        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [ownerUid, JSON.stringify({ ...owner, balance: ownerBalance, coupons: ownerCoupons, updatedAt: now })]
        );
        if (feeCharged > 0) {
          await exec(
            `SELECT public.upsert_user($1, $2::jsonb)`,
            [user.uid, JSON.stringify({ ...worker, balance: workerBalance, updatedAt: now })]
          );
          await exec(
            `INSERT INTO public.farm_job_assignments (id, data) VALUES ($1, $2::jsonb)
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
            [ownerUid, JSON.stringify({ ...assignment, lastRunAt: now, updatedAt: now })]
          );
        }
        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [ownerUid, JSON.stringify({ ...farm, asics: farm.asics, ...totals, updatedAt: now })]
        );

        return {
          action,
          feeCharged,
          rewardsClaimed,
          energyPaid,
          energyCost,
          couponsUsed,
          repaired,
          repairCostTotal,
        };
      });

      const messages: Record<string, string> = {
        energy: 'Energía pagada',
        claim: 'Ganancias recolectadas',
        repair: 'Equipos reparados',
      };
      return new Response(
        JSON.stringify({ success: true, message: messages[action], data: result }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = /No assignment/i.test(msg) ? 404 : /Not the assigned/i.test(msg) ? 403 : 400;
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);