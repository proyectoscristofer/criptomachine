/// <reference lib="deno.ns" />
// storeMachineInInventory — guarda una máquina de la granja en el inventario.
// Equivalente a la Cloud Function storeMachineInInventory de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import { recalcFarmTotalsFromAsics } from '../_shared/economy.ts';

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { id: string; production: number; energyCost: number }>;
  totalProduction: number;
  totalEnergyCost: number;
  [key: string]: unknown;
}

interface InventoryDoc {
  uid: string;
  machines: Array<Record<string, unknown> & { id: string }>;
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
    const asicId = String(body.asicId ?? '').trim();
    if (!asicId) {
      return new Response(JSON.stringify({ error: 'asicId required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        if (farmRows.length === 0) throw new Error('Granja no encontrada');
        const farm = farmRows[0].data as unknown as FarmDoc;

        const machineIndex = (farm.asics ?? []).findIndex((m) => m.id === asicId);
        if (machineIndex < 0) throw new Error('Máquina no encontrada en granja');
        const machine = farm.asics[machineIndex];

        // Pausar para inventario
        const stored = { ...machine, status: 'offline', inventoryPaused: true, offlineSince: Date.now() };

        farm.asics = (farm.asics ?? []).filter((m) => m.id !== asicId);
        const totals = recalcFarmTotalsFromAsics(
          farm.asics as unknown as Array<{ production: number; energyCost: number }>
        );

        const invRows = await exec('SELECT data FROM public.inventory WHERE id = $1', [user.uid]);
        const inventory = invRows.length > 0
          ? (invRows[0].data as unknown as InventoryDoc)
          : { uid: user.uid, machines: [] };
        inventory.machines = [...(inventory.machines ?? []), stored];

        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...farm, ...totals, updatedAt: Date.now() })]
        );
        await exec(
          `INSERT INTO public.inventory (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...inventory, updatedAt: Date.now() })]
        );

        return { success: true, message: 'Máquina guardada', data: { asicId, destination: 'inventory' } };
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
