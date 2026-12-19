import type { AdminSharedWithdrawalWalletAccount } from './adminWithdrawalDuplicates';

export type AdminUserSortKey =
  | 'email'
  | 'balance'
  | 'totalDepositedMcm'
  | 'dailyProduction'
  | 'netDailyProduction'
  | 'machineCount'
  | 'referralCount'
  | 'referralProductionMcm';

export type AdminUserSortDirection = 'asc' | 'desc';

export interface AdminMetaBotStatus {
  active: boolean;
  enabled: boolean;
  running: boolean;
  expiresAt: number | null;
}

export interface AdminUserSummary {
  uid: string;
  email: string;
  nickname: string | null;
  balance: number;
  coupons: number;
  hasRecharged: boolean;
  /** Total MCM acreditado por depósitos crypto (credited=true) */
  totalDepositedMcm: number;
  metaBot: AdminMetaBotStatus;
  farmExtraSlots: number;
  machineCount: number;
  /** Producción bruta diaria de máquinas activas (MCM/d) */
  dailyProduction: number;
  /** Coste diario de energía de máquinas activas (MCM/d) */
  dailyEnergyCost: number;
  /** Producción neta diaria = dailyProduction − dailyEnergyCost */
  netDailyProduction: number;
  /** Usuarios que tienen a este jugador como referidor */
  referralCount: number;
  /** MCM acumulado por producción compartida de referidos (reclamado + pendiente) */
  referralProductionMcm: number;
  blocked: boolean;
  blockedAt: number | null;
  blockedReason: string | null;
  withdrawalsBlocked: boolean;
  withdrawalsBlockedAt: number | null;
  withdrawalsPayoutPaused: boolean;
  withdrawalsPayoutPausedAt: number | null;
  withdrawBypassNewAccountLock: boolean;
  withdrawBypassNewAccountLockAt: number | null;
  mcmTransferBypassAgeLock: boolean;
  mcmTransferBypassAgeLockAt: number | null;
  createdAt: number;
}

export interface AdminCustodyBalanceLine {
  currency: string;
  amount: number;
  pendingAmount: number;
  usdEstimate: number;
}

export interface AdminCustodyAlert {
  availableUsd: number;
  pendingUsd: number;
  openWithdrawalsUsd: number;
  mcmInCirculation: number;
  coverageRatio: number;
  lowLiquidity: boolean;
  lines: AdminCustodyBalanceLine[];
  provider: 'paykassa';
  fetchedAt: number;
  error?: string;
  errorKey?: 'api_error';
}

export interface AdminAggregates {
  totalUsers: number;
  totalMcmInCirculation: number;
  activeMachines: number;
  /** Producción bruta diaria de todas las granjas (MCM/d) */
  totalDailyProduction: number;
  /** Coste diario de energía de todas las granjas (MCM/d) */
  totalDailyEnergyCost: number;
  /** Producción neta diaria de la plataforma (MCM/d) */
  totalNetDailyProduction: number;
  /** Total MCM depositado y acreditado en la plataforma */
  totalDepositedMcm?: number;
  custody?: AdminCustodyAlert;
  payoutAutomation?: {
    configured: boolean;
    secretKey: boolean;
  };
}

export interface AdminDashboardData {
  users: AdminUserSummary[];
  page?: number;
  pageSize: number;
  hasMore: boolean;
  /** ID del último usuario de la página actual; enviar como cursorDocId para la siguiente. */
  nextCursorDocId?: string | null;
  /** true cuando la respuesta incluye todos los usuarios (p. ej. ordenación global). */
  allUsersLoaded?: boolean;
  aggregates?: AdminAggregates;
}

export interface AdminFarmStats {
  machineCount: number;
  /** Máquinas minando ahora (activas y sin pausa por desastre) */
  mining: number;
  active: number;
  offline: number;
  broken: number;
  maintenance: number;
  totalProduction: number;
  totalEnergyCost: number;
  netDailyProduction: number;
  asicsByType: Record<string, number>;
}

export interface AdminReferralMetrics {
  /** Usuarios registrados con el apodo/código de este referidor */
  referralCount: number;
  /** Referidos que completaron la primera compra (máquina) */
  qualifiedReferralCount: number;
  /** Total MCM depositado en la plataforma por todos sus referidos */
  referredDepositTotalMcm: number;
  /** MCM acumulado por producción compartida de referidos */
  referralProductionMcm: number;
}

export interface AdminUserDetailData {
  user: AdminUserSummary & {
    birthdate?: string;
    nationality?: string;
    profileComplete?: boolean;
    referrerId?: string;
    updatedAt: number;
    withdrawalAddress: string | null;
    withdrawalNetwork: string | null;
    hasWithdrawPin: boolean;
    withdrawPinSetAt: number | null;
    mcmTransferBypassAgeLock: boolean;
    mcmTransferBypassAgeLockAt: number | null;
  };
  farm: {
    uid: string;
    totalProduction: number;
    totalEnergyCost: number;
    netDailyProduction: number;
    stats: AdminFarmStats;
    asics: Array<{
      id: string;
      type: string;
      status: string;
      production: number;
      energyCost: number;
      mining?: boolean;
      netDailyProduction?: number;
    }>;
  } | null;
  recentDeposits: Array<{
    id: string;
    amountMcm: number;
    amountUsd: number;
    asset: string;
    paymentStatus: string;
    credited: boolean;
    createdAt: number;
  }>;
  recentWithdrawals: Array<{
    id: string;
    amountMcm: number;
    netMcm: number;
    status: string;
    requestedAt: number;
    payoutNetwork: string | null;
    payoutAddress: string | null;
  }>;
  marketplaceListings: number;
  referralMetrics?: AdminReferralMetrics;
  sharedWithdrawalWalletAccounts: AdminSharedWithdrawalWalletAccount[];
}
