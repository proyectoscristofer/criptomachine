/// <reference lib="deno.ns" />
// buySurpriseBox — compra una caja sorpresa.
// Equivalente a la Cloud Function buySurpriseBox de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

const FRAGMENTS_PER_BOX = 3;

const SURPRISE_BOXES: Record<string, { name: string; price: number }> = {
  spark: { name: 'Caja SPARK', price: 1 },
  andromeda: { name: 'Caja ANDROMEDA', price: 1.5 },
  nebula: { name: 'Caja NEBULA', price: 2.5 },
  titangrid: { name: 'Caja TITAN-GRID', price: 4 },
  voidrunner: { name: 'Caja VOID-RUNNER', price: 6 },
  genesisprime: { name: 'Caja GENESIS-PRIME', price: 9 },
  ironfoundry: { name: 'Caja IRON-FOUNDRY', price: 380 },
  coredrill: { name: 'Caja CORE-DRILL', price: 420 },
  fluxreactor: { name: 'Caja FLUX-REACTOR', price: 460 },
  steelforge: { name: 'Caja STEEL-FORGE', price: 500 },
  gridmaster: { name: 'Caja GRID-MASTER', price: 540 },
  megahash: { name: 'Caja MEGA-HASH', price: 580 },
};

interface UserDoc {
  uid: string;
  balance: number;
  [key: string]: unknown;
}

interface InventoryDoc {
  uid: string;
  unopenedBoxes: Record<string, number>;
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
    const line = String(body.line ?? '');
    const quantity = Math.max(1, Math.min(10, Number(body.quantity ?? 1)));

    const box = SURPRISE_BOXES[line];
    if (!box) {
      return new Response(JSON.stringify({ error: 'Línea de caja inválida' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    const totalPrice = round2(box.price * quantity);

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('Usuario no encontrado');
        const userData = userRows[0].data as unknown as UserDoc;

        if ((userData.balance ?? 0) < totalPrice) {
          throw new Error('Saldo insuficiente');
        }

        const invRows = await exec('SELECT data FROM public.inventory WHERE id = $1', [user.uid]);
        const inv = invRows.length > 0
          ? (invRows[0].data as unknown as InventoryDoc)
          : { uid: user.uid, unopenedBoxes: {} };

        inv.unopenedBoxes = { ...(inv.unopenedBoxes ?? {}), [line]: (inv.unopenedBoxes?.[line] ?? 0) + quantity };

        const newBalance = round2((userData.balance ?? 0) - totalPrice);

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...userData, balance: newBalance, updatedAt: Date.now() })]
        );
        await exec(
          `INSERT INTO public.inventory (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...inv, updatedAt: Date.now() })]
        );

        return {
          success: true,
          message: 'Caja comprada',
          data: { line, quantity, totalPrice, newBalance },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
