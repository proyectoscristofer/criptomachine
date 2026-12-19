import { DEV_ADMIN_ENABLED } from '../config/admin';
import { DEV_PLAYER_EMAIL, DEV_PLAYER_UID } from '../config/devMode';
import {
  GAME_SERVERS,
  computeServerLoadPercent,
  type GameServerId,
} from '../config/gameServers';
import { MACHINE_CONFIGS } from '../config/machines';
import { getFarmSlotCapacity } from '../config/farmSlots';
import {
  computeSimFarmMachineProductions,
  generateSimFarmLoadout,
  resolveSimFarmForDisplay,
} from '../config/simPlayerFarm';
import { REWARD_CYCLE_MS } from '../utils/rewardCycle';
import { findDevAccountByNickname } from './devAccountRegistry';
import { isMachineMining } from '../utils/energyCycle';
import {
  ensureDevGame,
  getDevFarmSnapshot,
  getDevMarketplaceSnapshot,
  getDevUserSnapshot,
  getDevReferrerAdminStats,
  getDevWithdrawalHistorySnapshot,
  setDevUserBlocked as applyDevUserBlocked,
  setDevUserWithdrawalAccess as applyDevUserWithdrawalAccess,
  setDevUserMcmTransferAccess as applyDevUserMcmTransferAccess,
} from './devGameStore';
import type { ServerLeaderboardData } from '../types';
import type { AdminDashboardData, AdminUserDetailData } from '../types/admin';
import type { AdminUserSortDirection, AdminUserSortKey } from '../types/admin';
import { sortAdminUsers } from '../utils/adminUserSort';
import type {
  BulkCreateSimPlayersRequest,
  CreateSimPlayerRequest,
  ServerPresenceData,
  SimPlayer,
  ServerPopulationStats,
  SimPlayersAdminData,
  UpdateSimPlayerRequest,
} from '../types/simPlayers';

const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;

let devSimPlayers: SimPlayer[] = [];

function seedDevSimPlayers(): void {
  if (devSimPlayers.length) return;
  const now = Date.now();
  devSimPlayers = [
    {
      id: 'sim-dev-1',
      nickname: 'crypto_kai',
      nicknameLower: 'crypto_kai',
      serverId: 'asia',
      enabled: true,
      machineTypes: ['Spark-V1', 'Andromeda-V0'],
      metaBotActive: true,
      lastActiveAt: now - 3_600_000,
      createdAt: now - 86_400_000,
      updatedAt: now,
      createdBy: DEV_PLAYER_UID,
    },
    {
      id: 'sim-dev-2',
      nickname: 'miner_847',
      nicknameLower: 'miner_847',
      serverId: 'europe',
      enabled: true,
      machineTypes: ['Nebula-V1'],
      lastActiveAt: now - 7_200_000,
      createdAt: now - 172_800_000,
      updatedAt: now,
      createdBy: DEV_PLAYER_UID,
    },
  ];
}

function computeDevPresence(now = Date.now()): ServerPresenceData {
  seedDevSimPlayers();
  const counts: Record<GameServerId, number> = { asia: 0, europe: 0, latam: 0 };
  for (const p of devSimPlayers) {
    if (p.enabled) counts[p.serverId] += 1;
  }
  return {
    asia: { simCount: counts.asia, loadPercent: computeServerLoadPercent('asia', counts.asia, now) },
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
}

function computeDevServerPopulation(): ServerPopulationStats {
  const byServer = {
    asia: { real: 0, sim: 0, total: 0 },
    europe: { real: 0, sim: 0, total: 0 },
    latam: { real: 0, sim: 0, total: 0 },
  } satisfies ServerPopulationStats['byServer'];

  let totalListedFarms = 0;
  for (const server of GAME_SERVERS) {
    const board = getDevServerLeaderboard(server.id);
    const sim = board.totalBots ?? 0;
    const real = board.totalRealPlayers ?? 0;
    byServer[server.id] = { real, sim, total: board.totalPlayers };
    totalListedFarms += board.totalPlayers;
  }

  ensureDevGame();
  const user = getDevUserSnapshot();
  const uniqueRealPlayers = user.nickname?.trim() ? 1 : 0;

  return {
    byServer,
    uniqueRealPlayers,
    totalSimPlayers: devSimPlayers.filter((p) => p.enabled).length,
    totalListedFarms,
  };
}

export function getDevSimPlayersAdmin(): SimPlayersAdminData {
  seedDevSimPlayers();
  const countsByServer: Record<GameServerId, number> = { asia: 0, europe: 0, latam: 0 };
  let enabledCount = 0;
  for (const p of devSimPlayers) {
    if (p.enabled) {
      enabledCount += 1;
      countsByServer[p.serverId] += 1;
    }
  }
  return {
    players: [...devSimPlayers],
    countsByServer,
    enabledCount,
    totalCount: devSimPlayers.length,
    population: computeDevServerPopulation(),
    dailyAuto: {
      enabled: true,
      minCount: 50,
      maxCount: 200,
    },
  };
}

export function getDevServerPresence(): ServerPresenceData {
  return computeDevPresence();
}

export function findDevSimPlayerByNickname(nickname: string): SimPlayer | null {
  seedDevSimPlayers();
  const lower = nickname.trim().toLowerCase();
  return devSimPlayers.find((p) => p.enabled && p.nicknameLower === lower) ?? null;
}

export function buildDevSimPublicFarm(sim: SimPlayer, displayNickname: string) {
  const now = Date.now();
  const extraSlots = sim.farmExtraSlots ?? 0;
  const { machineTypes: types, totalProduction } = resolveSimFarmForDisplay(sim);
  const machineProductions = computeSimFarmMachineProductions(
    types,
    `${sim.nicknameLower}:${sim.createdAt}:prod`
  );
  const asics = types.map((type, idx) => {
    const cfg = MACHINE_CONFIGS[type];
    return {
      id: `sim-${sim.id}-${idx}`,
      type,
      level: cfg.level,
      status: 'active' as const,
      durability: 80 + (idx % 15),
      maxDurability: 100,
      energyCost: cfg.energyCost,
      production: machineProductions[idx] ?? cfg.production,
      lastClaim: now - REWARD_CYCLE_MS * 0.4,
      lastEnergyPaid: now,
      disasterPaused: false,
      profitMultiplier: 1,
    };
  });
  const totalEnergyCost = asics.reduce((s, a) => s + a.energyCost, 0);
  return {
    nickname: displayNickname,
    farmExtraSlots: extraSlots,
    slotCapacity: getFarmSlotCapacity(extraSlots),
    machineCount: asics.length,
    totalProduction,
    totalEnergyCost,
    metaBotActive: sim.metaBotActive === true,
    metaBotRunning: sim.metaBotActive === true,
    asics,
  };
}

function simLeaderboardCandidate(sim: SimPlayer) {
  const farm = resolveSimFarmForDisplay(sim);
  return {
    nickname: sim.nickname,
    isSim: true,
    totalProduction: farm.totalProduction,
    machineCount: farm.machineTypes.length,
    metaBotActive: sim.metaBotActive === true,
  };
}

export function getDevServerLeaderboard(
  serverId: GameServerId,
  opts?: { myNickname?: string | null; includeMainUser?: boolean }
): ServerLeaderboardData {
  seedDevSimPlayers();
  ensureDevGame();
  const byNickname = new Map<
    string,
    {
      nickname: string;
      isSim: boolean;
      totalProduction: number;
      machineCount: number;
      metaBotActive: boolean;
    }
  >();

  for (const sim of devSimPlayers) {
    if (sim.serverId !== serverId || sim.enabled === false) continue;
    const entry = simLeaderboardCandidate(sim);
    byNickname.set(sim.nicknameLower, entry);
  }

  if (opts?.includeMainUser !== false) {
    const user = getDevUserSnapshot();
    const farm = getDevFarmSnapshot();
    if (user.nickname) {
      const gs = user.gameServerId;
      if (!gs || gs === serverId) {
        byNickname.set(user.nickname.toLowerCase(), {
          nickname: user.nickname,
          isSim: false,
          totalProduction: farm.totalProduction,
          machineCount: farm.asics.length,
          metaBotActive: Boolean(user.metaBotExpiresAt && user.metaBotExpiresAt > Date.now()),
        });
      }
    }
  }

  const candidates = [...byNickname.values()].sort((a, b) => {
    if (b.totalProduction !== a.totalProduction) return b.totalProduction - a.totalProduction;
    if (b.machineCount !== a.machineCount) return b.machineCount - a.machineCount;
    return a.nickname.localeCompare(b.nickname);
  });

  const entries = candidates.slice(0, 100).map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));

  const myNickname = opts?.myNickname?.trim();
  let myRank: number | null = null;
  if (myNickname) {
    const lower = myNickname.toLowerCase();
    const idx = candidates.findIndex((c) => c.nickname.toLowerCase() === lower);
    if (idx >= 0) myRank = idx + 1;
  }

  const totalBots = candidates.filter((c) => c.isSim).length;

  return {
    serverId,
    entries,
    myRank,
    totalPlayers: candidates.length,
    totalRealPlayers: candidates.length - totalBots,
    totalBots,
    updatedAt: Date.now(),
  };
}

function isNicknameTaken(lower: string, excludeId?: string): boolean {
  ensureDevGame();
  const user = getDevUserSnapshot();
  if ((user.nickname ?? '').toLowerCase() === lower) return true;
  return devSimPlayers.some((p) => p.nicknameLower === lower && p.id !== excludeId);
}

export function isDevSimNicknameTaken(nickname: string): boolean {
  seedDevSimPlayers();
  return isNicknameTaken(nickname.trim().toLowerCase());
}

export function createDevSimPlayer(
  req: CreateSimPlayerRequest
): { ok: boolean; data?: SimPlayer; error?: string } {
  seedDevSimPlayers();
  const nickname = req.nickname.trim();
  if (!NICKNAME_RE.test(nickname)) {
    return { ok: false, error: 'Invalid nickname' };
  }
  if (isNicknameTaken(nickname.toLowerCase())) {
    return { ok: false, error: 'Nickname already in use' };
  }
  const now = Date.now();
  const nicknameLower = nickname.toLowerCase();
  const machineTypes = (req.machineTypes?.length
    ? req.machineTypes
    : generateSimFarmLoadout({
        nicknameLower,
        createdAt: now,
        machineTypes: ['Spark-V1'],
      })
  ).filter((t) => MACHINE_CONFIGS[t]);
  if (!machineTypes.length) return { ok: false, error: 'No valid machines' };
  const player: SimPlayer = {
    id: `sim-dev-${now}-${Math.random().toString(36).slice(2, 7)}`,
    nickname,
    nicknameLower,
    serverId: req.serverId,
    enabled: req.enabled !== false,
    machineTypes,
    metaBotActive: req.metaBotActive === true,
    lastActiveAt: now,
    createdAt: now,
    updatedAt: now,
    createdBy: DEV_PLAYER_UID,
  };
  devSimPlayers = [player, ...devSimPlayers];
  return { ok: true, data: player };
}

export function updateDevSimPlayer(
  req: UpdateSimPlayerRequest
): { ok: boolean; data?: SimPlayer; error?: string } {
  seedDevSimPlayers();
  const idx = devSimPlayers.findIndex((p) => p.id === req.id);
  if (idx < 0) return { ok: false, error: 'Not found' };
  const current = devSimPlayers[idx];
  if (req.nickname != null) {
    const nickname = req.nickname.trim();
    if (!NICKNAME_RE.test(nickname)) return { ok: false, error: 'Invalid nickname' };
    if (isNicknameTaken(nickname.toLowerCase(), req.id)) {
      return { ok: false, error: 'Nickname already in use' };
    }
    current.nickname = nickname;
    current.nicknameLower = nickname.toLowerCase();
  }
  if (req.serverId != null) current.serverId = req.serverId;
  if (req.enabled != null) current.enabled = req.enabled;
  if (req.machineTypes != null) {
    const types = req.machineTypes.filter((t) => MACHINE_CONFIGS[t]);
    if (!types.length) return { ok: false, error: 'No valid machines' };
    current.machineTypes = types;
  }
  if (req.metaBotActive != null) current.metaBotActive = req.metaBotActive;
  if (req.farmExtraSlots != null) current.farmExtraSlots = req.farmExtraSlots;
  current.updatedAt = Date.now();
  devSimPlayers[idx] = current;
  return { ok: true, data: current };
}

export function deleteDevSimPlayer(id: string): { ok: boolean; error?: string } {
  seedDevSimPlayers();
  const before = devSimPlayers.length;
  devSimPlayers = devSimPlayers.filter((p) => p.id !== id);
  if (devSimPlayers.length === before) return { ok: false, error: 'Not found' };
  return { ok: true };
}

export function bulkDeleteDevSimPlayers(ids: string[]): {
  ok: boolean;
  data?: { deleted: string[]; notFound: string[]; count: number };
  error?: string;
} {
  seedDevSimPlayers();
  const uniqueIds = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
  if (!uniqueIds.length) return { ok: false, error: 'Missing ids' };

  const idSet = new Set(uniqueIds);
  const deleted: string[] = [];
  const notFound: string[] = [];

  for (const id of uniqueIds) {
    if (devSimPlayers.some((p) => p.id === id)) {
      deleted.push(id);
    } else {
      notFound.push(id);
    }
  }

  if (!deleted.length) return { ok: false, error: 'Not found' };
  devSimPlayers = devSimPlayers.filter((p) => !idSet.has(p.id));
  return { ok: true, data: { deleted, notFound, count: deleted.length } };
}

export function bulkCreateDevSimPlayers(
  req: BulkCreateSimPlayersRequest
): { ok: boolean; data?: SimPlayer[]; error?: string } {
  seedDevSimPlayers();
  if (req.players?.length) {
    const created: SimPlayer[] = [];
    for (const draft of req.players) {
      const result = createDevSimPlayer({
        nickname: draft.nickname,
        serverId: draft.serverId,
        machineTypes: draft.machineTypes,
        metaBotActive: draft.metaBotActive,
        enabled: true,
      });
      if (result.ok && result.data) created.push(result.data);
      else if (!result.ok) return { ok: false, error: result.error };
    }
    return { ok: true, data: created };
  }

  const count = Math.min(100, Math.max(1, Math.floor(req.count || 1)));
  const created: SimPlayer[] = [];
  const servers = GAME_SERVERS.map((s) => s.id);
  const fixedMachines = req.machineTypes?.length
    ? req.machineTypes.filter((t) => MACHINE_CONFIGS[t])
    : null;
  for (let i = 0; i < count; i++) {
    let nickname = '';
    for (let attempt = 0; attempt < 20; attempt++) {
      const num = Math.floor(Math.random() * 900) + 100;
      const prefix = (req.namePrefix || 'miner').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 8) || 'miner';
      nickname = `${prefix}_${num}`.slice(0, 16);
      if (NICKNAME_RE.test(nickname) && !isNicknameTaken(nickname.toLowerCase())) break;
      nickname = '';
    }
    if (!nickname) continue;
    const createdAt = Date.now();
    const result = createDevSimPlayer({
      nickname,
      serverId: req.serverId ?? servers[Math.floor(Math.random() * servers.length)],
      machineTypes:
        fixedMachines ??
        generateSimFarmLoadout({
          nicknameLower: nickname.toLowerCase(),
          createdAt,
          machineTypes: ['Spark-V1'],
        }),
      metaBotActive: req.metaBotActive === true,
      enabled: true,
    });
    if (result.ok && result.data) created.push(result.data);
  }
  return { ok: true, data: created };
}

export function getDevAdminDashboard(opts?: {
  search?: string;
  loadAll?: boolean;
  sortBy?: AdminUserSortKey;
  sortDirection?: AdminUserSortDirection;
}): AdminDashboardData {
  const search = opts?.search;
  ensureDevGame();
  const user = getDevUserSnapshot();
  const farm = getDevFarmSnapshot();
  const referralStats = getDevReferrerAdminStats(user.uid);
  const miningAsics = farm.asics.filter((a) => isMachineMining(a));
  const dailyProduction = Math.round(
    miningAsics.reduce((s, a) => s + a.production, 0) * 100
  ) / 100;
  const dailyEnergyCost = Math.round(
    miningAsics.reduce((s, a) => s + a.energyCost, 0) * 100
  ) / 100;
  const netDailyProduction = Math.round((dailyProduction - dailyEnergyCost) * 100) / 100;

  const summary = {
    uid: user.uid,
    email: user.email,
    nickname: user.nickname ?? null,
    balance: user.balance,
    coupons: user.coupons,
    hasRecharged: user.hasRecharged,
    totalDepositedMcm: user.hasRecharged ? user.balance : 0,
    metaBot: {
      active: (user.metaBotExpiresAt ?? 0) > Date.now(),
      enabled: user.metaBotEnabled !== false,
      running:
        (user.metaBotExpiresAt ?? 0) > Date.now() && user.metaBotEnabled !== false,
      expiresAt: user.metaBotExpiresAt ?? null,
    },
    farmExtraSlots: user.farmExtraSlots ?? 0,
    machineCount: farm.asics.length,
    dailyProduction,
    dailyEnergyCost,
    netDailyProduction,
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

  const users = [summary];
  let filtered =
    search && search.trim()
      ? users.filter(
          (u) =>
            u.email.toLowerCase().includes(search.toLowerCase()) ||
            u.uid.includes(search) ||
            (u.nickname ?? '').toLowerCase().includes(search.toLowerCase())
        )
      : users;

  if (opts?.sortBy) {
    filtered = sortAdminUsers(filtered, opts.sortBy, opts.sortDirection ?? 'desc');
  }

  return {
    users: filtered,
    page: 1,
    pageSize: filtered.length,
    hasMore: false,
    nextCursorDocId: null,
    allUsersLoaded: opts?.loadAll === true || Boolean(opts?.sortBy),
    aggregates: {
      totalUsers: 1,
      totalMcmInCirculation: user.balance,
      activeMachines: miningAsics.length,
      totalDailyProduction: dailyProduction,
      totalDailyEnergyCost: dailyEnergyCost,
      totalNetDailyProduction: netDailyProduction,
      totalDepositedMcm: user.hasRecharged ? user.balance : 0,
      custody: {
        availableUsd: 295,
        pendingUsd: 12.5,
        openWithdrawalsUsd: 0,
        mcmInCirculation: user.balance,
        coverageRatio: user.balance > 0 ? 295 / user.balance : 0,
        lowLiquidity: false,
        lines: [
          { currency: 'USDT_BSC', amount: 180, pendingAmount: 0, usdEstimate: 180 },
          { currency: 'USDT_TRX', amount: 70, pendingAmount: 0, usdEstimate: 70 },
          { currency: 'BTC', amount: 0.0005, pendingAmount: 0, usdEstimate: 45 },
        ],
        provider: 'paykassa' as const,
        fetchedAt: Date.now(),
      },
    },
  };
}

export function getDevAdminUserDetail(uid: string): AdminUserDetailData | null {
  ensureDevGame();
  const user = getDevUserSnapshot();
  if (uid !== DEV_PLAYER_UID && uid !== user.uid) return null;

  const farm = getDevFarmSnapshot();
  const byStatus = { active: 0, offline: 0, broken: 0, maintenance: 0 };
  const byType: Record<string, number> = {};
  let miningProduction = 0;
  let miningEnergy = 0;
  let mining = 0;
  for (const asic of farm.asics) {
    if (asic.status in byStatus) byStatus[asic.status as keyof typeof byStatus] += 1;
    byType[asic.type] = (byType[asic.type] ?? 0) + 1;
    if (isMachineMining(asic)) {
      mining += 1;
      miningProduction += asic.production;
      miningEnergy += asic.energyCost;
    }
  }
  const totalProduction = Math.round(miningProduction * 100) / 100;
  const totalEnergyCost = Math.round(miningEnergy * 100) / 100;
  const netDailyProduction = Math.round((totalProduction - totalEnergyCost) * 100) / 100;

  return {
    user: {
      uid: user.uid,
      email: user.email,
      nickname: user.nickname ?? null,
      balance: user.balance,
      coupons: user.coupons,
      hasRecharged: user.hasRecharged,
      totalDepositedMcm: user.hasRecharged ? user.balance : 0,
      metaBot: {
        active: (user.metaBotExpiresAt ?? 0) > Date.now(),
        enabled: user.metaBotEnabled !== false,
        running:
          (user.metaBotExpiresAt ?? 0) > Date.now() && user.metaBotEnabled !== false,
        expiresAt: user.metaBotExpiresAt ?? null,
      },
      farmExtraSlots: user.farmExtraSlots ?? 0,
      machineCount: farm.asics.length,
      dailyProduction: totalProduction,
      dailyEnergyCost: totalEnergyCost,
      netDailyProduction,
      referralCount: 0,
      referralProductionMcm: 0,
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
      hasWithdrawPin: Boolean(user.withdrawPinSetAt),
      withdrawPinSetAt: user.withdrawPinSetAt ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      birthdate: user.birthdate,
      nationality: user.nationality,
      profileComplete: user.profileComplete,
    },
    farm: {
      uid: farm.uid,
      totalProduction,
      totalEnergyCost,
      netDailyProduction,
      stats: {
        machineCount: farm.asics.length,
        mining,
        ...byStatus,
        totalProduction,
        totalEnergyCost,
        netDailyProduction,
        asicsByType: byType,
      },
      asics: farm.asics.map((a) => ({
        id: a.id,
        type: a.type,
        status: a.status,
        production: a.production,
        energyCost: a.energyCost,
        mining: isMachineMining(a),
        netDailyProduction: isMachineMining(a)
          ? Math.round((a.production - a.energyCost) * 100) / 100
          : 0,
      })),
    },
    recentDeposits: [],
    recentWithdrawals: getDevWithdrawalHistorySnapshot().slice(0, 10).map((w) => ({
      id: w.id,
      amountMcm: w.amountMcm,
      netMcm: w.netMcm,
      status: w.status,
      requestedAt: w.requestedAt,
      payoutNetwork: w.payoutNetwork ?? user.withdrawalNetwork ?? null,
      payoutAddress: w.payoutAddress ?? user.withdrawalAddress ?? null,
    })),
    marketplaceListings: getDevMarketplaceSnapshot().length,
    referralMetrics: {
      referralCount: 0,
      qualifiedReferralCount: 0,
      referredDepositTotalMcm: 0,
      referralProductionMcm: 0,
    },
    sharedWithdrawalWalletAccounts: [],
  };
}

export function setDevUserBlocked(
  uid: string,
  blocked: boolean,
  reason?: string
): { ok: boolean; error?: string } {
  return applyDevUserBlocked(uid, blocked, reason);
}

export function setDevUserWithdrawalAccess(
  uid: string,
  patch: {
    withdrawalsBlocked?: boolean;
    bypassNewAccountLock?: boolean;
    withdrawalsPayoutPaused?: boolean;
  }
): { ok: boolean; error?: string } {
  return applyDevUserWithdrawalAccess(uid, patch);
}

export function setDevUserMcmTransferAccess(
  uid: string,
  bypassAgeLock: boolean
): { ok: boolean; error?: string } {
  return applyDevUserMcmTransferAccess(uid, bypassAgeLock);
}

export function devAdminAccessAllowed(): boolean {
  return DEV_ADMIN_ENABLED;
}

let devCreatorApplications: import('../types/creatorApplications').CreatorApplicationRecord[] = [];

function seedDevCreatorApplications(): void {
  if (devCreatorApplications.length) return;
  const now = Date.now();
  devCreatorApplications = [
    {
      id: 'dev-creator-1',
      email: 'creator.demo@example.com',
      telegram: '@demo_creator',
      youtubeChannel: 'https://youtube.com/@demo',
      tiktokChannel: '',
      pitch:
        'Tengo una comunidad de 12k seguidores interesados en crypto gaming y quiero promover Cripto Machine con contenido semanal.',
      locale: 'es',
      status: 'pending',
      createdAt: now - 86_400_000,
      updatedAt: now - 86_400_000,
    },
    {
      id: 'dev-creator-2',
      email: 'streamer@example.com',
      telegram: '@streamer',
      youtubeChannel: '',
      tiktokChannel: 'https://tiktok.com/@streamer',
      pitch:
        'I run daily live streams about idle games and would love to feature the farm progression loop.',
      locale: 'en',
      status: 'reviewed',
      createdAt: now - 172_800_000,
      updatedAt: now - 43_200_000,
    },
  ];
}

export function getDevCreatorApplicationsAdmin(): import('../types/creatorApplications').CreatorApplicationsAdminData {
  seedDevCreatorApplications();
  const pendingCount = devCreatorApplications.filter((item) => item.status === 'pending').length;
  return {
    applications: [...devCreatorApplications].sort((a, b) => b.createdAt - a.createdAt),
    total: devCreatorApplications.length,
    pendingCount,
  };
}

export function updateDevCreatorApplicationStatus(
  applicationId: string,
  status: import('../types/creatorApplications').CreatorApplicationStatus
): { ok: boolean; data?: import('../types/creatorApplications').CreatorApplicationRecord; error?: string } {
  seedDevCreatorApplications();
  const index = devCreatorApplications.findIndex((item) => item.id === applicationId);
  if (index < 0) return { ok: false, error: 'Application not found' };
  const now = Date.now();
  devCreatorApplications[index] = {
    ...devCreatorApplications[index],
    status,
    updatedAt: now,
  };
  return { ok: true, data: devCreatorApplications[index] };
}

let devReferralFirstPurchasePromo: import('../types/referralFirstPurchasePromo').ReferralFirstPurchasePromoUser[] =
  [];

export function isDevReferrerFirstPurchasePromoEnabled(uid: string): boolean {
  return devReferralFirstPurchasePromo.some((item) => item.uid === uid);
}

export function getDevReferralFirstPurchasePromoAdmin(): import('../types/referralFirstPurchasePromo').ReferralFirstPurchasePromoAdminData {
  return {
    users: [...devReferralFirstPurchasePromo].sort((a, b) => b.addedAt - a.addedAt),
    total: devReferralFirstPurchasePromo.length,
  };
}

export function addDevReferralFirstPurchasePromoUser(
  nickname: string
): { ok: boolean; data?: import('../types/referralFirstPurchasePromo').ReferralFirstPurchasePromoUser; error?: string } {
  const account = findDevAccountByNickname(nickname.trim());
  if (!account) return { ok: false, error: 'Usuario no encontrado con ese nickname.' };
  if (devReferralFirstPurchasePromo.some((item) => item.uid === account.uid)) {
    return { ok: false, error: 'El usuario ya está en la lista promo.' };
  }
  const doc = {
    uid: account.uid,
    nickname: account.user.nickname ?? nickname.trim(),
    addedAt: Date.now(),
    addedBy: 'dev-admin',
  };
  devReferralFirstPurchasePromo.push(doc);
  return { ok: true, data: doc };
}

export function removeDevReferralFirstPurchasePromoUser(
  uid: string
): { ok: boolean; error?: string } {
  const before = devReferralFirstPurchasePromo.length;
  devReferralFirstPurchasePromo = devReferralFirstPurchasePromo.filter((item) => item.uid !== uid);
  if (devReferralFirstPurchasePromo.length === before) {
    return { ok: false, error: 'Usuario no está en la lista promo.' };
  }
  return { ok: true };
}

export function checkDevReferralFirstPurchasePromo(nickname: string): { eligible: boolean } {
  const account = findDevAccountByNickname(nickname.trim());
  if (!account) return { eligible: false };
  return { eligible: isDevReferrerFirstPurchasePromoEnabled(account.uid) };
}

let devMachineTransferRequests: Array<
  import('../types/machineTransferRequests').MachineTransferRequestRecord & {
    asic?: import('../types').ASIC;
  }
> = [];

function mapDevMachineTransferRequest(
  request: import('../types/machineTransferRequests').MachineTransferRequestRecord
): import('../types/machineTransferRequests').MachineTransferRequestRecord {
  return { ...request };
}

export function getDevMachineTransferRequestsAdmin(
  status: import('../types/machineTransferRequests').MachineTransferRequestStatus | 'all' = 'pending'
): import('../types/machineTransferRequests').MachineTransferRequestsAdminData {
  const filtered =
    status === 'all'
      ? devMachineTransferRequests
      : devMachineTransferRequests.filter((item) => item.status === status);
  const pendingCount = devMachineTransferRequests.filter((item) => item.status === 'pending').length;
  return {
    requests: [...filtered].sort((a, b) => b.createdAt - a.createdAt),
    total: filtered.length,
    pendingCount,
  };
}

export function createDevMachineTransferRequest(input: {
  senderUid: string;
  senderEmail: string;
  recipientUid: string;
  recipientEmail: string;
  recipientLabel: string;
  originalAsicId: string;
  asicType: string;
  asicLevel: number;
  asicStatus: string;
  fee: number;
  asic: import('../types').ASIC;
}): import('../types/machineTransferRequests').MachineTransferRequestRecord {
  const now = Date.now();
  const request = {
    id: `dev-xfer-${now}`,
    senderUid: input.senderUid,
    senderEmail: input.senderEmail,
    recipientUid: input.recipientUid,
    recipientEmail: input.recipientEmail,
    recipientLabel: input.recipientLabel,
    originalAsicId: input.originalAsicId,
    asicType: input.asicType,
    asicLevel: input.asicLevel,
    asicStatus: input.asicStatus,
    fee: input.fee,
    status: 'pending' as const,
    createdAt: now,
    updatedAt: now,
    reviewedAt: null,
    reviewedBy: null,
    asic: JSON.parse(JSON.stringify(input.asic)) as import('../types').ASIC,
  };
  devMachineTransferRequests.unshift(request);
  return mapDevMachineTransferRequest(request);
}

export function getDevMachineTransferRequestById(requestId: string) {
  return devMachineTransferRequests.find((item) => item.id === requestId) ?? null;
}

export function reviewDevMachineTransferRequest(
  requestId: string,
  decision: import('../types/machineTransferRequests').MachineTransferReviewDecision
): {
  ok: boolean;
  data?: import('../types/machineTransferRequests').MachineTransferRequestRecord;
  error?: string;
} {
  const index = devMachineTransferRequests.findIndex((item) => item.id === requestId);
  if (index < 0) return { ok: false, error: 'Transfer request not found' };
  const current = devMachineTransferRequests[index];
  if (current.status !== 'pending') return { ok: false, error: 'Transfer request already reviewed' };
  const now = Date.now();
  devMachineTransferRequests[index] = {
    ...current,
    status: decision,
    updatedAt: now,
    reviewedAt: now,
    reviewedBy: DEV_PLAYER_UID,
  };
  return { ok: true, data: mapDevMachineTransferRequest(devMachineTransferRequests[index]) };
}

export const DEV_ADMIN_UID = DEV_PLAYER_UID;
export const DEV_ADMIN_EMAIL = DEV_PLAYER_EMAIL;
