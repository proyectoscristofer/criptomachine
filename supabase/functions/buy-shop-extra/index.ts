/// <reference lib="deno.ns" />
// buyShopExtra — compra un extra de tienda (escudos).
// Equivalente a la Cloud Function buyShopExtra de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

const SHOP_EXTRA_PRICES: Record<string, number> = {
  storm_shield: 50,
  tornado_shield: 50,
  blizzard_shield: 50,
  sandstorm_shield: 50,
};

const VALID_EXTRAS = new Set(Object.keys(SHOP_EXTRA_PRICES));

interface UserDoc {
  uid: string;
  balance: number;
  [key: string]: unknown;
}

interface InventoryDoc {
  uid: string;
  consumables?: Record<string, number>;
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

    const body = await req.json().catch(() => ({}));
    const itemId = String(body.itemId ?? '').trim();

    if (!VALID_EXTRAS.has(itemId)) {
      return new Response(JSON.stringify({ error: 'Invalid shop extra' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    const price = SHOP_EXTRA_PRICES[itemId];

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('User not found');
        const userData = userRows[0].data as unknown as UserDoc;

        if ((userData.balance ?? 0) < price) {
          throw new Error('Insufficient balance');
        }

        const newBalance = round2((userData.balance ?? 0) - price);
        const now = Date.now();

        const invRows = await exec('SELECT data FROM public.inventory WHERE id = $1', [user.uid]);
        const inventory = invRows.length > 0
          ? (invRows[0].data as unknown as InventoryDoc)
          : { uid: user.uid, machines: [], unopenedBoxes: {}, consumables: {} };
        const consumables = { ...(inventory.consumables ?? {}) };
        consumables[itemId] = (consumables[itemId] ?? 0) + 1;

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...userData, balance: newBalance, updatedAt: now })]
        );
        await exec(
          `INSERT INTO public.inventory (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...inventory, consumables, updatedAt: now })]
        );

        return {
          success: true,
          message: 'Extra item purchased',
          data: { itemId, price, newBalance, owned: consumables[itemId] ?? 0 },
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
