/// <reference lib="deno.ns" />
// useShield — activa un escudo consumible (storm/tornado/blizzard/sandstorm).
// Equivalente a las Cloud Functions useStormShield/useTornadoShield/useBlizzardShield/useSandstormShield.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

const SHIELD_DURATION_MS = 24 * 60 * 60 * 1000; // 24h

// Mapa: itemId → campo del usuario
const SHIELD_FIELD: Record<string, string> = {
  storm_shield: 'stormShieldUntil',
  tornado_shield: 'tornadoShieldUntil',
  blizzard_shield: 'blizzardShieldUntil',
  sandstorm_shield: 'sandstormShieldUntil',
};

interface UserDoc {
  uid: string;
  [key: string]: unknown;
}

interface InventoryDoc {
  uid: string;
  consumables?: Record<string, number>;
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
    const itemId = String(body.itemId ?? '').trim();

    const field = SHIELD_FIELD[itemId];
    if (!field) {
      return new Response(JSON.stringify({ error: 'Invalid shield item' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const invRows = await exec('SELECT data FROM public.inventory WHERE id = $1', [user.uid]);
        if (invRows.length === 0) throw new Error('Inventario no encontrado');
        const inventory = invRows[0].data as unknown as InventoryDoc;

        const owned = inventory.consumables?.[itemId] ?? 0;
        if (owned <= 0) {
          throw new Error('No tienes este escudo');
        }

        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('User not found');
        const userData = userRows[0].data as unknown as UserDoc;

        const now = Date.now();
        const until = now + SHIELD_DURATION_MS;

        // Consumir 1
        const consumables = { ...(inventory.consumables ?? {}) };
        consumables[itemId] = owned - 1;

        await exec(
          `INSERT INTO public.inventory (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...inventory, consumables, updatedAt: now })]
        );
        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...userData, [field]: until, updatedAt: now })]
        );

        return { success: true, message: 'Escudo activado', data: { itemId, until } };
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
