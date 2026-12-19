/// <reference lib="deno.ns" />
// deployMachineFromInventory — despliega una máquina del inventario a la granja.
// Equivalente a la Cloud Function deployMachineFromInventory de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import { recalcFarmTotalsFromAsics } from '../_shared/economy.ts';

const BASE_FARM_SLOTS = 4;

interface UserDoc {
  uid: string;
  farmExtraSlots?: number;
  [key: string]: unknown;
}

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
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        const invRows = await exec('SELECT data FROM public.inventory WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('User not found');
        if (invRows.length === 0) throw new Error('Inventario vacío');

        const userData = userRows[0].data as unknown as UserDoc;
        const inventory = invRows[0].data as unknown as InventoryDoc;

        const machineIndex = (inventory.machines ?? []).findIndex((m) => m.id === asicId);
        if (machineIndex < 0) throw new Error('Máquina no encontrada en inventario');
        const machine = inventory.machines[machineIndex];

        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        const farm = farmRows.length > 0
          ? (farmRows[0].data as unknown as FarmDoc)
          : { uid: user.uid, asics: [], totalProduction: 0, totalEnergyCost: 0 };

        const slotCapacity = BASE_FARM_SLOTS + (userData.farmExtraSlots ?? 0);
        if ((farm.asics ?? []).length >= slotCapacity) {
          throw new Error('No hay espacio en la granja');
        }

        // Activar máquina
        const deployed = {
          ...machine,
          status: 'active',
          inventoryPaused: false,
          offlineSince: undefined,
        } as unknown as Record<string, unknown> & { id: string; production: number; energyCost: number };
        farm.asics = [...(farm.asics ?? []), deployed];
        farm.totalProduction = round2((farm.totalProduction ?? 0) + (deployed.production ?? 0));
        farm.totalEnergyCost = round2((farm.totalEnergyCost ?? 0) + (deployed.energyCost ?? 0));

        inventory.machines = (inventory.machines ?? []).filter((m) => m.id !== asicId);

        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...farm, updatedAt: Date.now() })]
        );
        await exec(
          `INSERT INTO public.inventory (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...inventory, updatedAt: Date.now() })]
        );

        return { success: true, message: 'Máquina desplegada', data: { asicId, destination: 'farm' } };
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
