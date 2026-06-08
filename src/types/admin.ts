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
  metaBot: AdminMetaBotStatus;
  farmExtraSlots: number;
  machineCount: number;
  blocked: boolean;
  blockedAt: number | null;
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
  mode: 'sandbox' | 'live';
  fetchedAt: number;
  error?: string;
  errorKey?: 'invalid_ip' | 'api_error';
  rejectedIp?: string;
}

export interface AdminAggregates {
  totalUsers: number;
  totalMcmInCirculation: number;
  activeMachines: number;
  custody?: AdminCustodyAlert;
}

export interface AdminDashboardData {
  users: AdminUserSummary[];
  page: number;
  pageSize: number;
  hasMore: boolean;
  aggregates?: AdminAggregates;
}

export interface AdminFarmStats {
  machineCount: number;
  active: number;
  offline: number;
  broken: number;
  maintenance: number;
  totalProduction: number;
  totalEnergyCost: number;
  asicsByType: Record<string, number>;
}

export interface AdminUserDetailData {
  user: AdminUserSummary & {
    birthdate?: string;
    nationality?: string;
    profileComplete?: boolean;
    referrerId?: string;
    updatedAt: number;
  };
  farm: {
    uid: string;
    totalProduction: number;
    totalEnergyCost: number;
    stats: AdminFarmStats;
    asics: Array<{
      id: string;
      type: string;
      status: string;
      production: number;
      energyCost: number;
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
  }>;
  marketplaceListings: number;
}
