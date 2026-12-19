/// <reference lib="deno.ns" />
// buyAsic — compra una máquina ASIC.
// Equivalente a la Cloud Function buyAsic de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

interface UserDoc {
  uid: string;
  email: string;
  balance: number;
  coupons: number;
  hasRecharged: boolean;
  nickname?: string;
  nicknameLower?: string;
  referrerId?: string;
  referralFirstMachinePointsGranted?: boolean;
  referralFirstPurchaseDiscountUsed?: boolean;
  referralFirstPurchaseDiscountEligible?: boolean;
  farmExtraSlots?: number;
  fragments?: Record<string, number>;
  createdAt: number;
  updatedAt: number;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: AsicDoc[];
  totalProduction: number;
  totalEnergyCost: number;
  createdAt: number;
  updatedAt: number;
}

interface AsicDoc {
  id: string;
  type: string;
  level: number;
  status: string;
  durability: number;
  maxDurability: number;
  energyCost: number;
  production: number;
  lastClaim: number;
  lastEnergyPaid?: number;
  profitMultiplier?: number;
  createdAt: number;
  boughtAt: number;
  nextRepairDue?: number;
  [key: string]: unknown;
}

interface MachineConfig {
  price: number;
  energyCost: number;
  production: number;
  level?: number;
}

// Configuración mínima de máquinas (se completa desde el frontend)
const MACHINE_CONFIGS: Record<string, MachineConfig> = {
  'Andromeda-V0': { price: 10, energyCost: 1, production: 1.2 },
  'Andromeda-V1': { price: 25, energyCost: 2, production: 3 },
  'Andromeda-V2': { price: 60, energyCost: 4, production: 7.5 },
  'Andromeda-V3': { price: 150, energyCost: 8, production: 18 },
  'Andromeda-V4': { price: 350, energyCost: 15, production: 42 },
  'Andromeda-V5': { price: 800, energyCost: 30, production: 95 },
  'Nebula-V1': { price: 40, energyCost: 3, production: 5 },
  'Nebula-V2': { price: 100, energyCost: 6, production: 12 },
  'Nebula-V3': { price: 250, energyCost: 12, production: 30 },
  'Nebula-V4': { price: 600, energyCost: 25, production: 70 },
  'Nebula-V5': { price: 1400, energyCost: 50, production: 160 },
  'TitanGrid-V1': { price: 80, energyCost: 5, production: 10 },
  'TitanGrid-V2': { price: 200, energyCost: 10, production: 24 },
  'TitanGrid-V3': { price: 500, energyCost: 20, production: 60 },
  'TitanGrid-V4': { price: 1200, energyCost: 40, production: 140 },
  'TitanGrid-V5': { price: 2800, energyCost: 80, production: 320 },
};

const REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE = 0.1;
const REPAIR_CYCLE_MS = 7 * 24 * 60 * 60 * 1000;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function createAsicFromConfig(
  machineType: string,
  cfg: MachineConfig,
  asicId: string
): AsicDoc {
  const now = Date.now();
  return {
    id: asicId,
    type: machineType,
    level: cfg.level ?? 1,
    status: 'active',
    durability: 100,
    maxDurability: 100,
    energyCost: cfg.energyCost,
    production: cfg.production,
    lastClaim: now,
    lastEnergyPaid: now,
    profitMultiplier: 1,
    createdAt: now,
    boughtAt: now,
    nextRepairDue: now + REPAIR_CYCLE_MS,
  };
}

function normalizeReferralNickname(code: string): string {
  return code.trim().toLowerCase().replace(/^@/, '');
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
    const machineType = String(body.machineType ?? '');
    const referralCode = body.referralCode ? String(body.referralCode) : undefined;

    if (!machineType || !MACHINE_CONFIGS[machineType]) {
      return new Response(JSON.stringify({ error: 'Invalid machine type' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const machineConfig = MACHINE_CONFIGS[machineType];
    const listPrice = machineConfig.price;

    try {
      const result = await transaction(async (exec) => {
        // Leer user y farm
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) {
          throw new Error('User not found');
        }
        const userData = userRows[0].data as unknown as UserDoc;

        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        const farmData = farmRows.length > 0
          ? (farmRows[0].data as unknown as FarmDoc)
          : null;

        const machineCount = farmData?.asics?.length ?? 0;
        const isFirstMachine = machineCount === 0;

        // Referido
        let referrerId: string | undefined;
        if (referralCode) {
          const nick = normalizeReferralNickname(referralCode);
          if (nick && nick !== (userData.nicknameLower ?? '')) {
            const refRows = await exec(
              "SELECT data FROM public.users WHERE data->>'nicknameLower' = $1 LIMIT 1",
              [nick]
            );
            if (refRows.length > 0) {
              referrerId = String((refRows[0].data as unknown as UserDoc).uid);
            }
          }
        } else if (userData.referrerId) {
          referrerId = userData.referrerId;
        }

        // Descuento primera compra con referido
        let price = listPrice;
        let appliedFirstPurchaseDiscount = false;
        if (
          isFirstMachine &&
          !userData.referralFirstPurchaseDiscountUsed &&
          referrerId &&
          referrerId !== user.uid
        ) {
          appliedFirstPurchaseDiscount = true;
          price = round2(listPrice * (1 - REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE));
        }

        // Verificar balance
        if ((userData.balance ?? 0) < price) {
          throw new Error('Insufficient balance');
        }

        // Crear ASIC
        const asicId = `${machineType}-${Date.now()}`;
        const newAsic = createAsicFromConfig(machineType, machineConfig, asicId);

        // Actualizar balance
        const newBalance = round2((userData.balance ?? 0) - price);
        const userUpdates: Record<string, unknown> = {
          ...userData,
          balance: newBalance,
          updatedAt: Date.now(),
        };
        if (appliedFirstPurchaseDiscount) {
          userUpdates.referralFirstPurchaseDiscountUsed = true;
          userUpdates.referralFirstPurchaseDiscountEligible = false;
        }

        // Añadir a farm o inventory
        const farm = farmData ?? {
          uid: user.uid,
          asics: [],
          totalProduction: 0,
          totalEnergyCost: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        farm.asics = [...(farm.asics ?? []), newAsic];
        farm.totalProduction = round2(
          (farm.totalProduction ?? 0) + newAsic.production
        );
        farm.totalEnergyCost = round2(
          (farm.totalEnergyCost ?? 0) + newAsic.energyCost
        );
        farm.updatedAt = Date.now();

        // Escribir
        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify(userUpdates)]
        );
        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify(farm)]
        );

        return {
          success: true,
          message: `Successfully purchased ${machineType}`,
          data: {
            asicId,
            newBalance,
            machineType,
            destination: 'farm',
          },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = msg === 'User not found' ? 404
        : msg === 'Insufficient balance' ? 400
        : 500;
      return new Response(JSON.stringify({ error: msg }), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
