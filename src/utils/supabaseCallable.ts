/**
 * Adaptador de Callable Functions → Edge Functions de Supabase.
 * Reemplaza httpsCallable(functions, 'nombre') con llamadas a las
 * Edge Functions de Supabase (kebab-case).
 */

import { supabase } from '../config/supabase';

const FUNCTIONS_BASE =
  import.meta.env.VITE_SUPABASE_FUNCTIONS_URL ||
  'https://hmtfrtxjybdygpciuzfs.functions.supabase.co';

/** Convierte camelCase a kebab-case: 'buyAsic' → 'buy-asic' */
function toKebab(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();
}

/** Mapeo especial para funciones cuyo nombre no coincide con kebab-case directo */
const FUNCTION_NAME_MAP: Record<string, string> = {
  deployMachineFromInventory: 'deploy-machine',
  storeMachineInInventory: 'store-machine',
  buyMarketplaceListing: 'buy-listing',
  cancelMarketplaceListing: 'cancel-listing',
  listAsicForSale: 'list-asic',
  getPublicFarmByNickname: 'get-public-farm',
  getServerLeaderboard: 'get-leaderboard',
  claimReferralProductionEarnings: 'claim-referral-production',
  respondFarmJobRequest: 'respond-farm-job',
  cancelFarmJob: 'cancel-farm-job',
  listFarmJobPlayers: 'list-farm-job-players',
  setWorkerAvailability: 'set-worker-availability',
  requestFarmJob: 'request-farm-job',
  getFarmJobsState: 'get-farm-jobs-state',
  purchaseFarmSlot: 'purchase-farm-slot',
  purchaseMetaBot: 'purchase-meta-bot',
  setMetaBotEnabled: 'set-meta-bot-enabled',
  buyShopExtra: 'buy-shop-extra',
  useStormShield: 'use-shield',
  useTornadoShield: 'use-shield',
  useBlizzardShield: 'use-shield',
  useSandstormShield: 'use-shield',
  buySurpriseBox: 'buy-surprise-box',
  openSurpriseBox: 'open-surprise-box',
  buyLootRouletteSpin: 'buy-loot-roulette',
  createCryptoDeposit: 'create-crypto-deposit',
  requestWithdrawal: 'request-withdrawal',
  linkReferralNickname: 'link-referral',
  getMyReferrals: 'get-my-referrals',
  claimReferralReward: 'claim-referral-reward',
  sendMcm: 'send-mcm',
  checkAdminAccess: 'check-admin-access',
  getAdminDashboard: 'get-admin-dashboard',
  getAdminCustodySnapshot: 'get-admin-custody-snapshot',
  adminRechargeMcm: 'admin-recharge-mcm',
  adminSetUserBalance: 'admin-set-user-balance',
  setUserAccessBlocked: 'admin-set-user-access',
  adminTriggerNaturalDisaster: 'admin-trigger-disaster',
  getWithdrawalsHistoryAdmin: 'get-withdrawals-history-admin',
  updateWithdrawalAdmin: 'update-withdrawal-admin',
  getSimPlayersAdmin: 'get-sim-players-admin',
  createSimPlayer: 'create-sim-player',
  deleteSimPlayer: 'delete-sim-player',
  updateSimPlayer: 'update-sim-player',
  bulkCreateSimPlayers: 'bulk-create-sim-players',
  bulkDeleteSimPlayers: 'bulk-delete-sim-players',
  translateSimPlayerNickname: 'translate-sim-player-nickname',
  getCryptoNews: 'get-crypto-news',
  getNftsNews: 'get-nfts-news',
  initializeUser: 'initialize-user',
  getCryptoPaymentConfig: 'get-crypto-payment-config',
};

export interface CallableResult<T = unknown> {
  data: T;
}

/** Crea una función callable que llama a una Edge Function de Supabase. */
export function supabaseCallable<T = unknown, R = unknown>(
  _functions: unknown,
  name: string
): (data?: T) => Promise<CallableResult<R>> {
  const fnName = FUNCTION_NAME_MAP[name] ?? toKebab(name);

  return async (data?: T): Promise<CallableResult<R>> => {
      // Esperar a que la sesión esté disponible (getSession lee la memoria del
      // cliente, que se restaura desde localStorage de forma asíncrona).
      let token = '';
      for (let attempt = 0; attempt < 8; attempt++) {
        const sessionRes = await supabase.auth.getSession();
        token = sessionRes.data.session?.access_token ?? '';
        if (token) break;
        await new Promise((resolve) => setTimeout(resolve, 150));
      }

    const res = await fetch(`${FUNCTIONS_BASE}/${fnName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data ?? {}),
    });

    const json = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      message?: string;
      error?: string;
      data?: R;
    };

    if (!res.ok) {
      const err = new Error(json.error || json.message || `Function ${fnName} failed (${res.status})`) as Error & {
        code?: string;
      };
      err.code = `functions/${fnName}-error`;
      throw err;
    }

    // Las Edge Functions devuelven { success, message, data }.
        // Se devuelve la respuesta completa para que los callers accedan a
        // res.data (contenido) y res.success (éxito).
        return { data: json as R };
  };
}
