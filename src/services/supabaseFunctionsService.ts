/**
 * Servicio de funciones de Supabase (Edge Functions).
 * Reemplaza cloudFunctionsService.ts (Firebase Callable Functions).
 *
 * Cada función se llama como POST a la URL de la Edge Function con el
 * token de sesión de Supabase en el header Authorization.
 */

import { supabase } from '../config/supabase';

const FUNCTIONS_BASE =
  import.meta.env.VITE_SUPABASE_FUNCTIONS_URL ||
  'https://hmtfrtxjybdygpciuzfs.functions.supabase.co';

interface FunctionResponse<T = unknown> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

async function callFunction<T = unknown>(
  name: string,
  payload: Record<string, unknown> = {}
): Promise<FunctionResponse<T>> {
  const { data: session } = await supabase.auth.getSession();
  const token = session?.access_token ?? '';

  const res = await fetch(`${FUNCTIONS_BASE}/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const json = (await res.json().catch(() => ({}))) as FunctionResponse<T>;
  if (!res.ok) {
    throw new Error(json.error || json.message || `Function ${name} failed (${res.status})`);
  }
  return json;
}

// ---------------------------------------------------------------------------
// Perfil
// ---------------------------------------------------------------------------

export const supabaseFunctionsService = {
  async initializeUser(): Promise<FunctionResponse> {
    return callFunction('initialize-user');
  },

  async getUserProfile(): Promise<FunctionResponse> {
    return callFunction('get-user-profile');
  },

  // -------------------------------------------------------------------------
  // Economía
  // -------------------------------------------------------------------------

  async buyAsic(machineType: string, referralCode?: string): Promise<FunctionResponse> {
    return callFunction('buy-asic', { machineType, referralCode });
  },

  async repairAsic(asicId: string): Promise<FunctionResponse> {
    return callFunction('repair-asic', { asicId });
  },

  async resumeMining(asicId: string): Promise<FunctionResponse> {
    return callFunction('resume-mining', { asicId });
  },

  async payEnergy(asicIds?: string[], useCoupons = true): Promise<FunctionResponse> {
    return callFunction('pay-energy', { asicIds, useCoupons });
  },

  async claimRewards(asicIds?: string[]): Promise<FunctionResponse> {
    return callFunction('claim-rewards', { asicIds });
  },

  async fuseMachines(machineType: string): Promise<FunctionResponse> {
    return callFunction('fuse-machines', { machineType });
  },

  async purchaseFarmSlot(): Promise<FunctionResponse> {
    return callFunction('purchase-farm-slot');
  },

  // -------------------------------------------------------------------------
  // Inventario
  // -------------------------------------------------------------------------

  async deployMachine(asicId: string): Promise<FunctionResponse> {
    return callFunction('deploy-machine', { asicId });
  },

  async storeMachine(asicId: string): Promise<FunctionResponse> {
    return callFunction('store-machine', { asicId });
  },

  async buySurpriseBox(line: string, quantity = 1): Promise<FunctionResponse> {
    return callFunction('buy-surprise-box', { line, quantity });
  },

  async openSurpriseBox(line: string): Promise<FunctionResponse> {
    return callFunction('open-surprise-box', { line });
  },

  async buyLootRouletteSpin(): Promise<FunctionResponse> {
    return callFunction('buy-loot-roulette');
  },

  // -------------------------------------------------------------------------
  // Pagos
  // -------------------------------------------------------------------------

  async createCryptoDeposit(asset: string, amountUsd: number): Promise<FunctionResponse> {
    return callFunction('create-crypto-deposit', { asset, amountUsd });
  },

  async requestWithdrawal(amountMcm: number, pin: string): Promise<FunctionResponse> {
    return callFunction('request-withdrawal', { amountMcm, pin });
  },

  // -------------------------------------------------------------------------
  // Social
  // -------------------------------------------------------------------------

  async linkReferralNickname(referralCode: string): Promise<FunctionResponse> {
    return callFunction('link-referral', { referralCode });
  },

  async getMyReferrals(): Promise<FunctionResponse> {
    return callFunction('get-my-referrals');
  },

  async claimReferralProduction(): Promise<FunctionResponse> {
    return callFunction('claim-referral-production');
  },

  async claimReferralReward(): Promise<FunctionResponse> {
    return callFunction('claim-referral-reward');
  },

  async sendMcm(recipient: string, amountMcm: number): Promise<FunctionResponse> {
    return callFunction('send-mcm', { recipient, amountMcm });
  },

  // -------------------------------------------------------------------------
  // Marketplace
  // -------------------------------------------------------------------------

  async listAsicForSale(asicId: string, askingPrice: number): Promise<FunctionResponse> {
    return callFunction('list-asic', { asicId, askingPrice });
  },

  async buyMarketplaceListing(listingId: string): Promise<FunctionResponse> {
    return callFunction('buy-listing', { listingId });
  },

  async cancelMarketplaceListing(listingId: string): Promise<FunctionResponse> {
    return callFunction('cancel-listing', { listingId });
  },

  // -------------------------------------------------------------------------
  // Shop
  // -------------------------------------------------------------------------

  async buyShopExtra(itemId: string): Promise<FunctionResponse> {
    return callFunction('buy-shop-extra', { itemId });
  },

  async useShield(itemId: string): Promise<FunctionResponse> {
    return callFunction('use-shield', { itemId });
  },

  // -------------------------------------------------------------------------
  // Meta Bot
  // -------------------------------------------------------------------------

  async purchaseMetaBot(permanent = false): Promise<FunctionResponse> {
    return callFunction('purchase-meta-bot', { permanent });
  },

  async setMetaBotEnabled(enabled: boolean): Promise<FunctionResponse> {
    return callFunction('set-meta-bot-enabled', { enabled });
  },

  // -------------------------------------------------------------------------
  // Farm Jobs
  // -------------------------------------------------------------------------

  async setWorkerAvailability(availableAsWorker: boolean): Promise<FunctionResponse> {
    return callFunction('set-worker-availability', { availableAsWorker });
  },

  async requestFarmJob(workerUid: string, feeMcm: number): Promise<FunctionResponse> {
    return callFunction('request-farm-job', { workerUid, feeMcm });
  },

  async respondFarmJobRequest(requestId: string, accept: boolean): Promise<FunctionResponse> {
    return callFunction('respond-farm-job', { requestId, accept });
  },

  async cancelFarmJob(requestId: string): Promise<FunctionResponse> {
    return callFunction('cancel-farm-job', { requestId });
  },

  async getFarmJobsState(): Promise<FunctionResponse> {
    return callFunction('get-farm-jobs-state');
  },

  // -------------------------------------------------------------------------
  // Admin
  // -------------------------------------------------------------------------

  async checkAdminAccess(): Promise<FunctionResponse<{ isAdmin: boolean }>> {
    return callFunction('check-admin-access');
  },

  async adminRechargeMcm(uid: string, amountMcm: number): Promise<FunctionResponse> {
    return callFunction('admin-recharge-mcm', { uid, amountMcm });
  },

  async adminSetUserBalance(uid: string, balance: number): Promise<FunctionResponse> {
    return callFunction('admin-set-user-balance', { uid, balance });
  },

  async adminSetUserAccess(uid: string, blocked: boolean, reason?: string): Promise<FunctionResponse> {
    return callFunction('admin-set-user-access', { uid, blocked, reason });
  },

  async getAdminDashboard(): Promise<FunctionResponse> {
    return callFunction('get-admin-dashboard');
  },

  async getAdminCustodySnapshot(): Promise<FunctionResponse> {
    return callFunction('get-admin-custody-snapshot');
  },

  async adminTriggerDisaster(type: string): Promise<FunctionResponse> {
    return callFunction('admin-trigger-disaster', { type });
  },

  async getWithdrawalsHistoryAdmin(limit = 50, status?: string): Promise<FunctionResponse> {
    return callFunction('get-withdrawals-history-admin', { limit, status });
  },

  async updateWithdrawalAdmin(withdrawalId: string, amountMcm: number, requestedAt: number): Promise<FunctionResponse> {
    return callFunction('update-withdrawal-admin', { withdrawalId, amountMcm, requestedAt });
  },

  // -------------------------------------------------------------------------
  // Sim Players
  // -------------------------------------------------------------------------

  async getSimPlayersAdmin(): Promise<FunctionResponse> {
    return callFunction('get-sim-players-admin');
  },

  async createSimPlayer(nickname: string, serverId = 'europe'): Promise<FunctionResponse> {
    return callFunction('create-sim-player', { nickname, serverId });
  },

  async deleteSimPlayer(uid: string): Promise<FunctionResponse> {
    return callFunction('delete-sim-player', { uid });
  },

  async updateSimPlayer(uid: string, patch: Record<string, unknown>): Promise<FunctionResponse> {
    return callFunction('update-sim-player', { uid, ...patch });
  },

  async bulkCreateSimPlayers(nicknames: string[], serverId = 'europe'): Promise<FunctionResponse> {
    return callFunction('bulk-create-sim-players', { nicknames, serverId });
  },

  async bulkDeleteSimPlayers(uids: string[]): Promise<FunctionResponse> {
    return callFunction('bulk-delete-sim-players', { uids });
  },

  // -------------------------------------------------------------------------
  // News
  // -------------------------------------------------------------------------

  async getCryptoNews(): Promise<FunctionResponse> {
    return callFunction('get-crypto-news');
  },

  async getNftsNews(): Promise<FunctionResponse> {
    return callFunction('get-nfts-news');
  },

  // -------------------------------------------------------------------------
  // Extras
  // -------------------------------------------------------------------------

  async getPublicFarm(nickname: string): Promise<FunctionResponse> {
    return callFunction('get-public-farm', { nickname });
  },

  async getLeaderboard(limit = 20, server = 'europe'): Promise<FunctionResponse> {
    return callFunction('get-leaderboard', { limit, server });
  },
};

export default supabaseFunctionsService;
