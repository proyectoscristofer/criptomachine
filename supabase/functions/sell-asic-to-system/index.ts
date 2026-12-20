/// <reference lib="deno.ns" />
// sellAsicToSystem — vende una máquina al sistema por MCM.
// Equivalente a la Cloud Function sellAsicToSystem de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import { MACHINE_CONFIGS, round2, recalcFarmTotalsFromAsics, assertBalance } from '../_shared/economy.ts';

const SYSTEM_BUYBACK_DISCOUNT = 0.3;
const SYSTEM_BUYBACK_CATALOG_CAP = 0.85;
const SYSTEM_SELL_COOLDOWN_MS = 5 * 60 * 1000;

interface UserDoc {
  uid: string;
  email: string;
  balance: number;
  [key: string]: unknown;
}

interface AsicDoc {
  id: string;
  type: string;
  production: number;
  energyCost: number;
  disasterPaused?: boolean;
  boughtAt?: number;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: AsicDoc[];
  totalProduction: number;
  totalEnergyCost: number;
  [key: string]: unknown;
}

// Comprar al sistema usa un precio de recompra simplificado basado en el precio catálogo.
function getSystemBuybackPrice(machineType: string): number {
  const cfg = MACHINE_CONFIGS[machineType];
  if (!cfg) return 0;
  const discountedPrice = round2(cfg.price * (1 - SYSTEM_BUYBACK_DISCOUNT));
  const catalogCap = round2(cfg.price * SYSTEM_BUYBACK_CATALOG_CAP);
  return round2(Math.min(discountedPrice, catalogCap));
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
    const asicId = String(body.asicId ?? '');
    if (!asicId) {
      return new Response(JSON.stringify({ error: 'ASIC ID required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('Usuario no encontrado');
        if (farmRows.length === 0) throw new Error('Granja no encontrada');

        const userData = userRows[0].data as unknown as UserDoc;
        const farm = farmRows[0].data as unknown as FarmDoc;

        // Verificar listings activos
        const listings = await exec(
          "SELECT data FROM public.marketplace_listings WHERE data->>'sellerId' = $1",
          [user.uid]
        );
        for (const l of listings) {
          const listing = l.data as unknown as { asic?: { id?: string } };
          if (listing.asic?.id === asicId) {
            throw new Error('Cancela el anuncio del marketplace antes de vender al sistema');
          }
        }

        const idx = farm.asics.findIndex((a) => a.id === asicId);
        if (idx < 0) {
          throw new Error('Máquina no encontrada en tu granja');
        }

        const asic = farm.asics[idx];
        if (asic.disasterPaused) {
          throw new Error('Reanuda la máquina antes de venderla');
        }
        if (Date.now() - (asic.boughtAt ?? 0) < SYSTEM_SELL_COOLDOWN_MS) {
          throw new Error('Debes esperar 5 min tras comprar o fusionar antes de vender');
        }

        const buybackPrice = getSystemBuybackPrice(asic.type);
        if (buybackPrice <= 0) {
          throw new Error('Esta máquina no puede venderse al sistema');
        }

        const updatedAsics = farm.asics.filter((a) => a.id !== asicId);
        const totals = recalcFarmTotalsFromAsics(updatedAsics);
        const newBalance = round2((userData.balance ?? 0) + buybackPrice);
        assertBalance(newBalance);

        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [user.uid, JSON.stringify({ ...userData, balance: newBalance, updatedAt: Date.now() })]
        );
        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...farm, asics: updatedAsics, ...totals, updatedAt: Date.now() })]
        );

        return {
          success: true,
          message: `Vendiste al sistema por ${buybackPrice} MCM`,
          data: { asicId, buybackPrice, newBalance, machineType: asic.type },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = /no encontrado/i.test(msg) ? 404 : 400;
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);