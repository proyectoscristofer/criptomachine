/// <reference lib="deno.ns" />
// claimRewards — reclama las recompensas de las máquinas.
// Equivalente a la Cloud Function claimRewards de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import {
  applyClaimWear,
  applyEnergyShutdown,
  hasEnergyForClaim,
  syncFarmEconomyFromConfig,
  round2,
  type EnergyAsic,
} from '../_shared/economy.ts';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { id: string; status: string; lastClaim: number; production: number }>;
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
    const asicIds: string[] | undefined = Array.isArray(body.asicIds)
      ? body.asicIds.map(String)
      : undefined;

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        if (userRows.length === 0 || farmRows.length === 0) {
          throw new Error('User or farm not found');
        }

        const userData = userRows[0].data as unknown as UserDoc;
        const farmData = farmRows[0].data as unknown as FarmDoc;
        const now = Date.now();

        applyEnergyShutdown(farmData.asics as unknown as EnergyAsic[]);

        let totalRewards = 0;
        const updatedAsics = farmData.asics.map((asic) => {
          const shouldClaim = !asicIds || asicIds.length === 0 || asicIds.includes(asic.id);
          const timeSinceLastClaim = now - asic.lastClaim;
          const energyPaidForClaim = hasEnergyForClaim(asic, now);

          if (
            shouldClaim &&
            asic.status === 'active' &&
            !asic.disasterPaused &&
            timeSinceLastClaim >= ONE_DAY_MS &&
            energyPaidForClaim
          ) {
            totalRewards += round2(asic.production);
            const updated = { ...asic, lastClaim: now };
            applyClaimWear(updated as unknown as EnergyAsic);
            return updated;
          }
          return asic;
        });

        const newBalance = round2((userData.balance ?? 0) + totalRewards);

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...userData, balance: newBalance, updatedAt: now })]
        );
        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({
            ...farmData,
            asics: updatedAsics,
            totalProduction: round2(
              updatedAsics.filter((a) => a.status === 'active').reduce((s, a) => s + a.production, 0)
            ),
            updatedAt: now,
          })]
        );

        return {
          success: true,
          message: 'Rewards claimed successfully',
          data: { totalRewards, newBalance, asicsUpdated: updatedAsics.length },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = msg.includes('not found') ? 404 : 500;
      return new Response(JSON.stringify({ error: msg }), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
