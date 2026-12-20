/// <reference lib="deno.ns" />
// syncMetaBot — ejecuta el Meta Bot del usuario una vez cada 24h.
// Equivalente a la Cloud Function syncMetaBot de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import {
  applyEnergyShutdown,
  applyEnergyPayment,
  applyClaimWear,
  hasEnergyForClaim,
  round2,
  type EnergyAsic,
} from '../_shared/economy.ts';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const META_BOT_SERVICE_FEE = 0.5;

interface UserDoc {
  uid: string;
  balance: number;
  coupons: number;
  metaBotExpiresAt?: number;
  metaBotLastRunAt?: number;
  metaBotEnabled?: boolean;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { id: string; status: string; lastClaim: number; production: number; energyCost: number; durability?: number; disasterPaused?: boolean; nextRepairDue?: number }>;
  totalProduction: number;
  totalEnergyCost: number;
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

    try {
      const now = Date.now();

      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('Usuario no encontrado');
        const userData = userRows[0].data as unknown as UserDoc;

        const expiresAt = userData.metaBotExpiresAt ?? 0;
        if (expiresAt <= now) {
          throw new Error('Meta Bot is not active');
        }
        if (userData.metaBotEnabled === false) {
          throw new Error('Meta Bot is disabled');
        }
        if (now - (userData.metaBotLastRunAt ?? 0) < ONE_DAY_MS) {
          return { skipped: true, skipReason: 'already_ran_today' };
        }

        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        if (farmRows.length === 0) {
          return { skipped: true, skipReason: 'no_farm' };
        }
        const farmData = farmRows[0].data as unknown as FarmDoc;
        applyEnergyShutdown(farmData.asics as unknown as EnergyAsic[]);

        let rewardsClaimed = 0;
        let energyPaid = 0;
        let energyCost = 0;
        let couponsUsed = 0;
        let repaired = 0;
        let repairCostTotal = 0;

        const updatedAsics = farmData.asics.map((asic) => {
          const timeSince = now - asic.lastClaim;
          const energyOk = hasEnergyForClaim(asic as unknown as EnergyAsic, now);
          if (asic.status === 'active' && !asic.disasterPaused && timeSince >= ONE_DAY_MS && energyOk) {
            rewardsClaimed += round2(asic.production);
            const updated = { ...asic, lastClaim: now };
            applyClaimWear(updated as unknown as EnergyAsic);
            return updated;
          }
          return asic;
        });

        const activeAsics = updatedAsics.filter((a) => a.status === 'active');
        energyCost = round2(activeAsics.reduce((s, a) => s + a.energyCost, 0));
        const balance = userData.balance ?? 0;
        const coupons = userData.coupons ?? 0;

        if (energyCost > 0) {
          if (coupons >= 1) {
            couponsUsed = 1;
            for (const asic of updatedAsics) {
              if (asic.status === 'active') applyEnergyPayment(asic as unknown as EnergyAsic, now);
            }
            energyPaid = activeAsics.length;
          } else if (balance >= energyCost) {
            for (const asic of updatedAsics) {
              if (asic.status === 'active') applyEnergyPayment(asic as unknown as EnergyAsic, now);
            }
            energyPaid = activeAsics.length;
          }
        }

        // Reparar máquinas pendientes
        const repairedAsics = updatedAsics.map((asic) => {
          const repairDue = now - (asic.nextRepairDue ?? now) >= 0;
          if (!repairDue || asic.status === 'active') return asic;
          const cost = 5;
          if (balance < cost) return asic;
          repaired += 1;
          repairCostTotal = round2(repairCostTotal + cost);
          return { ...asic, status: 'active', durability: 100, nextRepairDue: now + ONE_DAY_MS * 7 };
        });

        const serviceFee = round2(META_BOT_SERVICE_FEE);
        const newBalance = round2(balance + rewardsClaimed - energyCost - serviceFee - repairCostTotal);
        if (newBalance < 0) {
          return { skipped: true, skipReason: 'insufficient_balance' };
        }

        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [user.uid, JSON.stringify({
            ...userData,
            balance: newBalance,
            coupons: coupons - couponsUsed,
            metaBotLastRunAt: now,
            updatedAt: now,
          })]
        );
        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...farmData, asics: repairedAsics, updatedAt: now })]
        );

        return {
          skipped: false,
          rewardsClaimed,
          energyPaid,
          energyCost,
          couponsUsed,
          repaired,
          repairCostTotal,
          serviceFee,
        };
      });

      if (result.skipped) {
        const reason = result.skipReason;
        if (reason === 'already_ran_today') {
          return new Response(
            JSON.stringify({ success: true, message: 'Meta Bot already ran today', data: { summary: result } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (reason === 'insufficient_balance') {
          return new Response(
            JSON.stringify({ success: true, message: 'Meta Bot: no hay saldo suficiente', data: { summary: result } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({ success: true, message: 'Meta Bot: no hay acciones pendientes', data: { summary: result } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const parts: string[] = [];
      if ((result.repaired ?? 0) > 0) parts.push(`repair ${result.repaired} (${result.repairCostTotal} MCM)`);
      if ((result.energyPaid ?? 0) > 0) parts.push(`energy ${result.energyCost} MCM (${result.energyPaid} machines)`);
      if ((result.rewardsClaimed ?? 0) > 0) parts.push(`claim ${result.rewardsClaimed} MCM`);
      const detail = parts.length ? parts.join(' · ') : 'completed';

      return new Response(
        JSON.stringify({ success: true, message: `Meta Bot: ${detail}`, data: { summary: result } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = /no encontrado/i.test(msg) ? 404 : /not active|disabled/i.test(msg) ? 400 : 500;
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);