import { logger } from 'firebase-functions/logger';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { HttpsError, legacyOnCall, openOnCall } from './callable';
import { assertIsAdmin } from './admin';
import { db } from './firebaseAdmin';
import { enforceAdminRateLimit, type AdminAction } from './security';
import { MACHINE_CONFIGS } from './machines';
import { getFarmSlotCapacity } from './config/farmSlots';
import { ONE_DAY_MS } from './config/metaBot';
import {
  computeServerLoadPercent,
  GAME_SERVER_IDS,
  isGameServerId,
  type GameServerId,
} from './config/gameServers';

const NICKNAME_RE = /^[\p{L}\p{N}_]{3,16}$/u;

const TRANSLATE_TARGETS = {
  zh: 'zh-CN',
  ru: 'ru',
  pl: 'pl',
  ar: 'ar',
  es: 'es',
} as const;

type TranslateTarget = keyof typeof TRANSLATE_TARGETS;

function nicknameLookupKey(nickname: string): string {
  return nickname.trim().normalize('NFKC').toLocaleLowerCase('und');
}

export { nicknameLookupKey };

export function sanitizeSimNickname(raw: string): string {
  const s = raw
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^\p{L}\p{N}_]/gu, '');
  const graphemes = [...s];
  if (graphemes.length < 3) {
    throw new HttpsError('invalid-argument', 'Nickname too short after translation');
  }
  return graphemes.slice(0, 16).join('');
}

async function translateNicknameText(text: string, target: TranslateTarget): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new HttpsError('invalid-argument', 'Text required');
  }
  const dest = TRANSLATE_TARGETS[target];
  const langpair = `auto|${dest}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=${langpair}`;

  const resp = await fetch(url);
  if (!resp.ok) {
    throw new HttpsError('unavailable', 'Translation service unavailable');
  }
  const json = (await resp.json()) as {
    responseData?: { translatedText?: string };
  };
  const translated = json.responseData?.translatedText?.trim();
  if (!translated) {
    throw new HttpsError('internal', 'Empty translation result');
  }
  return sanitizeSimNickname(translated);
}

export interface SimPlayerDoc {
  nickname: string;
  nicknameLower: string;
  serverId: GameServerId;
  enabled: boolean;
  nationality?: string;
  machineTypes: string[];
  farmExtraSlots?: number;
  metaBotActive?: boolean;
  lastActiveAt: number;
  createdAt: number;
  updatedAt: number;
  createdBy: string;
}

interface AdminAuth {
  uid: string;
  token: { email?: string };
}

interface ServerPresenceEntry {
  simCount: number;
  loadPercent: number;
}

export interface ServerPresenceDoc {
  asia: ServerPresenceEntry;
  europe: ServerPresenceEntry;
  latam: ServerPresenceEntry;
  updatedAt: number;
}

const MACHINE_PRESETS: string[][] = [
  ['Spark-V1'],
  ['Spark-V1', 'Spark-V1'],
  ['Andromeda-V0'],
  ['Andromeda-V0', 'Nebula-V1'],
  ['Nebula-V1'],
  ['Nebula-V1', 'Nebula-V1'],
  ['Spark-V2', 'Andromeda-V0'],
  ['TitanGrid-V1'],
  ['TitanGrid-V1', 'Spark-V1'],
  ['VoidRunner-V1'],
  ['GenesisPrime-V1'],
  ['Spark-V3', 'Nebula-V2'],
];

const NICKNAME_PREFIXES = ['crypto', 'miner', 'hash', 'node', 'mcm', 'block', 'satoshi', 'alpha', 'beta'];
const NICKNAME_SUFFIXES = ['kai', 'max', 'pro', 'x', '47', '21', '88', '99', 'neo', 'ace'];

function pickRandomMachinePreset(): string[] {
  const preset = MACHINE_PRESETS[Math.floor(Math.random() * MACHINE_PRESETS.length)];
  return preset.filter((t) => MACHINE_CONFIGS[t]);
}

function pickRandomServer(): GameServerId {
  return GAME_SERVER_IDS[Math.floor(Math.random() * GAME_SERVER_IDS.length)];
}

function generateNicknameCandidate(namePrefix?: string): string {
  const prefix = (namePrefix?.trim() || NICKNAME_PREFIXES[Math.floor(Math.random() * NICKNAME_PREFIXES.length)])
    .replace(/[^a-zA-Z0-9_]/g, '')
    .slice(0, 8) || 'miner';
  const roll = Math.random();
  if (roll < 0.35) {
    const suffix = NICKNAME_SUFFIXES[Math.floor(Math.random() * NICKNAME_SUFFIXES.length)];
    return `${prefix}_${suffix}`.slice(0, 16);
  }
  const num = Math.floor(Math.random() * 900) + 100;
  if (roll < 0.7) {
    return `${prefix}_${num}`.slice(0, 16);
  }
  return `${prefix}${num}`.slice(0, 16);
}

async function isNicknameTaken(lower: string): Promise<boolean> {
  const [usersSnap, simSnap] = await Promise.all([
    db.collection('users').where('nicknameLower', '==', lower).limit(1).get(),
    db.collection('simPlayers').where('nicknameLower', '==', lower).limit(1).get(),
  ]);
  return !usersSnap.empty || !simSnap.empty;
}

async function assertNicknameAvailable(nickname: string, excludeId?: string): Promise<string> {
  const trimmed = nickname.trim();
  if (!NICKNAME_RE.test(trimmed)) {
    throw new HttpsError('invalid-argument', 'Nickname: 3–16 caracteres (letras, números o _)');
  }
  const lower = nicknameLookupKey(trimmed);
  if (excludeId) {
    const existing = await db.collection('simPlayers').doc(excludeId).get();
    if (existing.exists && (existing.data() as SimPlayerDoc).nicknameLower === lower) {
      return trimmed;
    }
  }
  if (await isNicknameTaken(lower)) {
    throw new HttpsError('already-exists', 'Nickname already in use');
  }
  return trimmed;
}

async function generateUniqueNickname(namePrefix?: string, maxAttempts = 40): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    const candidate = generateNicknameCandidate(namePrefix);
    if (!NICKNAME_RE.test(candidate)) continue;
    if (!(await isNicknameTaken(nicknameLookupKey(candidate)))) {
      return candidate;
    }
  }
  throw new HttpsError('resource-exhausted', 'Could not generate a unique nickname');
}

async function runAdmin<T>(
  action: AdminAction,
  auth: AdminAuth,
  handler: () => Promise<T>
): Promise<T> {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, action);
  return handler();
}

export async function refreshServerPresence(now = Date.now()): Promise<ServerPresenceDoc> {
  const counts: Record<GameServerId, number> = { asia: 0, europe: 0, latam: 0 };

  const snap = await db.collection('simPlayers').where('enabled', '==', true).get();
  snap.forEach((doc) => {
    const serverId = (doc.data() as SimPlayerDoc).serverId;
    if (isGameServerId(serverId)) {
      counts[serverId] += 1;
    }
  });

  const presence: ServerPresenceDoc = {
    asia: {
      simCount: counts.asia,
      loadPercent: computeServerLoadPercent('asia', counts.asia, now),
    },
    europe: {
      simCount: counts.europe,
      loadPercent: computeServerLoadPercent('europe', counts.europe, now),
    },
    latam: {
      simCount: counts.latam,
      loadPercent: computeServerLoadPercent('latam', counts.latam, now),
    },
    updatedAt: now,
  };

  await db.collection('config').doc('serverPresence').set(presence);
  return presence;
}

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function buildSimPublicFarm(sim: SimPlayerDoc, displayNickname: string) {
  const now = Date.now();
  const seed = hashSeed(sim.nicknameLower);
  const extraSlots = sim.farmExtraSlots ?? 0;
  const slotCapacity = getFarmSlotCapacity(extraSlots);
  const types = (sim.machineTypes ?? []).filter((t) => MACHINE_CONFIGS[t]);

  const asics = types.map((type, idx) => {
    const cfg = MACHINE_CONFIGS[type];
    const offset = (seed + idx * 17) % 5;
    const durability = 72 + ((seed + idx * 11) % 24);
    const claimOffset = ONE_DAY_MS * (0.2 + ((seed + idx) % 8) * 0.1);
    const machineNow = now - offset * 3_600_000;
    return {
      id: `sim-${sim.nicknameLower}-${idx}-${type}`,
      type,
      level: cfg.level,
      status: 'active',
      durability,
      maxDurability: 100,
      energyCost: cfg.energyCost,
      production: cfg.production,
      lastClaim: machineNow - claimOffset,
      lastEnergyPaid: machineNow,
      disasterPaused: false,
      profitMultiplier: 1,
    };
  });

  const active = asics.filter((a) => a.status === 'active');
  const totalProduction = active.reduce((s, a) => s + a.production, 0);
  const totalEnergyCost = active.reduce((s, a) => s + a.energyCost, 0);
  const metaBotActive = sim.metaBotActive === true;
  const metaBotRunning = metaBotActive;

  return {
    nickname: displayNickname,
    farmExtraSlots: extraSlots,
    slotCapacity,
    machineCount: asics.length,
    totalProduction,
    totalEnergyCost,
    metaBotActive,
    metaBotRunning,
    asics,
  };
}

async function logSimAdminAction(
  action: string,
  adminUid: string,
  payload: Record<string, unknown>
): Promise<void> {
  await db.collection('admin_logs').add({
    action,
    adminUid,
    ...payload,
    createdAt: Date.now(),
  });
}

export const getSimPlayersAdmin = legacyOnCall(async (_data, auth) => {
  return runAdmin('getSimPlayersAdmin', auth, async () => {
    const snap = await db.collection('simPlayers').orderBy('createdAt', 'desc').get();
    const players = snap.docs.map((doc) => ({ id: doc.id, ...(doc.data() as SimPlayerDoc) }));
    const countsByServer: Record<GameServerId, number> = { asia: 0, europe: 0, latam: 0 };
    let enabledCount = 0;

    for (const p of players) {
      if (p.enabled) {
        enabledCount += 1;
        if (isGameServerId(p.serverId)) countsByServer[p.serverId] += 1;
      }
    }

    return {
      success: true,
      data: {
        players,
        countsByServer,
        enabledCount,
        totalCount: players.length,
      },
    };
  });
});

export const translateSimPlayerNickname = legacyOnCall(async (data, auth) => {
  return runAdmin('translateSimPlayerNickname', auth, async () => {
    const text = String(data?.text ?? '');
    const target = String(data?.target ?? '') as TranslateTarget;
    if (!(target in TRANSLATE_TARGETS)) {
      throw new HttpsError('invalid-argument', 'Invalid target language');
    }
    const nickname = await translateNicknameText(text, target);
    return { success: true, data: { nickname } };
  });
});

export const createSimPlayer = legacyOnCall(async (data, auth) => {
  return runAdmin('createSimPlayer', auth, async () => {
    const nickname = await assertNicknameAvailable(String(data?.nickname ?? ''));
    const serverId = String(data?.serverId ?? '');
    if (!isGameServerId(serverId)) {
      throw new HttpsError('invalid-argument', 'Invalid serverId');
    }

    const machineTypes = Array.isArray(data?.machineTypes)
      ? (data.machineTypes as string[]).filter((t) => MACHINE_CONFIGS[t])
      : pickRandomMachinePreset();

    if (!machineTypes.length) {
      throw new HttpsError('invalid-argument', 'At least one valid machine type required');
    }

    const now = Date.now();
    const doc: SimPlayerDoc = {
      nickname,
      nicknameLower: nicknameLookupKey(nickname),
      serverId,
      enabled: data?.enabled !== false,
      machineTypes,
      metaBotActive: data?.metaBotActive === true,
      lastActiveAt: now - Math.floor(Math.random() * ONE_DAY_MS),
      createdAt: now,
      updatedAt: now,
      createdBy: auth.uid,
    };

    const ref = await db.collection('simPlayers').add(doc);
    await refreshServerPresence(now);
    await logSimAdminAction('create_sim_player', auth.uid, { simPlayerId: ref.id, nickname });

    return { success: true, data: { id: ref.id, ...doc } };
  });
});

export const updateSimPlayer = legacyOnCall(async (data, auth) => {
  return runAdmin('updateSimPlayer', auth, async () => {
    const id = String(data?.id ?? '').trim();
    if (!id) throw new HttpsError('invalid-argument', 'Missing id');

    const ref = db.collection('simPlayers').doc(id);
    const snap = await ref.get();
    if (!snap.exists) throw new HttpsError('not-found', 'Sim player not found');

    const patch: Partial<SimPlayerDoc> = { updatedAt: Date.now() };

    if (data?.nickname != null) {
      const nickname = await assertNicknameAvailable(String(data.nickname), id);
      patch.nickname = nickname;
      patch.nicknameLower = nicknameLookupKey(nickname);
    }
    if (data?.serverId != null) {
      const serverId = String(data.serverId);
      if (!isGameServerId(serverId)) {
        throw new HttpsError('invalid-argument', 'Invalid serverId');
      }
      patch.serverId = serverId;
    }
    if (data?.enabled != null) patch.enabled = data.enabled === true;
    if (data?.nationality != null) patch.nationality = String(data.nationality);
    if (data?.machineTypes != null) {
      const machineTypes = (data.machineTypes as string[]).filter((t) => MACHINE_CONFIGS[t]);
      if (!machineTypes.length) {
        throw new HttpsError('invalid-argument', 'At least one valid machine type required');
      }
      patch.machineTypes = machineTypes;
    }
    if (data?.farmExtraSlots != null) {
      patch.farmExtraSlots = Math.max(0, Math.floor(Number(data.farmExtraSlots)));
    }
    if (data?.metaBotActive != null) patch.metaBotActive = data.metaBotActive === true;
    if (data?.lastActiveAt != null) patch.lastActiveAt = Number(data.lastActiveAt);

    await ref.update(patch);
    await refreshServerPresence();
    await logSimAdminAction('update_sim_player', auth.uid, { simPlayerId: id, patch });

    const updated = await ref.get();
    return { success: true, data: { id, ...(updated.data() as SimPlayerDoc) } };
  });
});

export const deleteSimPlayer = legacyOnCall(async (data, auth) => {
  return runAdmin('deleteSimPlayer', auth, async () => {
    const id = String(data?.id ?? '').trim();
    if (!id) throw new HttpsError('invalid-argument', 'Missing id');

    const ref = db.collection('simPlayers').doc(id);
    const snap = await ref.get();
    if (!snap.exists) throw new HttpsError('not-found', 'Sim player not found');

    const existing = snap.data() as SimPlayerDoc;
    await ref.delete();
    await refreshServerPresence();
    await logSimAdminAction('delete_sim_player', auth.uid, {
      simPlayerId: id,
      nickname: existing.nickname,
    });

    return { success: true, data: { id } };
  });
});

export const bulkCreateSimPlayers = legacyOnCall(async (data, auth) => {
  return runAdmin('bulkCreateSimPlayers', auth, async () => {
    const count = Math.min(100, Math.max(1, Math.floor(Number(data?.count) || 1)));
    const serverIdInput: GameServerId | null =
      data?.serverId != null ? (String(data.serverId) as GameServerId) : null;
    if (serverIdInput && !isGameServerId(serverIdInput)) {
      throw new HttpsError('invalid-argument', 'Invalid serverId');
    }
    const namePrefix = data?.namePrefix != null ? String(data.namePrefix) : undefined;
    const now = Date.now();
    const created: Array<{ id: string } & SimPlayerDoc> = [];

    const batch = db.batch();
    for (let i = 0; i < count; i++) {
      const nickname = await generateUniqueNickname(namePrefix);
      const serverId = serverIdInput ?? pickRandomServer();
      const machineTypes = pickRandomMachinePreset();
      const ref = db.collection('simPlayers').doc();
      const doc: SimPlayerDoc = {
        nickname,
        nicknameLower: nicknameLookupKey(nickname),
        serverId,
        enabled: true,
        machineTypes,
        metaBotActive: Math.random() < 0.25,
        lastActiveAt: now - Math.floor(Math.random() * ONE_DAY_MS * 3),
        createdAt: now,
        updatedAt: now,
        createdBy: auth.uid,
      };
      batch.set(ref, doc);
      created.push({ id: ref.id, ...doc });
    }

    await batch.commit();
    await refreshServerPresence(now);
    await logSimAdminAction('bulk_create_sim_players', auth.uid, { count: created.length });

    return { success: true, data: { created, count: created.length } };
  });
});

export const getServerPresence = openOnCall('getServerPresence', async () => {
  const snap = await db.collection('config').doc('serverPresence').get();
  if (snap.exists) {
    return { success: true, data: snap.data() as ServerPresenceDoc };
  }

  const now = Date.now();
  const fallback: ServerPresenceDoc = {
    asia: { simCount: 0, loadPercent: computeServerLoadPercent('asia', 0, now) },
    europe: { simCount: 0, loadPercent: computeServerLoadPercent('europe', 0, now) },
    latam: { simCount: 0, loadPercent: computeServerLoadPercent('latam', 0, now) },
    updatedAt: now,
  };
  return { success: true, data: fallback };
});

export const processSimPlayers = onSchedule(
  {
    schedule: 'every 2 hours',
    region: 'us-central1',
  },
  async () => {
    const now = Date.now();
    const snap = await db.collection('simPlayers').where('enabled', '==', true).get();
    if (snap.empty) {
      await refreshServerPresence(now);
      return;
    }

    const toJitter = Math.max(1, Math.ceil(snap.size * 0.35));
    const docs = [...snap.docs];
    for (let i = docs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [docs[i], docs[j]] = [docs[j], docs[i]];
    }

    const batch = db.batch();
    for (let i = 0; i < toJitter && i < docs.length; i++) {
      const ref = docs[i].ref;
      const jitterMs = Math.floor(Math.random() * ONE_DAY_MS * 2);
      batch.update(ref, { lastActiveAt: now - jitterMs, updatedAt: now });
    }
    await batch.commit();
    await refreshServerPresence(now);
    logger.info('processSimPlayers completed', { jittered: toJitter, total: snap.size });
  }
);
