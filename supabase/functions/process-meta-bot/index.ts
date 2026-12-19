/// <reference lib="deno.ns" />
// processMetaBot — cron que ejecuta el Meta Bot de todos los usuarios activos.
// Equivalente a la Cloud Function processMetaBot (onSchedule) de Firebase.

import { withCors } from '../_shared/auth.ts';
import { query, transaction } from '../_shared/db.ts';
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
  asics: Array<Record<string, unknown> & { id: string; status: string; lastClaim: number; production: number; energyCost: number; durability?: number }>;
  totalProduction: number;
  totalEnergyCost: number;
  [key: string]: unknown;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST' && req.method !== 'GET') {
      return new Response('Method not allowed', { status: 405 });
    }

    // Verificar cron secret (opcional)
    const authHeader = req.headers.get('authorization') ?? '';
    const cronSecret = Deno.env.get('CRON_SECRET') ?? '';
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return new Response('Unauthorized', { status: 401 });
    }

    try {
      const userRows = await query<{ data: UserDoc }>('SELECT data FROM public.users');
      const now = Date.now();
      let processed = 0;
      let totalRewards = 0;

      for (const row of userRows) {
        const userData = row.data;
        const expiresAt = userData.metaBotExpiresAt ?? 0;
        if (expiresAt <= now) continue;
        if (userData.metaBotEnabled === false) continue;
        if (now - (userData.metaBotLastRunAt ?? 0) < ONE_DAY_MS) continue;

        try {
          const result = await transaction(async (exec) => {
            const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [userData.uid]);
            if (farmRows.length === 0) return { skipped: true };

            const farmData = farmRows[0].data as unknown as FarmDoc;
            applyEnergyShutdown(farmData.asics as unknown as EnergyAsic[]);

            let rewards = 0;
            let energyCost = 0;
            let couponsUsed = 0;
            let balanceDeduction = 0;

            // Reclamar recompensas
            const updatedAsics = farmData.asics.map((asic) => {
              const timeSince = now - asic.lastClaim;
              const energyOk = hasEnergyForClaim(asic as unknown as EnergyAsic, now);
              if (asic.status === 'active' && !asic.disasterPaused && timeSince >= ONE_DAY_MS && energyOk) {
                rewards += round2(asic.production);
                const updated = { ...asic, lastClaim: now };
                applyClaimWear(updated as unknown as EnergyAsic);
                return updated;
              }
              return asic;
            });

            // Pagar energía (si hay saldo)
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
              } else if (balance >= energyCost) {
                balanceDeduction = energyCost;
                for (const asic of updatedAsics) {
                  if (asic.status === 'active') applyEnergyPayment(asic as unknown as EnergyAsic, now);
                }
              }
            }

            // Fee del servicio
            const serviceFee = round2(META_BOT_SERVICE_FEE);
            const newBalance = round2(balance + rewards - balanceDeduction - serviceFee);
            if (newBalance < 0) return { skipped: true };

            await exec(
              `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
               ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
              [userData.uid, JSON.stringify({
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
              [userData.uid, JSON.stringify({ ...farmData, asics: updatedAsics, updatedAt: now })]
            );

            return { skipped: false, rewards, serviceFee };
          });

          if (!result.skipped) {
            processed++;
            totalRewards += result.rewards ?? 0;
          }
        } catch (err) {
          console.error(`Meta Bot error for ${userData.uid}:`, err);
        }
      }

      return new Response(
        JSON.stringify({ success: true, data: { processed, totalRewards } }),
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
