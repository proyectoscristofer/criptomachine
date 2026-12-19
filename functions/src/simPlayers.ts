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
import {
  DAILY_HIGH_PRODUCTION_BOT_MAX,
  DAILY_HIGH_PRODUCTION_BOT_MIN,
  pickHighProductionMachinePreset,
} from './simPlayerHighProduction';
import {
  computeSimFarmMachineProductions,
  generateSimFarmLoadout,
  resolveSimFarmForDisplay,
} from './simPlayerFarm';
import { computeAllServerPopulation } from './serverPopulation';

const SIM_PLAYERS_DAILY_CONFIG_REF = db.collection('config').doc('simPlayersDaily');
const SYSTEM_SCHEDULER_UID = 'system:daily-high-production-sims';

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

function isMyMemoryError(text: string): boolean {
  return /INVALID SOURCE LANGUAGE|INVALID TARGET LANGUAGE|QUERY LENGTH LIMIT|MYMEMORY WARNING/i.test(
    text
  );
}

async function translateNicknameText(
  text: string,
  target: TranslateTarget,
  sourceLang = 'es'
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new HttpsError('invalid-argument', 'Text required');
  }
  const dest = TRANSLATE_TARGETS[target];
  if (sourceLang === dest || sourceLang.split('-')[0] === dest.split('-')[0]) {
    return sanitizeSimNickname(trimmed);
  }

  const langpair = `${sourceLang}|${dest}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=${langpair}`;

  const resp = await fetch(url);
  if (!resp.ok) {
    throw new HttpsError('unavailable', 'Translation service unavailable');
  }
  const json = (await resp.json()) as {
    responseStatus?: number | string;
    responseDetails?: string;
    responseData?: { translatedText?: string };
  };
  const status = Number(json.responseStatus);
  const translated = json.responseData?.translatedText?.trim();
  if (status !== 200 || !translated || isMyMemoryError(translated)) {
    const detail = json.responseDetails || translated || 'Translation failed';
    logger.warn('translateNicknameText failed', { langpair, detail });
    throw new HttpsError('unavailable', 'Translation service unavailable');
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

export interface SimPlayersDailyConfigDoc {
  enabled?: boolean;
  lastRunDayKey?: string;
  lastRunAt?: number;
  lastCount?: number;
}

function utcDayKey(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

function randomDailyHighProductionCount(): number {
  const span = DAILY_HIGH_PRODUCTION_BOT_MAX - DAILY_HIGH_PRODUCTION_BOT_MIN + 1;
  return DAILY_HIGH_PRODUCTION_BOT_MIN + Math.floor(Math.random() * span);
}

async function loadSimPlayersDailyConfig(): Promise<SimPlayersDailyConfigDoc> {
  const snap = await SIM_PLAYERS_DAILY_CONFIG_REF.get();
  return (snap.data() as SimPlayersDailyConfigDoc | undefined) ?? {};
}

function buildSimPlayersDailyAutoPayload(
  config: SimPlayersDailyConfigDoc
): {
  enabled: boolean;
  lastRunDayKey?: string;
  lastRunAt?: number;
  lastCount?: number;
  minCount: number;
  maxCount: number;
} {
  return {
    enabled: config.enabled !== false,
    lastRunDayKey: config.lastRunDayKey,
    lastRunAt: config.lastRunAt,
    lastCount: config.lastCount,
    minCount: DAILY_HIGH_PRODUCTION_BOT_MIN,
    maxCount: DAILY_HIGH_PRODUCTION_BOT_MAX,
  };
}

interface BulkSimCreateOptions {
  count: number;
  createdBy: string;
  serverId?: GameServerId | null;
  namePrefix?: string;
  nicknameLanguage?: TranslateTarget | 'none';
  fixedMachineTypes?: string[] | null;
  metaBotActive?: boolean;
  highProduction?: boolean;
  highProductionRandom?: boolean;
}

async function createSimPlayersBulk(options: BulkSimCreateOptions): Promise<number> {
  const now = Date.now();
  const taken = await loadTakenNicknameLowers();
  const apodoQueue = buildApodoQueue(taken);
  const toCreate: SimPlayerDoc[] = [];
  const nicknameLanguage = options.nicknameLanguage ?? 'none';
  const metaBotActive = options.metaBotActive === true;
  const highProduction = options.highProduction === true;
  const highProductionRandom = options.highProductionRandom === true;

  for (let i = 0; i < options.count; i++) {
    let nickname = reserveGeneratedNickname(taken, options.namePrefix, apodoQueue);
    if (nicknameLanguage !== 'none') {
      try {
        nickname = await translateNicknameText(nickname, nicknameLanguage);
        const lower = nicknameLookupKey(nickname);
        if (taken.has(lower)) {
          nickname = reserveGeneratedNickname(taken, options.namePrefix, apodoQueue);
        } else {
          taken.add(lower);
        }
      } catch {
        /* keep generated nickname */
      }
    }

    const serverId = options.serverId ?? pickRandomServer();
    const nicknameLower = nicknameLookupKey(nickname);
    const machineTypes =
      options.fixedMachineTypes ??
      (highProductionRandom
        ? pickHighProductionMachinePreset()
        : generateSimFarmLoadout({
            nicknameLower,
            createdAt: now,
            band: highProduction ? 'high' : undefined,
            machineTypes: highProduction ? ['GenesisPrime-V5'] : ['Spark-V1'],
          }));
    toCreate.push({
      nickname,
      nicknameLower,
      serverId,
      enabled: true,
      machineTypes,
      metaBotActive,
      lastActiveAt: now - Math.floor(Math.random() * ONE_DAY_MS * 3),
      createdAt: now,
      updatedAt: now,
      createdBy: options.createdBy,
    });
  }

  return commitSimPlayerBatches(toCreate);
}

const NICKNAME_PREFIXES = ['crypto', 'miner', 'hash', 'node', 'mcm', 'block', 'satoshi', 'alpha', 'beta'];
const NICKNAME_SUFFIXES = ['kai', 'max', 'pro', 'x', '47', '21', '88', '99', 'neo', 'ace'];

const STREET_APODOS = [
  'La_Cabra', 'El_Loco', 'El_Jefe', 'La_Bestia', 'El_Crack', 'El_Rey', 'El_Toro',
  'El_Lobo', 'El_Gato', 'El_Pibe', 'El_Tanque', 'La_Fiera', 'El_Capo', 'El_Mago',
  'El_Fantasma', 'El_Tuerto', 'El_Pro', 'La_Jefa', 'El_Duro', 'El_Matador',
  'El_Guapo', 'El_Furioso', 'El_Campeon', 'El_Maestro', 'La_Pantera', 'El_Flaco',
  'El_Gordo', 'El_Turco', 'El_Primo', 'El_Viejo', 'El_Nene', 'La_Joya', 'El_Mono',
  'El_Rata', 'CryptoLoco', 'HashLoco', 'El_Minero', 'La_Minera', 'El_Guerrero',
  'El_Satoshi', 'BlockJefe', 'NodeRey', 'El_Potro', 'El_Leon', 'El_Zorro',
  'TheGoat', 'BigBoss', 'DarkWolf', 'GhostNode', 'MadHash', 'WildCrypto',
];

function resolveBulkMachineTypes(input: unknown): string[] | null {
  if (!Array.isArray(input)) return null;
  const types = input.filter((t): t is string => typeof t === 'string' && Boolean(MACHINE_CONFIGS[t]));
  return types.length ? types : null;
}

function parseBulkNicknameLanguage(raw: unknown): TranslateTarget | 'none' {
  if (raw == null || raw === '' || raw === 'none') return 'none';
  const lang = String(raw);
  if (lang in TRANSLATE_TARGETS) return lang as TranslateTarget;
  throw new HttpsError('invalid-argument', 'Invalid nickname language');
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildApodoQueue(taken: Set<string>): string[] {
  const available = STREET_APODOS.filter((apodo) => {
    if (!NICKNAME_RE.test(apodo)) return false;
    return !taken.has(nicknameLookupKey(apodo));
  });
  return shuffleArray(available);
}

function generateCompoundNickname(namePrefix?: string): string {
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

async function generateUniqueNicknameForBulk(
  namePrefix: string | undefined,
  language: TranslateTarget | 'none',
  maxAttempts = 40
): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    const base = generateCompoundNickname(namePrefix);
    let nickname = base;
    if (language !== 'none') {
      try {
        nickname = await translateNicknameText(base, language);
        await sleep(120);
      } catch {
        nickname = base;
      }
    }
    if (!NICKNAME_RE.test(nickname)) continue;
    if (!(await isNicknameTaken(nicknameLookupKey(nickname)))) {
      return nickname;
    }
  }
  throw new HttpsError('resource-exhausted', 'Could not generate a unique nickname');
}

function pickRandomServer(): GameServerId {
  return GAME_SERVER_IDS[Math.floor(Math.random() * GAME_SERVER_IDS.length)];
}

function tryTakeApodo(taken: Set<string>, apodoQueue: string[]): string | null {
  while (apodoQueue.length) {
    const candidate = apodoQueue.pop()!;
    if (!NICKNAME_RE.test(candidate)) continue;
    const lower = nicknameLookupKey(candidate);
    if (taken.has(lower)) continue;
    taken.add(lower);
    return candidate;
  }
  return null;
}

function generateNicknameCandidate(namePrefix?: string): string {
  return generateCompoundNickname(namePrefix);
}

async function isNicknameTaken(lower: string): Promise<boolean> {
  const [usersSnap, simSnap] = await Promise.all([
    db.collection('users').where('nicknameLower', '==', lower).limit(1).get(),
    db.collection('simPlayers').where('nicknameLower', '==', lower).limit(1).get(),
  ]);
  return !usersSnap.empty || !simSnap.empty;
}

async function loadTakenNicknameLowers(): Promise<Set<string>> {
  const taken = new Set<string>();
  const [usersSnap, simSnap] = await Promise.all([
    db.collection('users').select('nicknameLower').get(),
    db.collection('simPlayers').select('nicknameLower').get(),
  ]);
  for (const doc of usersSnap.docs) {
    const lower = doc.data().nicknameLower as string | undefined;
    if (lower) taken.add(lower);
  }
  for (const doc of simSnap.docs) {
    const lower = doc.data().nicknameLower as string | undefined;
    if (lower) taken.add(lower);
  }
  return taken;
}

function reserveDraftNickname(
  nickname: string,
  taken: Set<string>,
  seenInBatch: Set<string>
): string {
  const trimmed = nickname.trim();
  if (!NICKNAME_RE.test(trimmed)) {
    throw new HttpsError('invalid-argument', 'Nickname: 3–16 caracteres (letras, números o _)');
  }
  const lower = nicknameLookupKey(trimmed);
  if (seenInBatch.has(lower)) {
    throw new HttpsError('invalid-argument', `Duplicate nickname in batch: ${trimmed}`);
  }
  if (taken.has(lower)) {
    throw new HttpsError('already-exists', `Nickname already in use: ${trimmed}`);
  }
  seenInBatch.add(lower);
  taken.add(lower);
  return trimmed;
}

function reserveGeneratedNickname(
  taken: Set<string>,
  namePrefix?: string,
  apodoQueue?: string[],
  maxAttempts = 80
): string {
  if (apodoQueue?.length && Math.random() < 0.5) {
    const apodo = tryTakeApodo(taken, apodoQueue);
    if (apodo) return apodo;
  }

  for (let i = 0; i < maxAttempts; i++) {
    const candidate = generateCompoundNickname(namePrefix);
    if (!NICKNAME_RE.test(candidate)) continue;
    const lower = nicknameLookupKey(candidate);
    if (taken.has(lower)) continue;
    taken.add(lower);
    return candidate;
  }

  if (apodoQueue?.length) {
    const apodo = tryTakeApodo(taken, apodoQueue);
    if (apodo) return apodo;
  }

  throw new HttpsError('resource-exhausted', 'Could not generate a unique nickname');
}

async function commitSimPlayerBatches(docs: SimPlayerDoc[]): Promise<number> {
  const CHUNK = 400;
  for (let i = 0; i < docs.length; i += CHUNK) {
    const batch = db.batch();
    const slice = docs.slice(i, i + CHUNK);
    for (const doc of slice) {
      const ref = db.collection('simPlayers').doc();
      batch.set(ref, doc);
    }
    await batch.commit();
  }
  return docs.length;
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
  const { machineTypes: types, totalProduction: resolvedProduction } = resolveSimFarmForDisplay(sim);
  const prodSeed = `${sim.nicknameLower}:${sim.createdAt}:prod`;
  const machineProductions = computeSimFarmMachineProductions(types, prodSeed);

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
      production: machineProductions[idx] ?? cfg.production,
      lastClaim: machineNow - claimOffset,
      lastEnergyPaid: machineNow,
      disasterPaused: false,
      profitMultiplier: 1,
    };
  });

  const active = asics.filter((a) => a.status === 'active');
  const totalProduction = resolvedProduction;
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

    const dailyConfig = await loadSimPlayersDailyConfig();
    const population = await computeAllServerPopulation();

    return {
      success: true,
      data: {
        players,
        countsByServer,
        enabledCount,
        totalCount: players.length,
        dailyAuto: buildSimPlayersDailyAutoPayload(dailyConfig),
        population,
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
    const nickname = await translateNicknameText(text, target, 'es');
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

    const now = Date.now();
    const nicknameLower = nicknameLookupKey(nickname);
    const machineTypes = Array.isArray(data?.machineTypes)
      ? (data.machineTypes as string[]).filter((t) => MACHINE_CONFIGS[t])
      : generateSimFarmLoadout({
          nicknameLower,
          createdAt: now,
          machineTypes: ['Spark-V1'],
        });

    if (!machineTypes.length) {
      throw new HttpsError('invalid-argument', 'At least one valid machine type required');
    }

    const doc: SimPlayerDoc = {
      nickname,
      nicknameLower,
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

export const bulkDeleteSimPlayers = legacyOnCall(async (data, auth) => {
  return runAdmin('bulkDeleteSimPlayers', auth, async () => {
    const rawIds = Array.isArray(data?.ids) ? (data.ids as unknown[]) : [];
    const ids = [
      ...new Set(
        rawIds.map((id) => String(id ?? '').trim()).filter((id) => id.length > 0)
      ),
    ];
    if (!ids.length) throw new HttpsError('invalid-argument', 'Missing ids');
    if (ids.length > 100) {
      throw new HttpsError('invalid-argument', 'Max 100 ids per batch');
    }

    const deleted: string[] = [];
    const notFound: string[] = [];
    let batch = db.batch();
    let batchOps = 0;

    for (const id of ids) {
      const ref = db.collection('simPlayers').doc(id);
      const snap = await ref.get();
      if (!snap.exists) {
        notFound.push(id);
        continue;
      }
      batch.delete(ref);
      deleted.push(id);
      batchOps += 1;
      if (batchOps >= 500) {
        await batch.commit();
        batch = db.batch();
        batchOps = 0;
      }
    }

    if (batchOps > 0) {
      await batch.commit();
    }

    if (deleted.length) {
      await refreshServerPresence();
      await logSimAdminAction('bulk_delete_sim_players', auth.uid, {
        count: deleted.length,
        simPlayerIds: deleted,
      });
    }

    return { success: true, data: { deleted, notFound, count: deleted.length } };
  });
});

export const bulkCreateSimPlayers = legacyOnCall(
  async (data, auth) => {
  return runAdmin('bulkCreateSimPlayers', auth, async () => {
    const now = Date.now();
    const taken = await loadTakenNicknameLowers();
    const seenInBatch = new Set<string>();
    const toCreate: SimPlayerDoc[] = [];

    const draftPlayers = Array.isArray(data?.players) ? data.players : null;
    if (draftPlayers?.length) {
      if (draftPlayers.length > 100) {
        throw new HttpsError('invalid-argument', 'Maximum 100 players per batch');
      }

      for (const raw of draftPlayers) {
        const nickname = reserveDraftNickname(String(raw?.nickname ?? ''), taken, seenInBatch);
        const lower = nicknameLookupKey(nickname);

        const serverId = String(raw?.serverId ?? '');
        if (!isGameServerId(serverId)) {
          throw new HttpsError('invalid-argument', 'Invalid serverId in batch');
        }
        const machineTypes = resolveBulkMachineTypes(raw?.machineTypes);
        if (!machineTypes?.length) {
          throw new HttpsError('invalid-argument', 'At least one valid machine type required');
        }

        toCreate.push({
          nickname,
          nicknameLower: lower,
          serverId,
          enabled: true,
          machineTypes,
          metaBotActive: raw?.metaBotActive === true,
          lastActiveAt: now - Math.floor(Math.random() * ONE_DAY_MS * 3),
          createdAt: now,
          updatedAt: now,
          createdBy: auth.uid,
        });
      }

      const count = await commitSimPlayerBatches(toCreate);
      await refreshServerPresence(now);
      await logSimAdminAction('bulk_create_sim_players', auth.uid, {
        count,
        fromPreview: true,
      });
      logger.info('bulkCreateSimPlayers preview batch', { count });
      return { success: true, data: { count } };
    }

    const count = Math.min(100, Math.max(1, Math.floor(Number(data?.count) || 1)));
    const serverIdInput: GameServerId | null =
      data?.serverId != null ? (String(data.serverId) as GameServerId) : null;
    if (serverIdInput && !isGameServerId(serverIdInput)) {
      throw new HttpsError('invalid-argument', 'Invalid serverId');
    }
    const namePrefix = data?.namePrefix != null ? String(data.namePrefix) : undefined;
    const nicknameLanguage = parseBulkNicknameLanguage(data?.nicknameLanguage);
    const fixedMachineTypes = resolveBulkMachineTypes(data?.machineTypes);
    const metaBotActive = data?.metaBotActive === true;
    const highProduction = data?.highProduction === true;
    const highProductionRandom = data?.highProductionRandom === true;

    const createdCount = await createSimPlayersBulk({
      count,
      createdBy: auth.uid,
      serverId: serverIdInput,
      namePrefix,
      nicknameLanguage,
      fixedMachineTypes,
      metaBotActive,
      highProduction,
      highProductionRandom,
    });
    await refreshServerPresence(now);
    await logSimAdminAction('bulk_create_sim_players', auth.uid, {
      count: createdCount,
      nicknameLanguage,
      machineTypes: fixedMachineTypes,
    });
    logger.info('bulkCreateSimPlayers legacy batch', { count: createdCount, highProduction });
    return { success: true, data: { count: createdCount } };
  });
  },
  { timeoutSeconds: 540, memory: '512MiB' }
);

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

export async function runDailyHighProductionSimPlayers(now = Date.now()): Promise<{
  skipped: boolean;
  reason?: string;
  count?: number;
  dayKey?: string;
}> {
  const dayKey = utcDayKey(now);
  const config = await loadSimPlayersDailyConfig();

  if (config.enabled === false) {
    return { skipped: true, reason: 'disabled', dayKey };
  }
  if (config.lastRunDayKey === dayKey) {
    return { skipped: true, reason: 'already_ran_today', count: config.lastCount, dayKey };
  }

  const count = randomDailyHighProductionCount();

  try {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(SIM_PLAYERS_DAILY_CONFIG_REF);
      const current = (snap.data() as SimPlayersDailyConfigDoc | undefined) ?? {};
      if (current.enabled === false) {
        throw new Error('DISABLED');
      }
      if (current.lastRunDayKey === dayKey) {
        throw new Error('ALREADY_RAN');
      }
      tx.set(
        SIM_PLAYERS_DAILY_CONFIG_REF,
        {
          enabled: true,
          lastRunDayKey: dayKey,
          lastRunAt: now,
          lastCount: count,
        },
        { merge: true }
      );
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'DISABLED') return { skipped: true, reason: 'disabled', dayKey };
    if (message === 'ALREADY_RAN') {
      return { skipped: true, reason: 'already_ran_today', dayKey };
    }
    throw error;
  }

  const createdCount = await createSimPlayersBulk({
    count,
    createdBy: SYSTEM_SCHEDULER_UID,
    highProduction: true,
  });
  await refreshServerPresence(now);
  await logSimAdminAction('daily_high_production_sim_players', SYSTEM_SCHEDULER_UID, {
    count: createdCount,
    dayKey,
  });
  logger.info('runDailyHighProductionSimPlayers completed', { count: createdCount, dayKey });
  return { skipped: false, count: createdCount, dayKey };
}

/** Crea entre 50 y 200 bots de alta rentabilidad cada día (cantidad aleatoria). */
export const dailyBulkHighProductionSimPlayers = onSchedule(
  {
    schedule: '0 7 * * *',
    region: 'us-central1',
    timeoutSeconds: 540,
    memory: '512MiB',
  },
  async () => {
    const result = await runDailyHighProductionSimPlayers();
    if (result.skipped) {
      logger.info('dailyBulkHighProductionSimPlayers skipped', result);
      return;
    }
    logger.info('dailyBulkHighProductionSimPlayers created', result);
  }
);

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
