/// <reference lib="deno.ns" />
// payEnergy — paga la energía de las máquinas.
// Equivalente a la Cloud Function payEnergy de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import {
  applyEnergyShutdown,
  applyEnergyPayment,
  selectEnergyPaymentTargets,
  splitFarmEnergyPayment,
  syncFarmEconomyFromConfig,
  recalcFarmTotalsFromAsics,
  round2,
  type AsicEconomyFields,
  type EnergyAsic,
} from '../_shared/economy.ts';

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { id: string; status: string }>;
  totalProduction: number;
  totalEnergyCost: number;
  createdAt: number;
  updatedAt: number;
}

interface UserDoc {
  uid: string;
  balance: number;
  coupons: number;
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
    const useCoupons = body.useCoupons !== false;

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

        let totalEnergyCost = 0;
        const targetAsics = selectEnergyPaymentTargets(
          farmData.asics as unknown as Array<{ id: string; status: string; disasterPaused?: boolean }>,
          asicIds,
          { includeOffline: !asicIds?.length }
        ) as unknown as Array<Record<string, unknown> & { id: string; energyCost: number }>;

        if (targetAsics.length === 0) {
          throw new Error('No machines require energy payment');
        }

        for (const asic of targetAsics) {
          totalEnergyCost += round2(asic.energyCost);
        }

        const payment = splitFarmEnergyPayment(
          totalEnergyCost,
          userData.balance ?? 0,
          userData.coupons ?? 0,
          useCoupons,
          asicIds
        );
        if ('error' in payment) {
          throw new Error('Insufficient balance for energy payment');
        }
        const { couponsUsed, balanceDeduction } = payment;

        const updatedAsics = farmData.asics.map((asic) => {
          if (!targetAsics.find((t) => t.id === asic.id)) return asic;
          const next = { ...asic };
          applyEnergyPayment(next as unknown as EnergyAsic, now);
          return next;
        });

        const totals = recalcFarmTotalsFromAsics(
          updatedAsics as unknown as Array<{ production: number; energyCost: number }>
        );

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({
            ...userData,
            balance: (userData.balance ?? 0) - balanceDeduction,
            coupons: (userData.coupons ?? 0) - couponsUsed,
            updatedAt: now,
          })]
        );
        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...farmData, asics: updatedAsics, ...totals, updatedAt: now })]
        );

        return {
          success: true,
          message: 'Energy costs paid successfully',
          data: {
            totalEnergyCost,
            couponsUsed,
            balanceDeduction,
            newBalance: (userData.balance ?? 0) - balanceDeduction,
            newCoupons: (userData.coupons ?? 0) - couponsUsed,
          },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = msg.includes('not found') ? 404
        : msg.includes('Insufficient') || msg.includes('No machines') ? 400
        : 500;
      return new Response(JSON.stringify({ error: msg }), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
