import * as admin from 'firebase-admin';
import { HttpsError, publicOnCall } from './callable';
import { getFarmSlotCapacity } from './config/farmSlots';
import { isMetaBotActive, isMetaBotEnabled } from './config/metaBot';
import { buildSimPublicFarm, nicknameLookupKey, type SimPlayerDoc } from './simPlayers';

const USER_NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;
const SIM_NICKNAME_RE = /^[\p{L}\p{N}_]{3,16}$/u;

interface UserDoc {
  uid: string;
  nickname?: string;
  nicknameLower?: string;
  farmExtraSlots?: number;
  metaBotExpiresAt?: number;
  metaBotEnabled?: boolean;
  blocked?: boolean;
}

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown>>;
  totalProduction: number;
  totalEnergyCost: number;
}

interface PublicAsic {
  id: string;
  type: string;
  level: number;
  status: string;
  durability: number;
  maxDurability?: number;
  energyCost: number;
  production: number;
  lastClaim: number;
  lastEnergyPaid?: number;
  disasterPaused?: boolean;
  profitMultiplier?: number;
}

function toPublicAsic(raw: Record<string, unknown>): PublicAsic {
  return {
    id: String(raw.id ?? ''),
    type: String(raw.type ?? ''),
    level: Number(raw.level ?? 1),
    status: String(raw.status ?? 'offline'),
    durability: Number(raw.durability ?? 0),
    maxDurability: raw.maxDurability != null ? Number(raw.maxDurability) : undefined,
    energyCost: Number(raw.energyCost ?? 0),
    production: Number(raw.production ?? 0),
    lastClaim: Number(raw.lastClaim ?? 0),
    lastEnergyPaid: raw.lastEnergyPaid != null ? Number(raw.lastEnergyPaid) : undefined,
    disasterPaused: raw.disasterPaused === true,
    profitMultiplier: raw.profitMultiplier != null ? Number(raw.profitMultiplier) : undefined,
  };
}

function getDb() {
  return admin.firestore();
}

export async function findUserByNickname(nickname: string): Promise<UserDoc | null> {
  const trimmed = nickname.trim();
  if (!USER_NICKNAME_RE.test(trimmed)) {
    return null;
  }

  const lower = trimmed.toLowerCase();
  const db = getDb();

  const byLower = await db.collection('users').where('nicknameLower', '==', lower).limit(2).get();
  if (byLower.size === 1) return byLower.docs[0].data() as UserDoc;
  if (byLower.size > 1) {
    throw new HttpsError('internal', 'Conflicto al buscar jugador');
  }

  const byExact = await db.collection('users').where('nickname', '==', trimmed).limit(2).get();
  if (byExact.size === 1) return byExact.docs[0].data() as UserDoc;

  if (lower !== trimmed) {
    const byLegacyLower = await db.collection('users').where('nickname', '==', lower).limit(2).get();
    if (byLegacyLower.size === 1) return byLegacyLower.docs[0].data() as UserDoc;
  }

  return null;
}

async function findSimPlayerByNickname(nickname: string): Promise<SimPlayerDoc | null> {
  const trimmed = nickname.trim();
  if (!SIM_NICKNAME_RE.test(trimmed)) return null;
  const lower = nicknameLookupKey(trimmed);
  const db = getDb();
  const snap = await db.collection('simPlayers').where('nicknameLower', '==', lower).limit(1).get();
  if (snap.empty) return null;
  const sim = snap.docs[0].data() as SimPlayerDoc;
  return sim.enabled ? sim : null;
}

export const getPublicFarmByNickname = publicOnCall('getPublicFarmByNickname', async (data) => {
  const nickname = String(data?.nickname ?? '').trim();
  if (!nickname) {
    throw new HttpsError('invalid-argument', 'Indica un nickname');
  }

  const user = await findUserByNickname(nickname);
  if (!user?.uid) {
    const sim = await findSimPlayerByNickname(nickname);
    if (!sim) {
      return {
        success: false,
        message: 'Jugador no encontrado',
        error: 'Jugador no encontrado',
      };
    }
    return {
      success: true,
      message: 'Granja cargada',
      data: buildSimPublicFarm(sim, sim.nickname),
    };
  }

  if (user.blocked) {
    return {
      success: false,
      message: 'Granja no disponible',
      error: 'Granja no disponible',
    };
  }

  const farmSnap = await getDb().collection('farms').doc(user.uid).get();
  const farm = farmSnap.exists ? (farmSnap.data() as FarmDoc) : null;
  const asics = (farm?.asics ?? []).map((a) => toPublicAsic(a));
  const extraSlots = user.farmExtraSlots ?? 0;
  const slotCapacity = getFarmSlotCapacity(extraSlots);
  const now = Date.now();
  const metaBotActive = isMetaBotActive(user.metaBotExpiresAt, now);
  const metaBotRunning = metaBotActive && isMetaBotEnabled(user.metaBotEnabled);

  return {
    success: true,
    message: 'Granja cargada',
    data: {
      nickname: user.nickname ?? nickname,
      farmExtraSlots: extraSlots,
      slotCapacity,
      machineCount: asics.length,
      totalProduction: farm?.totalProduction ?? 0,
      totalEnergyCost: farm?.totalEnergyCost ?? 0,
      metaBotActive,
      metaBotRunning,
      asics,
    },
  };
});
