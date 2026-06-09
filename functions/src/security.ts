import * as admin from 'firebase-admin';
import { HttpsError } from './callable';

function getDb() {
  return admin.firestore();
}

export type AdminAction =
  | 'checkAdminAccess'
  | 'getAdminDashboard'
  | 'getAdminUserDetail'
  | 'setUserAccessBlocked'
  | 'adminRechargeMcm'
  | 'getSimPlayersAdmin'
  | 'createSimPlayer'
  | 'updateSimPlayer'
  | 'deleteSimPlayer'
  | 'bulkCreateSimPlayers'
  | 'translateSimPlayerNickname';

const ADMIN_RATE_LIMITS: Record<AdminAction, { windowMs: number; max: number }> = {
  checkAdminAccess: { windowMs: 60_000, max: 30 },
  getAdminDashboard: { windowMs: 60_000, max: 20 },
  getAdminUserDetail: { windowMs: 60_000, max: 40 },
  setUserAccessBlocked: { windowMs: 60_000, max: 30 },
  adminRechargeMcm: { windowMs: 60_000, max: 20 },
  getSimPlayersAdmin: { windowMs: 60_000, max: 20 },
  createSimPlayer: { windowMs: 60_000, max: 30 },
  updateSimPlayer: { windowMs: 60_000, max: 40 },
  deleteSimPlayer: { windowMs: 60_000, max: 30 },
  bulkCreateSimPlayers: { windowMs: 60_000, max: 10 },
  translateSimPlayerNickname: { windowMs: 60_000, max: 40 },
};

export type PublicAction = 'getPublicFarmByNickname';

const PUBLIC_RATE_LIMITS: Record<PublicAction, { windowMs: number; max: number }> = {
  getPublicFarmByNickname: { windowMs: 60_000, max: 30 },
};

export type OpenAction = 'getServerPresence';

const OPEN_RATE_LIMITS: Record<OpenAction, { windowMs: number; max: number }> = {
  getServerPresence: { windowMs: 60_000, max: 60 },
};

export type EconomyAction =
  | 'buyAsic'
  | 'repairAsic'
  | 'resumeMining'
  | 'payEnergy'
  | 'claimRewards'
  | 'fuseMachines'
  | 'transferAsic'
  | 'listAsicForSale'
  | 'sellAsicToSystem'
  | 'cancelMarketplaceListing'
  | 'buyMarketplaceListing'
  | 'createCryptoDeposit'
  | 'syncCryptoDeposit'
  | 'requestWithdrawal'
  | 'syncWithdrawals'
  | 'getWithdrawalConfig'
  | 'purchaseMetaBot'
  | 'syncMetaBot'
  | 'setMetaBotEnabled'
  | 'purchaseFarmSlot'
  | 'buySurpriseBox'
  | 'claimReferralReward';

const RATE_LIMITS: Record<EconomyAction, { windowMs: number; max: number }> = {
  buyAsic: { windowMs: 60_000, max: 20 },
  repairAsic: { windowMs: 60_000, max: 30 },
  resumeMining: { windowMs: 60_000, max: 30 },
  payEnergy: { windowMs: 60_000, max: 20 },
  claimRewards: { windowMs: 60_000, max: 6 },
  fuseMachines: { windowMs: 60_000, max: 15 },
  transferAsic: { windowMs: 60_000, max: 10 },
  listAsicForSale: { windowMs: 60_000, max: 15 },
  sellAsicToSystem: { windowMs: 60_000, max: 15 },
  cancelMarketplaceListing: { windowMs: 60_000, max: 15 },
  buyMarketplaceListing: { windowMs: 60_000, max: 15 },
  createCryptoDeposit: { windowMs: 60_000, max: 10 },
  syncCryptoDeposit: { windowMs: 60_000, max: 30 },
  requestWithdrawal: { windowMs: 60_000, max: 8 },
  syncWithdrawals: { windowMs: 60_000, max: 20 },
  getWithdrawalConfig: { windowMs: 60_000, max: 30 },
  purchaseMetaBot: { windowMs: 60_000, max: 15 },
  syncMetaBot: { windowMs: 60_000, max: 12 },
  setMetaBotEnabled: { windowMs: 60_000, max: 30 },
  purchaseFarmSlot: { windowMs: 60_000, max: 20 },
  buySurpriseBox: { windowMs: 60_000, max: 30 },
  claimReferralReward: { windowMs: 60_000, max: 10 },
};

interface ASICLike {
  id: string;
  type: string;
  status: string;
  production: number;
  energyCost: number;
}

interface MachineConfigLike {
  production: number;
  energyCost: number;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Límite de llamadas admin por UID */
export async function enforceAdminRateLimit(uid: string, action: AdminAction): Promise<void> {
  const rule = ADMIN_RATE_LIMITS[action];
  const ref = getDb().collection('rate_limits').doc(`admin_${uid}_${action}`);
  const now = Date.now();

  await getDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data() as { windowStart?: number; count?: number } | undefined;
    const windowStart = data?.windowStart ?? now;
    const count = data?.count ?? 0;

    if (now - windowStart > rule.windowMs) {
      tx.set(ref, { windowStart: now, count: 1, updatedAt: now });
      return;
    }

    if (count >= rule.max) {
      throw new HttpsError(
        'resource-exhausted',
        'Demasiadas solicitudes de administración. Espera un momento.'
      );
    }

    tx.set(ref, { windowStart, count: count + 1, updatedAt: now });
  });
}

/** Límite de búsquedas públicas (visitas de granja, etc.) */
export async function enforcePublicRateLimit(uid: string, action: PublicAction): Promise<void> {
  const rule = PUBLIC_RATE_LIMITS[action];
  const ref = getDb().collection('rate_limits').doc(`public_${uid}_${action}`);
  const now = Date.now();

  await getDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data() as { windowStart?: number; count?: number } | undefined;
    const windowStart = data?.windowStart ?? now;
    const count = data?.count ?? 0;

    if (now - windowStart > rule.windowMs) {
      tx.set(ref, { windowStart: now, count: 1, updatedAt: now });
      return;
    }

    if (count >= rule.max) {
      throw new HttpsError(
        'resource-exhausted',
        'Demasiadas búsquedas seguidas. Espera un momento e inténtalo de nuevo.'
      );
    }

    tx.set(ref, { windowStart, count: count + 1, updatedAt: now });
  });
}

/** Límite de llamadas abiertas (sin auth) por clave e IP */
export async function enforceOpenRateLimit(key: string, action: OpenAction): Promise<void> {
  const rule = OPEN_RATE_LIMITS[action];
  const ref = getDb().collection('rate_limits').doc(`open_${action}_${key}`);
  const now = Date.now();

  await getDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data() as { windowStart?: number; count?: number } | undefined;
    const windowStart = data?.windowStart ?? now;
    const count = data?.count ?? 0;

    if (now - windowStart > rule.windowMs) {
      tx.set(ref, { windowStart: now, count: 1, updatedAt: now });
      return;
    }

    if (count >= rule.max) {
      throw new HttpsError(
        'resource-exhausted',
        'Demasiadas solicitudes. Espera un momento.'
      );
    }

    tx.set(ref, { windowStart, count: count + 1, updatedAt: now });
  });
}

/** Límite de llamadas por usuario y acción (anti-spam / anti-bot básico) */
export async function enforceRateLimit(uid: string, action: EconomyAction): Promise<void> {
  const rule = RATE_LIMITS[action];
  const ref = getDb().collection('rate_limits').doc(`${uid}_${action}`);
  const now = Date.now();

  await getDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data() as { windowStart?: number; count?: number } | undefined;
    const windowStart = data?.windowStart ?? now;
    const count = data?.count ?? 0;

    if (now - windowStart > rule.windowMs) {
      tx.set(ref, { windowStart: now, count: 1, updatedAt: now });
      return;
    }

    if (count >= rule.max) {
      throw new HttpsError(
        'resource-exhausted',
        'Demasiadas acciones seguidas. Espera un momento e inténtalo de nuevo.'
      );
    }

    tx.set(ref, { windowStart, count: count + 1, updatedAt: now });
  });
}

/** Comprueba IDs únicos y stats dentro de límites de catálogo */
export function assertFarmIntegrity(
  asics: ASICLike[],
  configs: Record<string, MachineConfigLike>
): void {
  const seen = new Set<string>();
  for (const asic of asics) {
    if (!asic.id || seen.has(asic.id)) {
      throw new HttpsError('failed-precondition', 'Inventario de máquinas inválido');
    }
    seen.add(asic.id);

    const cfg = configs[asic.type];
    if (!cfg) {
      throw new HttpsError('failed-precondition', 'Tipo de máquina no reconocido');
    }

    const maxProd = cfg.production * 1.05;
    const maxEnergy = cfg.energyCost * 1.05;
    if (asic.production > maxProd || asic.energyCost > maxEnergy) {
      throw new HttpsError('failed-precondition', 'Estadísticas de máquina fuera de rango');
    }
  }
}

export function recalcFarmTotalsFromAsics(asics: ASICLike[]) {
  const active = asics.filter((a) => a.status === 'active');
  return {
    totalProduction: round2(active.reduce((s, a) => s + a.production, 0)),
    totalEnergyCost: round2(active.reduce((s, a) => s + a.energyCost, 0)),
  };
}

export function assertBalance(balance: number): void {
  if (!Number.isFinite(balance) || balance < 0) {
    throw new HttpsError('failed-precondition', 'Balance inválido');
  }
}

interface TxResponse {
  success?: boolean;
  message?: string;
  data?: Record<string, unknown>;
}

/** Bitácora append-only para auditoría y detección de trampas */
export async function logEconomyEvent(
  uid: string,
  action: EconomyAction,
  result: TxResponse,
  requestData?: unknown
): Promise<void> {
  if (!result?.success) return;

  await getDb().collection('economy_ledger').add({
    uid,
    action,
    ts: Date.now(),
    balanceAfter: result.data?.newBalance ?? null,
    amount: result.data?.amount ?? result.data?.totalRewards ?? result.data?.price ?? null,
    asicId: result.data?.asicId ?? result.data?.listingId ?? null,
    request: sanitizeRequest(requestData),
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
}

function sanitizeRequest(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== 'object') return null;
  const copy = { ...(data as Record<string, unknown>) };
  delete copy.recipientEmail;
  return copy;
}
