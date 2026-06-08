import { DEV_ADMIN_ENABLED } from '../config/admin';
import { DEV_PLAYER_EMAIL, DEV_PLAYER_UID } from '../config/devMode';
import {
  GAME_SERVERS,
  computeServerLoadPercent,
  type GameServerId,
} from '../config/gameServers';
import { MACHINE_CONFIGS } from '../config/machines';
import { getFarmSlotCapacity } from '../config/farmSlots';
import { REWARD_CYCLE_MS } from '../utils/rewardCycle';
import {
  ensureDevGame,
  getDevFarmSnapshot,
  getDevMarketplaceSnapshot,
  getDevUserSnapshot,
  getDevWithdrawalHistorySnapshot,
  setDevUserBlocked as applyDevUserBlocked,
} from './devGameStore';
import type { AdminDashboardData, AdminUserDetailData } from '../types/admin';
import type {
  BulkCreateSimPlayersRequest,
  CreateSimPlayerRequest,
  ServerPresenceData,
  SimPlayer,
  SimPlayersAdminData,
  UpdateSimPlayerRequest,
} from '../types/simPlayers';

const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;

const MACHINE_PRESETS: string[][] = [
  ['Spark-V1'],
  ['Andromeda-V0'],
  ['Nebula-V1'],
  ['Spark-V2', 'Andromeda-V0'],
  ['TitanGrid-V1'],
];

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

function pickPreset(): string[] {
  return MACHINE_PRESETS[Math.floor(Math.random() * MACHINE_PRESETS.length)].filter(
    (t) => MACHINE_CONFIGS[t]
  );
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
  const types = sim.machineTypes.filter((t) => MACHINE_CONFIGS[t]);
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
      production: cfg.production,
      lastClaim: now - REWARD_CYCLE_MS * 0.4,
      lastEnergyPaid: now,
      disasterPaused: false,
      profitMultiplier: 1,
    };
  });
  const totalProduction = asics.reduce((s, a) => s + a.production, 0);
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

function isNicknameTaken(lower: string, excludeId?: string): boolean {
  ensureDevGame();
  const user = getDevUserSnapshot();
  if ((user.nickname ?? '').toLowerCase() === lower) return true;
  return devSimPlayers.some((p) => p.nicknameLower === lower && p.id !== excludeId);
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
  const machineTypes = (req.machineTypes?.length ? req.machineTypes : pickPreset()).filter(
    (t) => MACHINE_CONFIGS[t]
  );
  if (!machineTypes.length) return { ok: false, error: 'No valid machines' };
  const now = Date.now();
  const player: SimPlayer = {
    id: `sim-dev-${now}-${Math.random().toString(36).slice(2, 7)}`,
    nickname,
    nicknameLower: nickname.toLowerCase(),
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

export function bulkCreateDevSimPlayers(
  req: BulkCreateSimPlayersRequest
): { ok: boolean; data?: SimPlayer[]; error?: string } {
  seedDevSimPlayers();
  const count = Math.min(100, Math.max(1, Math.floor(req.count || 1)));
  const created: SimPlayer[] = [];
  const servers = GAME_SERVERS.map((s) => s.id);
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
    const result = createDevSimPlayer({
      nickname,
      serverId: req.serverId ?? servers[Math.floor(Math.random() * servers.length)],
      machineTypes: pickPreset(),
      enabled: true,
    });
    if (result.ok && result.data) created.push(result.data);
  }
  return { ok: true, data: created };
}

export function getDevAdminDashboard(search?: string): AdminDashboardData {
  ensureDevGame();
  const user = getDevUserSnapshot();
  const farm = getDevFarmSnapshot();
  const active = farm.asics.filter((a) => a.status === 'active').length;

  const summary = {
    uid: user.uid,
    email: user.email,
    nickname: user.nickname ?? null,
    balance: user.balance,
    coupons: user.coupons,
    hasRecharged: user.hasRecharged,
    metaBot: {
      active: (user.metaBotExpiresAt ?? 0) > Date.now(),
      enabled: user.metaBotEnabled !== false,
      running:
        (user.metaBotExpiresAt ?? 0) > Date.now() && user.metaBotEnabled !== false,
      expiresAt: user.metaBotExpiresAt ?? null,
    },
    farmExtraSlots: user.farmExtraSlots ?? 0,
    machineCount: farm.asics.length,
    blocked: user.blocked === true,
    blockedAt: user.blockedAt ?? null,
    createdAt: user.createdAt,
  };

  const users = [summary];
  const filtered =
    search && search.trim()
      ? users.filter(
          (u) =>
            u.email.toLowerCase().includes(search.toLowerCase()) ||
            u.uid.includes(search) ||
            (u.nickname ?? '').toLowerCase().includes(search.toLowerCase())
        )
      : users;

  return {
    users: filtered,
    page: 1,
    pageSize: 20,
    hasMore: false,
    aggregates: {
      totalUsers: 1,
      totalMcmInCirculation: user.balance,
      activeMachines: active,
      custody: {
        availableUsd: 250,
        pendingUsd: 12.5,
        openWithdrawalsUsd: 0,
        mcmInCirculation: user.balance,
        coverageRatio: user.balance > 0 ? 250 / user.balance : 0,
        lowLiquidity: false,
        lines: [
          { currency: 'usdttrc20', amount: 200, pendingAmount: 10, usdEstimate: 200 },
          { currency: 'btc', amount: 0.0005, pendingAmount: 0, usdEstimate: 50 },
        ],
        mode: 'sandbox' as const,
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
  for (const asic of farm.asics) {
    if (asic.status in byStatus) byStatus[asic.status as keyof typeof byStatus] += 1;
    byType[asic.type] = (byType[asic.type] ?? 0) + 1;
  }

  return {
    user: {
      uid: user.uid,
      email: user.email,
      nickname: user.nickname ?? null,
      balance: user.balance,
      coupons: user.coupons,
      hasRecharged: user.hasRecharged,
      metaBot: {
        active: (user.metaBotExpiresAt ?? 0) > Date.now(),
        enabled: user.metaBotEnabled !== false,
        running:
          (user.metaBotExpiresAt ?? 0) > Date.now() && user.metaBotEnabled !== false,
        expiresAt: user.metaBotExpiresAt ?? null,
      },
      farmExtraSlots: user.farmExtraSlots ?? 0,
      machineCount: farm.asics.length,
      blocked: user.blocked === true,
      blockedAt: user.blockedAt ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      birthdate: user.birthdate,
      nationality: user.nationality,
      profileComplete: user.profileComplete,
    },
    farm: {
      uid: farm.uid,
      totalProduction: farm.totalProduction,
      totalEnergyCost: farm.totalEnergyCost,
      stats: {
        machineCount: farm.asics.length,
        ...byStatus,
        totalProduction: farm.totalProduction,
        totalEnergyCost: farm.totalEnergyCost,
        asicsByType: byType,
      },
      asics: farm.asics.map((a) => ({
        id: a.id,
        type: a.type,
        status: a.status,
        production: a.production,
        energyCost: a.energyCost,
      })),
    },
    recentDeposits: [],
    recentWithdrawals: getDevWithdrawalHistorySnapshot().slice(0, 10).map((w) => ({
      id: w.id,
      amountMcm: w.amountMcm,
      netMcm: w.netMcm,
      status: w.status,
      requestedAt: w.requestedAt,
    })),
    marketplaceListings: getDevMarketplaceSnapshot().length,
  };
}

export function setDevUserBlocked(
  uid: string,
  blocked: boolean
): { ok: boolean; error?: string } {
  return applyDevUserBlocked(uid, blocked);
}

export function devAdminAccessAllowed(): boolean {
  return DEV_ADMIN_ENABLED;
}

export const DEV_ADMIN_UID = DEV_PLAYER_UID;
export const DEV_ADMIN_EMAIL = DEV_PLAYER_EMAIL;
