/// <reference lib="deno.ns" />
// purchaseFarmSlot — compra un slot extra en la granja.
// Equivalente a la Cloud Function purchaseFarmSlot de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

const FARM_SLOT_PRICE = 50;
const BASE_FARM_SLOTS = 4;
const MAX_FARM_SLOTS = 20;

interface UserDoc {
  uid: string;
  balance: number;
  farmExtraSlots?: number;
  [key: string]: unknown;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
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

        const currentSlots = BASE_FARM_SLOTS + (userData.farmExtraSlots ?? 0);
        if (currentSlots >= MAX_FARM_SLOTS) {
          throw new Error('Máximo de slots alcanzado');
        }

        if ((userData.balance ?? 0) < FARM_SLOT_PRICE) {
          throw new Error('Saldo insuficiente');
        }

        const newBalance = round2((userData.balance ?? 0) - FARM_SLOT_PRICE);
        const newExtraSlots = (userData.farmExtraSlots ?? 0) + 1;

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({
            ...userData,
            balance: newBalance,
            farmExtraSlots: newExtraSlots,
            updatedAt: Date.now(),
          })]
        );

        return {
          success: true,
          message: 'Slot comprado',
          data: { newBalance, farmExtraSlots: newExtraSlots, slotCapacity: currentSlots + 1 },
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
