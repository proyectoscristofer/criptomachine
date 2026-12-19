import type { DocumentSnapshot, QuerySnapshot } from 'firebase-admin/firestore';
import { AggregateField } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/logger';
import { HttpsError, legacyOnCall } from './callable';
import { admin, db } from './firebaseAdmin';
import { DEFAULT_ADMIN_EMAILS } from './config/adminConfig';
import { enforceAdminRateLimit, type AdminAction } from './security';
import { fetchAdminCustodyAlert } from './custodyBalance';
import {
  getPayoutAutomationDiagnostics,
  PAYKASSA_WITHDRAWAL_SECRETS,
} from './withdrawalPayouts';
import {
  fireTelegramNotify,
  notifyDepositCredited,
  notifyWithdrawalCompleted,
  TELEGRAM_NOTIFY_SECRETS,
} from './telegramNotifications';
import {
  calcWithdrawFee,
  calcWithdrawNet,
  MIN_WITHDRAW_MCM,
} from './config/withdrawConfig';
import type { WithdrawalNetworkId } from './config/withdrawalPayout';
import type { WithdrawalDoc } from './withdrawals';
import { syncUserWithdrawalsPayoutPause } from './withdrawals';
import { refundFailedWithdrawal } from './withdrawalPayouts';
import {
  hashWithdrawPin,
  normalizeWithdrawPin,
} from './withdrawPin';
import {
  isWithdrawalNetworkId,
  validateWithdrawalAddress,
} from './config/withdrawalPayout';
import {
  findDuplicateWithdrawalWalletGroups,
  findSharedWithdrawalWalletAccounts,
} from './withdrawalWalletDuplicates';
import { nicknameLookupKey } from './simPlayers';
import { isMachineMining } from './energyCycle';

interface AdminAuth {
  uid: string;
  token: { email?: string };
}

interface UserDoc {
  uid: string;
  email: string;
  balance: number;
  coupons: number;
  hasRecharged: boolean;
  totalDepositedMcm?: number;
  nickname?: string;
  nicknameLower?: string;
  metaBotExpiresAt?: number;
  metaBotEnabled?: boolean;
  farmExtraSlots?: number;
  birthdate?: string;
  nationality?: string;
  profileComplete?: boolean;
  referrerId?: string;
  referralPoints?: number;
  blocked?: boolean;
  blockedAt?: number;
  blockedReason?: string;
  blockedBy?: string;
  withdrawalsBlocked?: boolean;
  withdrawalsBlockedAt?: number;
  withdrawalsBlockedBy?: string;
  withdrawalsPayoutPaused?: boolean;
  withdrawalsPayoutPausedAt?: number;
  withdrawalsPayoutPausedBy?: string;
  withdrawBypassNewAccountLock?: boolean;
  withdrawBypassNewAccountLockAt?: number;
  withdrawBypassNewAccountLockBy?: string;
  mcmTransferBypassAgeLock?: boolean;
  mcmTransferBypassAgeLockAt?: number;
  mcmTransferBypassAgeLockBy?: string;
  withdrawalAddress?: string;
  withdrawalNetwork?: string;
  withdrawPinSetAt?: number;
  withdrawPinHash?: string;
  createdAt: number;
  updatedAt: number;
}

interface FarmAsicDoc {
  id: string;
  type: string;
  status: string;
  production: number;
  energyCost: number;
  disasterPaused?: boolean;
}

interface FarmDoc {
  uid: string;
  asics: FarmAsicDoc[];
  totalProduction: number;
  totalEnergyCost: number;
}

function parseEnvList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

const ENV_ADMIN_UIDS = parseEnvList(process.env.ADMIN_UIDS);
const ENV_ADMIN_EMAILS = parseEnvList(process.env.ADMIN_EMAILS);

let cachedAdminConfig: { uids: Set<string>; emails: Set<string>; loadedAt: number } | null =
  null;
const ADMIN_CONFIG_TTL_MS = 60_000;

async function loadAdminConfig(): Promise<{ uids: Set<string>; emails: Set<string> }> {
  const now = Date.now();
  if (cachedAdminConfig && now - cachedAdminConfig.loadedAt < ADMIN_CONFIG_TTL_MS) {
    return { uids: cachedAdminConfig.uids, emails: cachedAdminConfig.emails };
  }

  const uids = new Set(ENV_ADMIN_UIDS);
  const emails = new Set([...DEFAULT_ADMIN_EMAILS, ...ENV_ADMIN_EMAILS]);

  try {
    const snap = await db.collection('config').doc('admins').get();
    if (snap.exists) {
      const data = snap.data() as { uids?: string[]; emails?: string[] } | undefined;
      for (const id of data?.uids ?? []) {
        if (id) uids.add(id.trim());
      }
      for (const email of data?.emails ?? []) {
        if (email) emails.add(email.trim().toLowerCase());
      }
    }
  } catch (err) {
    logger.warn('loadAdminConfig failed, using env only', err);
  }

  cachedAdminConfig = { uids, emails, loadedAt: now };
  return { uids, emails };
}

export async function assertIsAdmin(auth: AdminAuth): Promise<void> {
  const { uids, emails } = await loadAdminConfig();
  const email = (auth.token.email ?? '').trim().toLowerCase();

  if (uids.has(auth.uid) || (email && emails.has(email))) {
    return;
  }

  throw new HttpsError('permission-denied', 'Admin access required');
}

export async function isAdmin(auth: AdminAuth): Promise<boolean> {
  try {
    await assertIsAdmin(auth);
    return true;
  } catch {
    return false;
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function calcNetDailyProduction(production: number, energyCost: number): number {
  return round2(production - energyCost);
}

/** Producción/energía diaria exacta: solo máquinas minando (activas y sin pausa por desastre). */
function calcFarmMiningEconomy(asics: FarmAsicDoc[]) {
  const byStatus = { active: 0, offline: 0, broken: 0, maintenance: 0 };
  const byType: Record<string, number> = {};
  let totalProduction = 0;
  let totalEnergyCost = 0;
  let mining = 0;

  for (const asic of asics) {
    const status = asic.status as keyof typeof byStatus;
    if (status in byStatus) byStatus[status] += 1;
    byType[asic.type] = (byType[asic.type] ?? 0) + 1;

    if (isMachineMining(asic)) {
      totalProduction += asic.production ?? 0;
      totalEnergyCost += asic.energyCost ?? 0;
      mining += 1;
    }
  }

  const roundedProduction = round2(totalProduction);
  const roundedEnergy = round2(totalEnergyCost);

  return {
    machineCount: asics.length,
    mining,
    active: byStatus.active,
    offline: byStatus.offline,
    broken: byStatus.broken,
    maintenance: byStatus.maintenance,
    totalProduction: roundedProduction,
    totalEnergyCost: roundedEnergy,
    netDailyProduction: calcNetDailyProduction(roundedProduction, roundedEnergy),
    asicsByType: byType,
  };
}

function summarizeFarm(farm: FarmDoc | null) {
  return calcFarmMiningEconomy(farm?.asics ?? []);
}

/** Lista admin: usa totales persistidos en la granja (evita recalcular toda la flota). */
function summarizeFarmForList(farm: FarmDoc | null | undefined) {
  if (!farm) {
    return {
      machineCount: 0,
      totalProduction: 0,
      totalEnergyCost: 0,
      netDailyProduction: 0,
    };
  }
  const production = round2(Number(farm.totalProduction ?? 0));
  const energy = round2(Number(farm.totalEnergyCost ?? 0));
  return {
    machineCount: (farm.asics ?? []).length,
    totalProduction: production,
    totalEnergyCost: energy,
    netDailyProduction: calcNetDailyProduction(production, energy),
  };
}

async function loadDepositTotalsByUid(uids: string[]): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (uids.length === 0) return map;

  const pairs = await Promise.all(
    uids.map(async (uid) => {
      const snap = await db
        .collection('crypto_deposits')
        .where('uid', '==', uid)
        .where('credited', '==', true)
        .select('amountMcm')
        .get();
      let total = 0;
      snap.forEach((doc) => {
        total += (doc.data().amountMcm as number) ?? 0;
      });
      return [uid, round2(total)] as const;
    })
  );

  for (const [uid, total] of pairs) {
    map.set(uid, total);
  }
  return map;
}

async function loadFarmsByUid(uids: string[]): Promise<Map<string, FarmDoc>> {
  const map = new Map<string, FarmDoc>();
  if (uids.length === 0) return map;

  const chunkSize = 100;
  for (let i = 0; i < uids.length; i += chunkSize) {
    const chunk = uids.slice(i, i + chunkSize);
    const refs = chunk.map((uid) => db.collection('farms').doc(uid));
    const snapshots = await db.getAll(...refs);
    for (const snap of snapshots) {
      if (snap.exists) {
        map.set(snap.id, snap.data() as FarmDoc);
      }
    }
  }
  return map;
}

type AdminUserSortKey =
  | 'email'
  | 'balance'
  | 'totalDepositedMcm'
  | 'dailyProduction'
  | 'netDailyProduction'
  | 'machineCount'
  | 'referralCount'
  | 'referralProductionMcm';

const ADMIN_USER_SORT_KEYS = new Set<AdminUserSortKey>([
  'email',
  'balance',
  'totalDepositedMcm',
  'dailyProduction',
  'netDailyProduction',
  'machineCount',
  'referralCount',
  'referralProductionMcm',
]);

function parseAdminSortKey(raw: unknown): AdminUserSortKey | null {
  const key = String(raw ?? '').trim() as AdminUserSortKey;
  return ADMIN_USER_SORT_KEYS.has(key) ? key : null;
}

function parseAdminSortDirection(raw: unknown): 'asc' | 'desc' {
  return String(raw ?? '').trim().toLowerCase() === 'asc' ? 'asc' : 'desc';
}

function sortAdminUserSummaries<T extends Record<string, unknown>>(
  list: T[],
  key: AdminUserSortKey,
  direction: 'asc' | 'desc'
): T[] {
  const factor = direction === 'desc' ? -1 : 1;
  return [...list].sort((a, b) => {
    let cmp = 0;
    switch (key) {
      case 'email':
        cmp = String(a.email ?? '').localeCompare(String(b.email ?? ''), undefined, {
          sensitivity: 'base',
        });
        break;
      case 'balance':
        cmp = Number(a.balance ?? 0) - Number(b.balance ?? 0);
        break;
      case 'totalDepositedMcm':
        cmp = Number(a.totalDepositedMcm ?? 0) - Number(b.totalDepositedMcm ?? 0);
        break;
      case 'dailyProduction':
        cmp = Number(a.dailyProduction ?? 0) - Number(b.dailyProduction ?? 0);
        break;
      case 'netDailyProduction':
        cmp = Number(a.netDailyProduction ?? 0) - Number(b.netDailyProduction ?? 0);
        break;
      case 'machineCount':
        cmp = Number(a.machineCount ?? 0) - Number(b.machineCount ?? 0);
        break;
      case 'referralCount':
        cmp = Number(a.referralCount ?? 0) - Number(b.referralCount ?? 0);
        break;
      case 'referralProductionMcm':
        cmp = Number(a.referralProductionMcm ?? 0) - Number(b.referralProductionMcm ?? 0);
        break;
    }
    if (cmp === 0) cmp = String(a.uid ?? '').localeCompare(String(b.uid ?? ''));
    return cmp * factor;
  });
}

async function fetchAllAdminUserDocs(): Promise<DocumentSnapshot[]> {
  const docs: DocumentSnapshot[] = [];
  let lastDoc: DocumentSnapshot | undefined;
  const batchSize = 500;

  while (true) {
    let query = db.collection('users').orderBy('createdAt', 'desc').limit(batchSize);
    if (lastDoc) {
      query = db.collection('users').orderBy('createdAt', 'desc').startAfter(lastDoc).limit(batchSize);
    }
    const snap = await query.get();
    if (snap.empty) break;
    docs.push(...snap.docs);
    if (snap.docs.length < batchSize) break;
    lastDoc = snap.docs[snap.docs.length - 1];
  }

  return docs;
}

async function loadReferralProductionByReferrer(): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  const snap = await db
    .collection('referral_relations')
    .select('referrerId', 'totalAccruedMcm', 'pendingMcm')
    .get();

  for (const doc of snap.docs) {
    const data = doc.data();
    const referrerId = String(data.referrerId ?? '').trim();
    if (!referrerId) continue;
    const amount = round2(
      round2(Number(data.totalAccruedMcm ?? 0)) + round2(Number(data.pendingMcm ?? 0))
    );
    map.set(referrerId, round2((map.get(referrerId) ?? 0) + amount));
  }

  return map;
}

function buildReferralStatsForUsers(
  userDocs: DocumentSnapshot[],
  productionByReferrer: Map<string, number>
): Map<string, ReferralAdminStats> {
  const map = new Map<string, ReferralAdminStats>();

  for (const doc of userDocs) {
    const referrerId = String((doc.data() as UserDoc).referrerId ?? '').trim();
    if (!referrerId) continue;
    const stats = map.get(referrerId) ?? emptyReferralStats();
    stats.referralCount += 1;
    map.set(referrerId, stats);
  }

  for (const [referrerId, productionMcm] of productionByReferrer) {
    const stats = map.get(referrerId) ?? emptyReferralStats();
    stats.referralProductionMcm = productionMcm;
    map.set(referrerId, stats);
  }

  return map;
}

async function loadAllAdminUserSummaries(
  userDocs: DocumentSnapshot[],
  sortBy?: AdminUserSortKey | null,
  sortDirection: 'asc' | 'desc' = 'desc'
) {
  const uids = userDocs.map((doc) => doc.id);
  const [farmsByUid, productionByReferrer] = await Promise.all([
    loadFarmsByUid(uids),
    loadReferralProductionByReferrer(),
  ]);
  const referralStats = buildReferralStatsForUsers(userDocs, productionByReferrer);
  let users = summarizeUsersWithFarms(userDocs, farmsByUid, referralStats);
  if (sortBy) {
    users = sortAdminUserSummaries(users, sortBy, sortDirection);
  }
  return users;
}

interface ReferralAdminStats {
  referralCount: number;
  referralProductionMcm: number;
}

function emptyReferralStats(): ReferralAdminStats {
  return { referralCount: 0, referralProductionMcm: 0 };
}

async function loadReferralStatsByUid(uids: string[]): Promise<Map<string, ReferralAdminStats>> {
  const map = new Map<string, ReferralAdminStats>();
  for (const uid of uids) {
    map.set(uid, emptyReferralStats());
  }
  if (uids.length === 0) return map;

  const chunkSize = 30;
  for (let i = 0; i < uids.length; i += chunkSize) {
    const chunk = uids.slice(i, i + chunkSize);
    const [referredSnap, relationsSnap] = await Promise.all([
      db.collection('users').where('referrerId', 'in', chunk).select('referrerId').get(),
      db
        .collection('referral_relations')
        .where('referrerId', 'in', chunk)
        .select('referrerId', 'totalAccruedMcm', 'pendingMcm')
        .get(),
    ]);

    for (const doc of referredSnap.docs) {
      const referrerId = String(doc.data().referrerId ?? '').trim();
      const stats = map.get(referrerId);
      if (stats) stats.referralCount += 1;
    }

    for (const doc of relationsSnap.docs) {
      const data = doc.data();
      const referrerId = String(data.referrerId ?? '').trim();
      const stats = map.get(referrerId);
      if (!stats) continue;
      stats.referralProductionMcm = round2(
        stats.referralProductionMcm +
          round2(Number(data.totalAccruedMcm ?? 0)) +
          round2(Number(data.pendingMcm ?? 0))
      );
    }
  }

  return map;
}

interface AdminReferralDetailMetrics {
  referralCount: number;
  qualifiedReferralCount: number;
  referredDepositTotalMcm: number;
  referralProductionMcm: number;
}

function emptyReferralDetailMetrics(): AdminReferralDetailMetrics {
  return {
    referralCount: 0,
    qualifiedReferralCount: 0,
    referredDepositTotalMcm: 0,
    referralProductionMcm: 0,
  };
}

async function loadReferralDetailMetrics(
  uid: string,
  user: UserDoc
): Promise<AdminReferralDetailMetrics> {
  const [referralStatsMap, referredSnap] = await Promise.all([
    loadReferralStatsByUid([uid]),
    db.collection('users').where('referrerId', '==', uid).select().get(),
  ]);

  const stats = referralStatsMap.get(uid) ?? emptyReferralStats();
  const referredUids = referredSnap.docs.map((doc) => doc.id);
  const depositTotals = await loadDepositTotalsByUid(referredUids);
  let referredDepositTotalMcm = 0;
  for (const total of depositTotals.values()) {
    referredDepositTotalMcm = round2(referredDepositTotalMcm + total);
  }

  return {
    referralCount: stats.referralCount,
    qualifiedReferralCount: user.referralPoints ?? 0,
    referredDepositTotalMcm,
    referralProductionMcm: stats.referralProductionMcm,
  };
}

function summarizeUsersWithFarms(
  userDocs: DocumentSnapshot[],
  farmsByUid: Map<string, FarmDoc>,
  referralStatsByUid: Map<string, ReferralAdminStats>
) {
  return userDocs.map((doc) => {
    const user = doc.data() as UserDoc;
    const farm = farmsByUid.get(doc.id) ?? null;
    const referralStats = referralStatsByUid.get(doc.id) ?? emptyReferralStats();
    return toAdminUserSummary(user, farm, doc.id, user.totalDepositedMcm ?? 0, referralStats);
  });
}

function metaBotStatus(user: UserDoc, now = Date.now()) {
  const active = user.metaBotExpiresAt != null && user.metaBotExpiresAt > now;
  const enabled = user.metaBotEnabled !== false;
  return {
    active,
    enabled,
    running: active && enabled,
    expiresAt: user.metaBotExpiresAt ?? null,
  };
}

function resolveUserUid(docId: string, user: UserDoc): string {
  const stored = String(user.uid ?? '').trim();
  return stored || docId;
}

async function findAdminUserDocsByNickname(rawSearch: string): Promise<DocumentSnapshot[]> {
  const trimmed = rawSearch.trim();
  if (!trimmed) return [];

  const lower = trimmed.toLowerCase();
  const lookupKey = nicknameLookupKey(trimmed);
  const seen = new Set<string>();
  const results: DocumentSnapshot[] = [];

  const collect = (snap: QuerySnapshot) => {
    for (const doc of snap.docs) {
      if (seen.has(doc.id)) continue;
      seen.add(doc.id);
      results.push(doc);
    }
  };

  collect(
    await db.collection('users').where('nicknameLower', '==', lower).limit(20).get()
  );
  if (lookupKey !== lower) {
    collect(
      await db.collection('users').where('nicknameLower', '==', lookupKey).limit(20).get()
    );
  }
  collect(await db.collection('users').where('nickname', '==', trimmed).limit(20).get());
  if (lower !== trimmed) {
    collect(await db.collection('users').where('nickname', '==', lower).limit(20).get());
  }

  return results.slice(0, 20);
}

async function searchAdminUserDocs(rawSearch: string): Promise<DocumentSnapshot[]> {
  const trimmed = rawSearch.trim();
  if (!trimmed) return [];

  const lower = trimmed.toLowerCase();
  const lookupKey = nicknameLookupKey(trimmed);
  const seen = new Set<string>();
  const results: DocumentSnapshot[] = [];

  const collectDoc = (doc: DocumentSnapshot) => {
    if (!doc.exists || seen.has(doc.id)) return;
    seen.add(doc.id);
    results.push(doc);
  };

  const collectSnap = (snap: QuerySnapshot) => {
    for (const doc of snap.docs) collectDoc(doc);
  };

  const queries: Promise<void>[] = [
    db.collection('users').doc(trimmed).get().then(collectDoc),
    findAdminUserDocsByNickname(rawSearch).then((docs) => {
      for (const doc of docs) collectDoc(doc);
    }),
  ];

  if (lower.includes('@')) {
    queries.push(
      db.collection('users').where('email', '==', lower).limit(10).get().then(collectSnap)
    );
  } else if (lower.length >= 2) {
    queries.push(
      db
        .collection('users')
        .where('email', '>=', lower)
        .where('email', '<=', lower + '\uf8ff')
        .limit(15)
        .get()
        .then(collectSnap)
    );
    queries.push(
      db
        .collection('users')
        .where('nicknameLower', '>=', lookupKey)
        .where('nicknameLower', '<=', lookupKey + '\uf8ff')
        .limit(15)
        .get()
        .then(collectSnap)
    );
  }

  await Promise.all(queries);
  return results.slice(0, 20);
}

async function buildAdminSearchResponse(
  userDocs: DocumentSnapshot[],
  includeAggregates: boolean,
  includeCustody: boolean,
  includeActiveMachines: boolean
) {
  if (userDocs.length === 0) {
    return {
      users: [] as ReturnType<typeof summarizeUsersWithFarms>,
      page: 1,
      pageSize: 0,
      hasMore: false,
      nextCursorDocId: null as string | null,
      aggregates: includeAggregates
        ? await fetchAggregates({ includeCustody, includeActiveMachines })
        : undefined,
    };
  }

  const uids = userDocs.map((doc) => doc.id);
  const [farmsByUid, referralStats] = await Promise.all([
    loadFarmsByUid(uids),
    loadReferralStatsByUid(uids),
  ]);
  const users = summarizeUsersWithFarms(userDocs, farmsByUid, referralStats);
  const aggregates = includeAggregates
    ? await fetchAggregates({ includeCustody, includeActiveMachines })
    : undefined;

  return {
    users,
    page: 1,
    pageSize: users.length,
    hasMore: false,
    nextCursorDocId: null as string | null,
    aggregates,
  };
}

function toAdminUserDetailUser(
  user: UserDoc,
  docId: string,
  totalDepositedMcm: number,
  referralMetrics: ReferralAdminStats = emptyReferralStats()
) {
  const uid = resolveUserUid(docId, user);
  return {
    uid,
    email: user.email,
    nickname: user.nickname ?? null,
    balance: user.balance,
    coupons: user.coupons,
    hasRecharged: user.hasRecharged,
    totalDepositedMcm,
    metaBot: metaBotStatus(user),
    farmExtraSlots: user.farmExtraSlots ?? 0,
    machineCount: 0,
    dailyProduction: 0,
    dailyEnergyCost: 0,
    netDailyProduction: 0,
    referralCount: referralMetrics.referralCount,
    referralProductionMcm: referralMetrics.referralProductionMcm,
    blocked: user.blocked === true,
    blockedAt: user.blockedAt ?? null,
    blockedReason: user.blockedReason ?? null,
    withdrawalsBlocked: user.withdrawalsBlocked === true,
    withdrawalsBlockedAt: user.withdrawalsBlockedAt ?? null,
    withdrawalsPayoutPaused: user.withdrawalsPayoutPaused === true,
    withdrawalsPayoutPausedAt: user.withdrawalsPayoutPausedAt ?? null,
    withdrawBypassNewAccountLock: user.withdrawBypassNewAccountLock === true,
    withdrawBypassNewAccountLockAt: user.withdrawBypassNewAccountLockAt ?? null,
    mcmTransferBypassAgeLock: user.mcmTransferBypassAgeLock === true,
    mcmTransferBypassAgeLockAt: user.mcmTransferBypassAgeLockAt ?? null,
    withdrawalAddress: user.withdrawalAddress ?? null,
    withdrawalNetwork: user.withdrawalNetwork ?? null,
    hasWithdrawPin: Boolean(user.withdrawPinHash),
    withdrawPinSetAt: user.withdrawPinSetAt ?? null,
    birthdate: user.birthdate,
    nationality: user.nationality,
    profileComplete: user.profileComplete,
    referrerId: user.referrerId,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function toAdminUserSummary(
  user: UserDoc,
  farm: FarmDoc | null,
  docId: string,
  totalDepositedMcm: number,
  referralStats: ReferralAdminStats = emptyReferralStats()
) {
  const uid = resolveUserUid(docId, user);
  const farmStats = summarizeFarmForList(farm);
  return {
    uid,
    email: user.email,
    nickname: user.nickname ?? null,
    balance: user.balance,
    coupons: user.coupons,
    hasRecharged: user.hasRecharged,
    totalDepositedMcm,
    metaBot: metaBotStatus(user),
    farmExtraSlots: user.farmExtraSlots ?? 0,
    machineCount: farmStats.machineCount,
    dailyProduction: farmStats.totalProduction,
    dailyEnergyCost: farmStats.totalEnergyCost,
    netDailyProduction: farmStats.netDailyProduction,
    referralCount: referralStats.referralCount,
    referralProductionMcm: referralStats.referralProductionMcm,
    blocked: user.blocked === true,
    blockedAt: user.blockedAt ?? null,
    blockedReason: user.blockedReason ?? null,
    withdrawalsBlocked: user.withdrawalsBlocked === true,
    withdrawalsBlockedAt: user.withdrawalsBlockedAt ?? null,
    withdrawalsPayoutPaused: user.withdrawalsPayoutPaused === true,
    withdrawalsPayoutPausedAt: user.withdrawalsPayoutPausedAt ?? null,
    withdrawBypassNewAccountLock: user.withdrawBypassNewAccountLock === true,
    withdrawBypassNewAccountLockAt: user.withdrawBypassNewAccountLockAt ?? null,
    mcmTransferBypassAgeLock: user.mcmTransferBypassAgeLock === true,
    mcmTransferBypassAgeLockAt: user.mcmTransferBypassAgeLockAt ?? null,
    createdAt: user.createdAt,
  };
}

async function fetchAggregates(options?: {
  includeCustody?: boolean;
  includeActiveMachines?: boolean;
  includeDepositTotals?: boolean;
}) {
  const includeCustody = options?.includeCustody === true;
  const includeActiveMachines = options?.includeActiveMachines !== false;
  const includeDepositTotals = options?.includeDepositTotals !== false;

  const [userCountSnap, usersSnap, farmsSnap, depositSumSnap] = await Promise.all([
    db.collection('users').count().get(),
    db.collection('users').select('balance').get(),
    includeActiveMachines
      ? db.collection('farms').select('asics', 'totalProduction', 'totalEnergyCost').get()
      : Promise.resolve(null),
    includeDepositTotals
      ? db
          .collection('crypto_deposits')
          .where('credited', '==', true)
          .aggregate({ total: AggregateField.sum('amountMcm') })
          .get()
      : Promise.resolve(null),
  ]);

  let totalMcm = 0;
  usersSnap.forEach((doc) => {
    totalMcm += (doc.data().balance as number) ?? 0;
  });

  let activeMachines = 0;
  let totalDailyProduction = 0;
  let totalDailyEnergyCost = 0;
  if (farmsSnap) {
    farmsSnap.forEach((doc) => {
      const data = doc.data();
      const asics = (data.asics as FarmAsicDoc[]) ?? [];
      for (const asic of asics) {
        if (isMachineMining(asic)) activeMachines += 1;
      }
      totalDailyProduction += round2(Number(data.totalProduction ?? 0));
      totalDailyEnergyCost += round2(Number(data.totalEnergyCost ?? 0));
    });
  }

  const totalMcmInCirculation = Math.round(totalMcm * 100) / 100;
  const totalDepositedMcm = depositSumSnap
    ? round2(Number(depositSumSnap.data().total) || 0)
    : 0;
  const custody = includeCustody
    ? await fetchAdminCustodyAlert(totalMcmInCirculation)
    : undefined;

  return {
    totalUsers: userCountSnap.data().count,
    totalMcmInCirculation,
    activeMachines,
    totalDailyProduction: round2(totalDailyProduction),
    totalDailyEnergyCost: round2(totalDailyEnergyCost),
    totalNetDailyProduction: calcNetDailyProduction(totalDailyProduction, totalDailyEnergyCost),
    ...(includeDepositTotals ? { totalDepositedMcm } : {}),
    ...(custody ? { custody } : {}),
    payoutAutomation: getPayoutAutomationDiagnostics(),
  };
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

export const checkAdminAccess = legacyOnCall(async (_data, auth) => {
  const allowed = await isAdmin(auth);
  return { success: true, data: { isAdmin: allowed } };
});

export const getAdminDashboard = legacyOnCall(
  async (data, auth) => {
  return runAdmin('getAdminDashboard', auth, async () => {
    const pageSize = Math.min(100, Math.max(5, Number(data?.pageSize) || 50));
    const rawSearch = String(data?.search ?? '').trim();
    const search = rawSearch.toLowerCase();
    const includeAggregates = data?.includeAggregates === true;
    const includeCustody = data?.includeCustody === true;
    const includeActiveMachines = data?.includeActiveMachines !== false;
    const cursorDocId = String(data?.cursorDocId ?? '').trim();
    const aggregatesOnly = data?.aggregatesOnly === true;
    const loadAll = data?.loadAll === true;
    const sortBy = parseAdminSortKey(data?.sortBy);
    const sortDirection = parseAdminSortDirection(data?.sortDirection);

    if (aggregatesOnly) {
      const aggregates = includeAggregates
        ? await fetchAggregates({ includeCustody, includeActiveMachines })
        : undefined;
      return {
        success: true,
        data: {
          users: [],
          pageSize: 0,
          hasMore: false,
          nextCursorDocId: null,
          aggregates,
        },
      };
    }

    if (loadAll && sortBy) {
      let userDocs: DocumentSnapshot[] = [];

      if (rawSearch) {
        userDocs = await searchAdminUserDocs(rawSearch);
      } else {
        userDocs = await fetchAllAdminUserDocs();
      }

      const users = await loadAllAdminUserSummaries(userDocs, sortBy, sortDirection);
      return {
        success: true,
        data: {
          users,
          page: 1,
          pageSize: users.length,
          hasMore: false,
          nextCursorDocId: null,
          allUsersLoaded: true,
        },
      };
    }

    if (rawSearch) {
      const userDocs = await searchAdminUserDocs(rawSearch);
      const data = await buildAdminSearchResponse(
        userDocs,
        includeAggregates,
        includeCustody,
        includeActiveMachines
      );
      return { success: true, data };
    }

    let query = db.collection('users').orderBy('createdAt', 'desc').limit(pageSize + 1);

    if (cursorDocId) {
      const cursorSnap = await db.collection('users').doc(cursorDocId).get();
      if (cursorSnap.exists) {
        query = db
          .collection('users')
          .orderBy('createdAt', 'desc')
          .startAfter(cursorSnap)
          .limit(pageSize + 1);
      }
    }

    const usersSnap = await query.get();
    const hasMore = usersSnap.docs.length > pageSize;
    const pageDocs = hasMore ? usersSnap.docs.slice(0, pageSize) : usersSnap.docs;
    const pageUids = pageDocs.map((doc) => doc.id);
    const [farmsByUid, referralStats] = await Promise.all([
      loadFarmsByUid(pageUids),
      loadReferralStatsByUid(pageUids),
    ]);
    const users = summarizeUsersWithFarms(pageDocs, farmsByUid, referralStats);
    const nextCursorDocId = hasMore ? pageDocs[pageDocs.length - 1]?.id ?? null : null;

    const aggregates = includeAggregates
      ? await fetchAggregates({ includeCustody, includeActiveMachines })
      : undefined;

    return {
      success: true,
      data: {
        users,
        page: cursorDocId ? undefined : 1,
        pageSize,
        hasMore,
        nextCursorDocId,
        aggregates,
      },
    };
  });
  },
  { secrets: [...PAYKASSA_WITHDRAWAL_SECRETS], vpcEgress: true }
);

export const getAdminCustodySnapshot = legacyOnCall(
  async (data, auth) => {
    return runAdmin('getAdminCustodySnapshot', auth, async () => {
      let mcmInCirculation = Number(data?.mcmInCirculation);
      if (!Number.isFinite(mcmInCirculation) || mcmInCirculation < 0) {
        const usersSnap = await db.collection('users').select('balance').get();
        let total = 0;
        usersSnap.forEach((doc) => {
          total += (doc.data().balance as number) ?? 0;
        });
        mcmInCirculation = Math.round(total * 100) / 100;
      }

      const custody = await fetchAdminCustodyAlert(mcmInCirculation);
      return {
        success: true,
        data: { custody },
      };
    });
  },
  { secrets: [...PAYKASSA_WITHDRAWAL_SECRETS], vpcEgress: true }
);

export const getAdminUserDetail = legacyOnCall(async (data, auth) => {
  return runAdmin('getAdminUserDetail', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    if (!uid) {
      throw new HttpsError('invalid-argument', 'uid required');
    }

    const [userSnap, farmSnap, depositsSnap, withdrawalsSnap, listingsSnap] =
      await Promise.all([
        db.collection('users').doc(uid).get(),
        db.collection('farms').doc(uid).get(),
        db.collection('crypto_deposits').where('uid', '==', uid).limit(10).get(),
        db.collection('withdrawals').where('uid', '==', uid).limit(10).get(),
        db.collection('marketplace_listings').where('sellerId', '==', uid).limit(10).get(),
      ]);

    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }

    const user = userSnap.data() as UserDoc;
    const farm = farmSnap.exists ? (farmSnap.data() as FarmDoc) : null;
    const farmStats = summarizeFarm(farm);
    const [depositTotals, referralMetrics, sharedWithdrawalWalletAccounts] = await Promise.all([
      loadDepositTotalsByUid([uid]),
      loadReferralDetailMetrics(uid, user),
      findSharedWithdrawalWalletAccounts(uid, user.withdrawalNetwork, user.withdrawalAddress),
    ]);
    const totalDepositedMcm = depositTotals.get(uid) ?? user.totalDepositedMcm ?? 0;

    return {
      success: true,
      data: {
        user: toAdminUserDetailUser(user, uid, totalDepositedMcm, {
          referralCount: referralMetrics.referralCount,
          referralProductionMcm: referralMetrics.referralProductionMcm,
        }),
        referralMetrics,
        sharedWithdrawalWalletAccounts,
        farm: farm
          ? {
              uid: farm.uid,
              totalProduction: farmStats.totalProduction,
              totalEnergyCost: farmStats.totalEnergyCost,
              netDailyProduction: farmStats.netDailyProduction,
              stats: farmStats,
              asics: farm.asics.map((a) => ({
                id: a.id,
                type: a.type,
                status: a.status,
                production: a.production,
                energyCost: a.energyCost,
                mining: isMachineMining(a),
                netDailyProduction: isMachineMining(a)
                  ? calcNetDailyProduction(a.production, a.energyCost)
                  : 0,
              })),
            }
          : null,
        recentDeposits: depositsSnap.docs.map((d) => {
          const dep = d.data();
          return {
            id: d.id,
            amountMcm: dep.amountMcm,
            amountUsd: dep.amountUsd,
            asset: dep.asset,
            paymentStatus: dep.paymentStatus,
            credited: dep.credited,
            createdAt: dep.createdAt,
          };
        }),
        recentWithdrawals: withdrawalsSnap.docs.map((d) => {
          const w = d.data();
          return {
            id: d.id,
            amountMcm: w.amountMcm,
            netMcm: w.netMcm,
            status: w.status,
            requestedAt: w.requestedAt,
            payoutNetwork: w.payoutNetwork ?? null,
            payoutAddress: w.payoutAddress ?? null,
          };
        }),
        marketplaceListings: listingsSnap.size,
      },
    };
  });
});

export const setUserAccessBlocked = legacyOnCall(async (data, auth) => {
  return runAdmin('setUserAccessBlocked', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    const blocked = data?.blocked === true;
    const reasonRaw = String(data?.reason ?? '').trim().slice(0, 500);
    const allowedReasons = new Set(['multicuentas']);
    const reason = reasonRaw && allowedReasons.has(reasonRaw) ? reasonRaw : reasonRaw ? '' : '';

    if (!uid) {
      throw new HttpsError('invalid-argument', 'uid required');
    }

    if (uid === auth.uid) {
      throw new HttpsError('failed-precondition', 'Cannot block your own account');
    }

    const userSnap = await db.collection('users').doc(uid).get();
    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }

    const user = userSnap.data() as UserDoc;
    const targetIsAdmin = await isAdmin({
      uid,
      token: { email: user.email },
    });
    if (blocked && targetIsAdmin) {
      throw new HttpsError('failed-precondition', 'Cannot block an admin account');
    }

    const now = Date.now();
    const update: Record<string, unknown> = {
      blocked,
      updatedAt: now,
    };

    if (blocked) {
      update.blockedAt = now;
      update.blockedBy = auth.uid;
      if (reason) update.blockedReason = reason;
    } else {
      update.blockedAt = admin.firestore.FieldValue.delete();
      update.blockedBy = admin.firestore.FieldValue.delete();
      update.blockedReason = admin.firestore.FieldValue.delete();
    }

    await db.collection('users').doc(uid).update(update);

    return {
      success: true,
      data: { uid, blocked, blockedReason: blocked ? reason || null : null },
      message: blocked ? 'User access blocked' : 'User access restored',
    };
  });
});

export const setUserWithdrawalAccess = legacyOnCall(async (data, auth) => {
  return runAdmin('setUserWithdrawalAccess', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    const hasBlocked = typeof data?.withdrawalsBlocked === 'boolean';
    const hasBypass = typeof data?.bypassNewAccountLock === 'boolean';
    const hasPayoutPaused = typeof data?.withdrawalsPayoutPaused === 'boolean';

    if (!uid) {
      throw new HttpsError('invalid-argument', 'uid required');
    }
    if (!hasBlocked && !hasBypass && !hasPayoutPaused) {
      throw new HttpsError(
        'invalid-argument',
        'withdrawalsBlocked, bypassNewAccountLock or withdrawalsPayoutPaused required'
      );
    }

    const userSnap = await db.collection('users').doc(uid).get();
    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }

    const now = Date.now();
    const update: Record<string, unknown> = { updatedAt: now };

    if (hasBlocked) {
      const withdrawalsBlocked = data.withdrawalsBlocked === true;
      update.withdrawalsBlocked = withdrawalsBlocked;
      if (withdrawalsBlocked) {
        update.withdrawalsBlockedAt = now;
        update.withdrawalsBlockedBy = auth.uid;
      } else {
        update.withdrawalsBlockedAt = admin.firestore.FieldValue.delete();
        update.withdrawalsBlockedBy = admin.firestore.FieldValue.delete();
      }
    }

    if (hasPayoutPaused) {
      const withdrawalsPayoutPaused = data.withdrawalsPayoutPaused === true;
      update.withdrawalsPayoutPaused = withdrawalsPayoutPaused;
      if (withdrawalsPayoutPaused) {
        update.withdrawalsPayoutPausedAt = now;
        update.withdrawalsPayoutPausedBy = auth.uid;
      } else {
        update.withdrawalsPayoutPausedAt = admin.firestore.FieldValue.delete();
        update.withdrawalsPayoutPausedBy = admin.firestore.FieldValue.delete();
      }
    }

    if (hasBypass) {
      const bypassNewAccountLock = data.bypassNewAccountLock === true;
      update.withdrawBypassNewAccountLock = bypassNewAccountLock;
      if (bypassNewAccountLock) {
        update.withdrawBypassNewAccountLockAt = now;
        update.withdrawBypassNewAccountLockBy = auth.uid;
      } else {
        update.withdrawBypassNewAccountLockAt = admin.firestore.FieldValue.delete();
        update.withdrawBypassNewAccountLockBy = admin.firestore.FieldValue.delete();
      }
    }

    await db.collection('users').doc(uid).update(update);

    let syncedWithdrawals = 0;
    if (hasPayoutPaused) {
      syncedWithdrawals = await syncUserWithdrawalsPayoutPause(uid, data.withdrawalsPayoutPaused === true);
    }

    return {
      success: true,
      data: {
        uid,
        ...(hasBlocked ? { withdrawalsBlocked: data.withdrawalsBlocked === true } : {}),
        ...(hasPayoutPaused
          ? { withdrawalsPayoutPaused: data.withdrawalsPayoutPaused === true, syncedWithdrawals }
          : {}),
        ...(hasBypass ? { bypassNewAccountLock: data.bypassNewAccountLock === true } : {}),
      },
      message: 'Withdrawal access updated',
    };
  });
});

export const setUserMcmTransferAccess = legacyOnCall(async (data, auth) => {
  return runAdmin('setUserMcmTransferAccess', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    const hasBypass = typeof data?.bypassAgeLock === 'boolean';

    if (!uid) {
      throw new HttpsError('invalid-argument', 'uid required');
    }
    if (!hasBypass) {
      throw new HttpsError('invalid-argument', 'bypassAgeLock required');
    }

    const userSnap = await db.collection('users').doc(uid).get();
    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }

    const now = Date.now();
    const bypassAgeLock = data.bypassAgeLock === true;
    const update: Record<string, unknown> = {
      updatedAt: now,
      mcmTransferBypassAgeLock: bypassAgeLock,
    };

    if (bypassAgeLock) {
      update.mcmTransferBypassAgeLockAt = now;
      update.mcmTransferBypassAgeLockBy = auth.uid;
    } else {
      update.mcmTransferBypassAgeLockAt = admin.firestore.FieldValue.delete();
      update.mcmTransferBypassAgeLockBy = admin.firestore.FieldValue.delete();
    }

    await db.collection('users').doc(uid).update(update);

    await db.collection('admin_logs').add({
      action: 'setUserMcmTransferAccess',
      adminUid: auth.uid,
      targetUid: uid,
      bypassAgeLock,
      createdAt: now,
    });

    return {
      success: true,
      data: { uid, bypassAgeLock },
      message: bypassAgeLock
        ? 'MCM transfer age lock bypass enabled'
        : 'MCM transfer age lock bypass removed',
    };
  });
});

const MAX_ADMIN_RECHARGE_MCM = 1_000_000;

export const adminRechargeMcm = legacyOnCall(async (data, auth) => {
  return runAdmin('adminRechargeMcm', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    const amount = Number(data?.amount);
    const note = String(data?.note ?? '').trim().slice(0, 200);

    if (!uid) {
      throw new HttpsError('invalid-argument', 'uid required');
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_ADMIN_RECHARGE_MCM) {
      throw new HttpsError('invalid-argument', 'Invalid recharge amount');
    }

    const rounded = Math.round(amount * 100) / 100;
    const userRef = db.collection('users').doc(uid);
    const now = Date.now();

    const balances = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }
      const user = snap.data() as UserDoc;
      const previousBalance = user.balance ?? 0;
      const newBalance = Math.round((previousBalance + rounded) * 100) / 100;
      tx.update(userRef, {
        balance: newBalance,
        hasRecharged: true,
        updatedAt: now,
      });
      return { previousBalance, newBalance };
    });

    await db.collection('admin_logs').add({
      action: 'recharge_mcm',
      adminUid: auth.uid,
      targetUid: uid,
      amount: rounded,
      note: note || null,
      previousBalance: balances.previousBalance,
      newBalance: balances.newBalance,
      createdAt: now,
    });

    logger.info('adminRechargeMcm', {
      adminUid: auth.uid,
      targetUid: uid,
      amount: rounded,
      newBalance: balances.newBalance,
    });

    fireTelegramNotify(
      () =>
        notifyDepositCredited({
          depositId: `admin-recharge-${now}`,
          uid,
          amountMcm: rounded,
          amountUsd: rounded,
          asset: 'USDT_BSC',
          simulated: true,
        }),
      'admin-recharge'
    );

    return {
      success: true,
      data: { uid, amount: rounded, newBalance: balances.newBalance },
      message: 'MCM recharged',
    };
  });
}, { secrets: [...TELEGRAM_NOTIFY_SECRETS], vpcEgress: true });

const MAX_ADMIN_BALANCE_MCM = 10_000_000;

export const adminSetUserBalance = legacyOnCall(async (data, auth) => {
  return runAdmin('adminSetUserBalance', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    const balance = Number(data?.balance);
    const note = String(data?.note ?? '').trim().slice(0, 200);

    if (!uid) {
      throw new HttpsError('invalid-argument', 'uid required');
    }
    if (!Number.isFinite(balance) || balance < 0 || balance > MAX_ADMIN_BALANCE_MCM) {
      throw new HttpsError('invalid-argument', 'Invalid balance');
    }

    const newBalance = Math.round(balance * 100) / 100;
    const userRef = db.collection('users').doc(uid);
    const now = Date.now();

    const balances = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }
      const user = snap.data() as UserDoc;
      const previousBalance = user.balance ?? 0;
      const updates: Record<string, unknown> = {
        balance: newBalance,
        updatedAt: now,
      };
      if (newBalance > 0) {
        updates.hasRecharged = true;
      }
      tx.update(userRef, updates);
      return { previousBalance, newBalance };
    });

    const delta = Math.round((balances.newBalance - balances.previousBalance) * 100) / 100;

    await db.collection('admin_logs').add({
      action: 'set_balance_mcm',
      adminUid: auth.uid,
      targetUid: uid,
      previousBalance: balances.previousBalance,
      newBalance: balances.newBalance,
      delta,
      note: note || null,
      createdAt: now,
    });

    logger.info('adminSetUserBalance', {
      adminUid: auth.uid,
      targetUid: uid,
      previousBalance: balances.previousBalance,
      newBalance: balances.newBalance,
      delta,
    });

    return {
      success: true,
      data: {
        uid,
        previousBalance: balances.previousBalance,
        newBalance: balances.newBalance,
        delta,
      },
      message: 'Balance updated',
    };
  });
});

const MAX_ADMIN_COUPONS_ADD = 1_000;
const MAX_ADMIN_COUPONS_SET = 10_000;

export const adminAdjustUserCoupons = legacyOnCall(async (data, auth) => {
  return runAdmin('adminAdjustUserCoupons', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    const mode = String(data?.mode ?? '').trim();
    const amount = Number(data?.amount);
    const note = String(data?.note ?? '').trim().slice(0, 200);

    if (!uid) {
      throw new HttpsError('invalid-argument', 'uid required');
    }
    if (mode !== 'add' && mode !== 'set') {
      throw new HttpsError('invalid-argument', 'Invalid mode');
    }
    if (!Number.isInteger(amount)) {
      throw new HttpsError('invalid-argument', 'Invalid coupon amount');
    }
    if (mode === 'add') {
      if (amount <= 0 || amount > MAX_ADMIN_COUPONS_ADD) {
        throw new HttpsError('invalid-argument', 'Invalid coupon amount');
      }
    } else if (amount < 0 || amount > MAX_ADMIN_COUPONS_SET) {
      throw new HttpsError('invalid-argument', 'Invalid coupon amount');
    }

    const userRef = db.collection('users').doc(uid);
    const now = Date.now();

    const couponState = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }
      const user = snap.data() as UserDoc;
      const previousCoupons = user.coupons ?? 0;
      const newCoupons = mode === 'add' ? previousCoupons + amount : amount;
      tx.update(userRef, {
        coupons: newCoupons,
        updatedAt: now,
      });
      return { previousCoupons, newCoupons };
    });

    const delta = couponState.newCoupons - couponState.previousCoupons;

    await db.collection('admin_logs').add({
      action: 'adjust_coupons',
      adminUid: auth.uid,
      targetUid: uid,
      mode,
      amount,
      previousCoupons: couponState.previousCoupons,
      newCoupons: couponState.newCoupons,
      delta,
      note: note || null,
      createdAt: now,
    });

    logger.info('adminAdjustUserCoupons', {
      adminUid: auth.uid,
      targetUid: uid,
      mode,
      amount,
      previousCoupons: couponState.previousCoupons,
      newCoupons: couponState.newCoupons,
      delta,
    });

    return {
      success: true,
      data: {
        uid,
        previousCoupons: couponState.previousCoupons,
        newCoupons: couponState.newCoupons,
        delta,
      },
      message: 'Coupons updated',
    };
  });
});

const MAX_SIMULATE_TELEGRAM_MCM = 100_000;

export const adminSimulateTelegramDeposit = legacyOnCall(
  async (data, auth) => {
    return runAdmin('adminSimulateTelegramDeposit', auth, async () => {
      const uid = String(data?.uid ?? '').trim();
      const amountUsd = Number(data?.amountUsd ?? data?.amountMcm ?? 50);
      const amountMcm = Number(data?.amountMcm ?? amountUsd);
      const asset = String(data?.asset ?? 'USDT_BSC').trim();

      if (!uid) {
        throw new HttpsError('invalid-argument', 'uid required');
      }
      if (
        !Number.isFinite(amountMcm) ||
        amountMcm <= 0 ||
        amountMcm > MAX_SIMULATE_TELEGRAM_MCM
      ) {
        throw new HttpsError('invalid-argument', 'Invalid amount');
      }

      const userSnap = await db.collection('users').doc(uid).get();
      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }

      await notifyDepositCredited({
        depositId: `sim-dep-${Date.now()}`,
        uid,
        amountMcm: Math.round(amountMcm * 100) / 100,
        amountUsd: Math.round(amountUsd * 100) / 100,
        asset,
        simulated: true,
      });

      return {
        success: true,
        message: 'Telegram deposit simulation sent',
      };
    });
  },
  { secrets: [...TELEGRAM_NOTIFY_SECRETS], vpcEgress: true }
);

export const adminSimulateTelegramWithdrawal = legacyOnCall(
  async (data, auth) => {
    return runAdmin('adminSimulateTelegramWithdrawal', auth, async () => {
      const uid = String(data?.uid ?? '').trim();
      const amountMcm = Number(data?.amountMcm ?? 50);
      const network = String(data?.network ?? 'BEP20').trim() as WithdrawalNetworkId;

      if (!uid) {
        throw new HttpsError('invalid-argument', 'uid required');
      }
      if (
        !Number.isFinite(amountMcm) ||
        amountMcm <= 0 ||
        amountMcm > MAX_SIMULATE_TELEGRAM_MCM
      ) {
        throw new HttpsError('invalid-argument', 'Invalid amount');
      }

      const userSnap = await db.collection('users').doc(uid).get();
      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }
      const user = userSnap.data() as UserDoc;

      const feeMcm = calcWithdrawFee(amountMcm);
      const netMcm = calcWithdrawNet(amountMcm);
      const withdrawalId = `sim-wd-${Date.now()}`;

      await notifyWithdrawalCompleted(
        withdrawalId,
        {
          uid,
          amountMcm: Math.round(amountMcm * 100) / 100,
          feeMcm,
          netMcm,
          feeRate: 0.1,
          status: 'completed',
          balanceAfter: user.balance ?? 0,
          requestedAt: Date.now(),
          processAt: Date.now(),
          completedAt: Date.now(),
          payoutNetwork: network,
          payoutAddress: user.withdrawalAddress ?? '0x0000000000000000000000000000000000000000',
          payoutStatus: 'completed',
          payoutTxHash: 'sim-tx-hash',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        { simulated: true }
      );

      return {
        success: true,
        message: 'Telegram withdrawal simulation sent',
      };
    });
  },
  { secrets: [...TELEGRAM_NOTIFY_SECRETS], vpcEgress: true }
);

export const getLiquidityDeferredWithdrawalsAdmin = legacyOnCall(async (_data, auth) => {
  return runAdmin('getLiquidityDeferredWithdrawalsAdmin', auth, async () => {
    const snap = await db
      .collection('withdrawals')
      .where('liquidityDeferred', '==', true)
      .limit(100)
      .get();

    const rows: Array<{
      id: string;
      uid: string;
      email: string;
      nickname: string | null;
      amountMcm: number;
      feeMcm: number;
      netMcm: number;
      status: 'pending' | 'processing';
      payoutNetwork: string | null;
      payoutAddress: string | null;
      requestedAt: number;
      payoutRetryAt: number | null;
      payoutRetryCount: number;
      payoutDeferredReason: string | null;
      systemPaused: boolean;
      userPaused: boolean;
      blocked: boolean;
      blockedReason: string | null;
    }> = [];

    const userCache = new Map<
      string,
      {
        email: string;
        nickname: string | null;
        blocked: boolean;
        blockedReason: string | null;
        withdrawalsPayoutPaused: boolean;
      }
    >();

    for (const doc of snap.docs) {
      const w = doc.data() as WithdrawalDoc;
      if (w.status !== 'pending' && w.status !== 'processing') continue;
      if (w.payoutItemId) continue;

      let userInfo = userCache.get(w.uid);
      if (!userInfo) {
        const userSnap = await db.collection('users').doc(w.uid).get();
        const user = userSnap.data() as
          | {
              email?: string;
              nickname?: string;
              blocked?: boolean;
              blockedReason?: string;
              withdrawalsPayoutPaused?: boolean;
            }
          | undefined;
        userInfo = {
          email: user?.email ?? '—',
          nickname: user?.nickname?.trim() || null,
          blocked: user?.blocked === true,
          blockedReason: user?.blockedReason?.trim() || null,
          withdrawalsPayoutPaused: user?.withdrawalsPayoutPaused === true,
        };
        userCache.set(w.uid, userInfo);
      }

      rows.push({
        id: doc.id,
        uid: w.uid,
        email: userInfo.email,
        nickname: userInfo.nickname,
        amountMcm: w.amountMcm,
        feeMcm: w.feeMcm,
        netMcm: w.netMcm,
        status: w.status,
        payoutNetwork: w.payoutNetwork ?? null,
        payoutAddress: w.payoutAddress ?? null,
        requestedAt: w.requestedAt,
        payoutRetryAt: w.payoutRetryAt ?? null,
        payoutRetryCount: w.payoutRetryCount ?? 0,
        payoutDeferredReason: w.payoutDeferredReason ?? null,
        systemPaused: w.payoutSystemPaused === true,
        userPaused: w.payoutUserPaused === true || userInfo.withdrawalsPayoutPaused,
        blocked: userInfo.blocked,
        blockedReason: userInfo.blockedReason,
      });
    }

    rows.sort((a, b) => b.requestedAt - a.requestedAt);

    const totalNetMcm = Math.round(rows.reduce((sum, row) => sum + row.netMcm, 0) * 100) / 100;

    return {
      success: true,
      data: {
        withdrawals: rows,
        totalNetMcm,
        count: rows.length,
      },
    };
  });
});

export const cancelLiquidityDeferredWithdrawalAdmin = legacyOnCall(async (data, auth) => {
  return runAdmin('cancelLiquidityDeferredWithdrawalAdmin', auth, async () => {
    const withdrawalId = String(data?.withdrawalId ?? '').trim();
    if (!withdrawalId) {
      throw new HttpsError('invalid-argument', 'withdrawalId required');
    }

    const ref = db.collection('withdrawals').doc(withdrawalId);
    const snap = await ref.get();
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Withdrawal not found');
    }

    const withdrawal = snap.data() as WithdrawalDoc;
    if (withdrawal.liquidityDeferred !== true) {
      throw new HttpsError('failed-precondition', 'Withdrawal is not deferred for liquidity');
    }
    if (withdrawal.status === 'completed' || withdrawal.status === 'failed') {
      throw new HttpsError('failed-precondition', 'Withdrawal already finished');
    }
    if (withdrawal.payoutItemId) {
      throw new HttpsError('failed-precondition', 'Withdrawal already submitted to payout provider');
    }

    const reason =
      'Cancelado por el operador: liquidez insuficiente en custodia. El saldo MCM ha sido devuelto.';
    const refunded = await refundFailedWithdrawal(ref, reason, 'admin_cancelled');
    if (!refunded) {
      throw new HttpsError('failed-precondition', 'Could not cancel withdrawal');
    }

    await ref.update({
      liquidityDeferred: admin.firestore.FieldValue.delete(),
      payoutRetryAt: admin.firestore.FieldValue.delete(),
      payoutDeferredReason: admin.firestore.FieldValue.delete(),
      liquidityNotifySent: admin.firestore.FieldValue.delete(),
      updatedAt: Date.now(),
    });

    return {
      success: true,
      data: { withdrawalId, uid: withdrawal.uid, amountMcm: withdrawal.amountMcm },
      message: 'Withdrawal cancelled and balance refunded',
    };
  });
});

export const setLiquidityWithdrawalSystemPauseAdmin = legacyOnCall(async (data, auth) => {
  return runAdmin('setLiquidityWithdrawalSystemPauseAdmin', auth, async () => {
    const withdrawalId = String(data?.withdrawalId ?? '').trim();
    const paused = data?.paused === true;
    if (!withdrawalId) {
      throw new HttpsError('invalid-argument', 'withdrawalId required');
    }

    const ref = db.collection('withdrawals').doc(withdrawalId);
    const snap = await ref.get();
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Withdrawal not found');
    }

    const withdrawal = snap.data() as WithdrawalDoc;
    if (withdrawal.liquidityDeferred !== true) {
      throw new HttpsError('failed-precondition', 'Withdrawal is not deferred for liquidity');
    }
    if (withdrawal.status === 'completed' || withdrawal.status === 'failed') {
      throw new HttpsError('failed-precondition', 'Withdrawal already finished');
    }
    if (withdrawal.payoutItemId) {
      throw new HttpsError('failed-precondition', 'Withdrawal already submitted to payout provider');
    }

    const now = Date.now();
    if (paused) {
      if (withdrawal.payoutSystemPaused === true) {
        return {
          success: true,
          data: { withdrawalId, paused: true },
          message: 'Withdrawal already paused',
        };
      }

      const reason = String(data?.reason ?? '').trim() || 'Pausado por operador a nivel de sistema';
      await ref.update({
        status: 'processing',
        payoutSystemPaused: true,
        payoutSystemPausedAt: now,
        payoutSystemPausedBy: auth.uid,
        payoutSystemPauseReason: reason.slice(0, 500),
        updatedAt: now,
      });
    } else {
      if (withdrawal.payoutSystemPaused !== true) {
        return {
          success: true,
          data: { withdrawalId, paused: false },
          message: 'Withdrawal was not paused',
        };
      }

      await ref.update({
        payoutSystemPaused: admin.firestore.FieldValue.delete(),
        payoutSystemPausedAt: admin.firestore.FieldValue.delete(),
        payoutSystemPausedBy: admin.firestore.FieldValue.delete(),
        payoutSystemPauseReason: admin.firestore.FieldValue.delete(),
        payoutRetryAt: now,
        updatedAt: now,
      });
    }

    return {
      success: true,
      data: { withdrawalId, paused },
      message: paused ? 'Withdrawal paused by operator' : 'Withdrawal resumed by operator',
    };
  });
});

export const adminSetUserWithdrawPin = legacyOnCall(async (data, auth) => {
  return runAdmin('adminSetUserWithdrawPin', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    const pin = normalizeWithdrawPin(data?.pin);
    if (!uid) throw new HttpsError('invalid-argument', 'uid required');
    if (!pin) throw new HttpsError('invalid-argument', 'Valid 6-digit PIN required');

    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) throw new HttpsError('not-found', 'User not found');

    const now = Date.now();
    await userRef.update({
      withdrawPinHash: hashWithdrawPin(pin),
      withdrawPinSetAt: now,
      updatedAt: now,
    });

    await db.collection('admin_logs').add({
      action: 'adminSetUserWithdrawPin',
      adminUid: auth.uid,
      targetUid: uid,
      createdAt: now,
    });

    return {
      success: true,
      data: { uid, hasWithdrawPin: true, withdrawPinSetAt: now },
      message: 'Withdraw PIN updated',
    };
  });
});

export const adminResetUserWithdrawPin = legacyOnCall(async (data, auth) => {
  return runAdmin('adminResetUserWithdrawPin', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    if (!uid) throw new HttpsError('invalid-argument', 'uid required');

    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) throw new HttpsError('not-found', 'User not found');

    const now = Date.now();
    await userRef.update({
      withdrawPinHash: admin.firestore.FieldValue.delete(),
      withdrawPinSetAt: admin.firestore.FieldValue.delete(),
      updatedAt: now,
    });

    await db.collection('admin_logs').add({
      action: 'adminResetUserWithdrawPin',
      adminUid: auth.uid,
      targetUid: uid,
      createdAt: now,
    });

    return {
      success: true,
      data: { uid, hasWithdrawPin: false },
      message: 'Withdraw PIN removed',
    };
  });
});

export const adminSetUserWithdrawalPayout = legacyOnCall(async (data, auth) => {
  return runAdmin('adminSetUserWithdrawalPayout', auth, async () => {
    const uid = String(data?.uid ?? '').trim();
    const network = String(data?.network ?? '').trim();
    const address = String(data?.address ?? '').trim();
    if (!uid) throw new HttpsError('invalid-argument', 'uid required');
    if (!isWithdrawalNetworkId(network)) {
      throw new HttpsError('invalid-argument', 'Invalid withdrawal network');
    }
    if (!validateWithdrawalAddress(network, address)) {
      throw new HttpsError('invalid-argument', 'Invalid withdrawal address');
    }

    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) throw new HttpsError('not-found', 'User not found');

    const now = Date.now();
    await userRef.update({
      withdrawalNetwork: network,
      withdrawalAddress: address,
      updatedAt: now,
    });

    await db.collection('admin_logs').add({
      action: 'adminSetUserWithdrawalPayout',
      adminUid: auth.uid,
      targetUid: uid,
      network,
      address,
      createdAt: now,
    });

    return {
      success: true,
      data: { uid, network, address },
      message: 'Withdrawal wallet updated',
    };
  });
});

export const getDuplicateWithdrawalWalletsAdmin = legacyOnCall(async (_data, auth) => {
  return runAdmin('getDuplicateWithdrawalWalletsAdmin', auth, async () => {
    const groups = await findDuplicateWithdrawalWalletGroups();
    const duplicateAccountCount = groups.reduce((sum, group) => sum + group.accountCount, 0);
    return {
      success: true,
      data: {
        groups,
        groupCount: groups.length,
        duplicateAccountCount,
      },
    };
  });
});

export const getWithdrawalsHistoryAdmin = legacyOnCall(async (data, auth) => {
  return runAdmin('getWithdrawalsHistoryAdmin', auth, async () => {
    const limit = Math.min(200, Math.max(1, Number(data?.limit ?? 120)));

    const snap = await db
      .collection('withdrawals')
      .orderBy('requestedAt', 'desc')
      .limit(limit)
      .get();

    const userCache = new Map<
      string,
      { email: string; nickname: string | null }
    >();

    const withdrawals = await Promise.all(
      snap.docs.map(async (doc) => {
        const w = doc.data() as WithdrawalDoc;
        let userInfo = userCache.get(w.uid);
        if (!userInfo) {
          const userSnap = await db.collection('users').doc(w.uid).get();
          const user = userSnap.data() as { email?: string; nickname?: string } | undefined;
          userInfo = {
            email: user?.email ?? '—',
            nickname: user?.nickname?.trim() || null,
          };
          userCache.set(w.uid, userInfo);
        }

        return {
          id: doc.id,
          uid: w.uid,
          email: userInfo.email,
          nickname: userInfo.nickname,
          amountMcm: w.amountMcm,
          feeMcm: w.feeMcm,
          netMcm: w.netMcm,
          balanceAfter: w.balanceAfter,
          status: w.status,
          requestedAt: w.requestedAt,
          processAt: w.processAt,
          completedAt: w.completedAt ?? null,
          refundedAt: w.refundedAt ?? null,
          payoutNetwork: w.payoutNetwork ?? null,
          payoutAddress: w.payoutAddress ?? null,
          failureReason: w.failureReason ?? null,
        };
      })
    );

    return {
      success: true,
      data: {
        withdrawals,
        total: withdrawals.length,
      },
    };
  });
});

export const updateWithdrawalAdmin = legacyOnCall(async (data, auth) => {
  return runAdmin('updateWithdrawalAdmin', auth, async () => {
    const withdrawalId = String(data?.withdrawalId ?? '').trim();
    const amountMcm = round2(Number(data?.amountMcm));
    const requestedAt = Number(data?.requestedAt);

    if (!withdrawalId) {
      throw new HttpsError('invalid-argument', 'withdrawalId required');
    }
    if (!Number.isFinite(amountMcm) || amountMcm < MIN_WITHDRAW_MCM) {
      throw new HttpsError(
        'invalid-argument',
        `El monto mínimo es ${MIN_WITHDRAW_MCM} MCM`
      );
    }
    if (!Number.isFinite(requestedAt) || requestedAt <= 0) {
      throw new HttpsError('invalid-argument', 'requestedAt inválido');
    }

    const feeMcm = calcWithdrawFee(amountMcm);
    const netMcm = calcWithdrawNet(amountMcm);
    if (netMcm <= 0) {
      throw new HttpsError('invalid-argument', 'Monto neto inválido tras comisión');
    }

    const now = Date.now();
    const withdrawalRef = db.collection('withdrawals').doc(withdrawalId);

    const result = await db.runTransaction(async (tx) => {
      const withdrawalSnap = await tx.get(withdrawalRef);
      if (!withdrawalSnap.exists) {
        throw new HttpsError('not-found', 'Retiro no encontrado');
      }

      const withdrawal = withdrawalSnap.data() as WithdrawalDoc;
      const amountDelta = round2(withdrawal.amountMcm - amountMcm);
      const timeDelta = requestedAt - withdrawal.requestedAt;
      const affectsBalance =
        (withdrawal.status === 'pending' || withdrawal.status === 'processing') &&
        withdrawal.refundedAt == null;

      const withdrawalUpdate: Record<string, unknown> = {
        amountMcm,
        feeMcm,
        netMcm,
        requestedAt,
        processAt: withdrawal.processAt + timeDelta,
        balanceAfter: round2(withdrawal.balanceAfter + amountDelta),
        updatedAt: now,
        adminEditedAt: now,
        adminEditedBy: auth.uid,
      };

      if (withdrawal.completedAt != null) {
        withdrawalUpdate.completedAt = withdrawal.completedAt + timeDelta;
      }
      if (withdrawal.refundedAt != null) {
        withdrawalUpdate.refundedAt = withdrawal.refundedAt + timeDelta;
      }
      if (withdrawal.payoutRetryAt != null) {
        withdrawalUpdate.payoutRetryAt = withdrawal.payoutRetryAt + timeDelta;
      }

      tx.update(withdrawalRef, withdrawalUpdate);

      let newBalance: number | null = null;
      if (affectsBalance && amountDelta !== 0) {
        const userRef = db.collection('users').doc(withdrawal.uid);
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists) {
          throw new HttpsError('not-found', 'Usuario no encontrado');
        }
        const user = userSnap.data() as { balance: number };
        const balance = user.balance ?? 0;
        if (amountDelta < 0 && balance < Math.abs(amountDelta)) {
          throw new HttpsError(
            'failed-precondition',
            'Saldo insuficiente para aumentar el monto del retiro'
          );
        }
        newBalance = round2(balance + amountDelta);
        tx.update(userRef, { balance: newBalance, updatedAt: now });
      }

      return {
        uid: withdrawal.uid,
        newBalance,
        balanceAdjusted: affectsBalance && amountDelta !== 0,
      };
    });

    return {
      success: true,
      message: 'Retiro actualizado',
      data: {
        withdrawalId,
        amountMcm,
        requestedAt,
        ...result,
      },
    };
  });
});
