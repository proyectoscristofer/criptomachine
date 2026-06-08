import { DEV_ADMIN_ENABLED } from '../config/admin';
import { DEV_PLAYER_EMAIL, DEV_PLAYER_UID } from '../config/devMode';
import {
  ensureDevGame,
  getDevFarmSnapshot,
  getDevMarketplaceSnapshot,
  getDevUserSnapshot,
  getDevWithdrawalHistorySnapshot,
  setDevUserBlocked as applyDevUserBlocked,
} from './devGameStore';
import type { AdminDashboardData, AdminUserDetailData } from '../types/admin';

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
