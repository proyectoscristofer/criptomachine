import type {
  FuseMachinesRequest,
  MachineType,
  TransactionResponse,
  CreateCryptoDepositRequest,
} from '../types';
import type { AdminDashboardData, AdminUserDetailData } from '../types/admin';
import type {
  BulkCreateSimPlayersRequest,
  CreateSimPlayerRequest,
  ServerPresenceData,
  SimPlayer,
  SimPlayersAdminData,
  UpdateSimPlayerRequest,
} from '../types/simPlayers';
import type { MachineLine } from '../config/machineLines';
import { isLocalSession } from '../config/devMode';
import { devGameApi } from '../dev/devGameStore';
import { ensureCallableAuth } from '../utils/callableAuth';
import i18n from '../i18n';

async function firebaseApi(): Promise<typeof devGameApi> {
  const { functions } = await import('../config/firebase');
  const { httpsCallable } = await import('firebase/functions');
  const { getCallableErrorMessage } = await import('../utils/functionErrors');

  const buyAsicFn = httpsCallable(functions, 'buyAsic');
  const repairAsicFn = httpsCallable(functions, 'repairAsic');
  const resumeMiningFn = httpsCallable(functions, 'resumeMining');
  const payEnergyFn = httpsCallable(functions, 'payEnergy');
  const claimRewardsFn = httpsCallable(functions, 'claimRewards');
  const initializeUserFn = httpsCallable(functions, 'initializeUser');
  const fuseMachinesFn = httpsCallable(functions, 'fuseMachines');
  const buySurpriseBoxFn = httpsCallable(functions, 'buySurpriseBox');
  const transferAsicFn = httpsCallable(functions, 'transferAsic');
  const completeUserProfileFn = httpsCallable(functions, 'completeUserProfile');
  const completeTutorialFn = httpsCallable(functions, 'completeTutorial');
  const listAsicForSaleFn = httpsCallable(functions, 'listAsicForSale');
  const sellAsicToSystemFn = httpsCallable(functions, 'sellAsicToSystem');
  const cancelMarketplaceListingFn = httpsCallable(functions, 'cancelMarketplaceListing');
  const buyMarketplaceListingFn = httpsCallable(functions, 'buyMarketplaceListing');
  const createCryptoDepositFn = httpsCallable(functions, 'createCryptoDeposit');
  const syncCryptoDepositFn = httpsCallable(functions, 'syncCryptoDeposit');
  const getCryptoPaymentConfigFn = httpsCallable(functions, 'getCryptoPaymentConfig');
  const requestWithdrawalFn = httpsCallable(functions, 'requestWithdrawal');
  const syncWithdrawalsFn = httpsCallable(functions, 'syncWithdrawals');
  const getWithdrawalConfigFn = httpsCallable(functions, 'getWithdrawalConfig');
  const setWithdrawalPayoutFn = httpsCallable(functions, 'setWithdrawalPayout');
  const claimReferralRewardFn = httpsCallable(functions, 'claimReferralReward');
  const purchaseMetaBotFn = httpsCallable(functions, 'purchaseMetaBot');
  const syncMetaBotFn = httpsCallable(functions, 'syncMetaBot');
  const setMetaBotEnabledFn = httpsCallable(functions, 'setMetaBotEnabled');
  const purchaseFarmSlotFn = httpsCallable(functions, 'purchaseFarmSlot');
  const checkAdminAccessFn = httpsCallable(functions, 'checkAdminAccess');
  const getAdminDashboardFn = httpsCallable(functions, 'getAdminDashboard');
  const getAdminUserDetailFn = httpsCallable(functions, 'getAdminUserDetail');
  const setUserAccessBlockedFn = httpsCallable(functions, 'setUserAccessBlocked');
  const adminRechargeMcmFn = httpsCallable(functions, 'adminRechargeMcm');
  const getPublicFarmByNicknameFn = httpsCallable(functions, 'getPublicFarmByNickname');
  const getSimPlayersAdminFn = httpsCallable(functions, 'getSimPlayersAdmin');
  const createSimPlayerFn = httpsCallable(functions, 'createSimPlayer');
  const updateSimPlayerFn = httpsCallable(functions, 'updateSimPlayer');
  const deleteSimPlayerFn = httpsCallable(functions, 'deleteSimPlayer');
  const bulkCreateSimPlayersFn = httpsCallable(functions, 'bulkCreateSimPlayers');
  const translateSimPlayerNicknameFn = httpsCallable(functions, 'translateSimPlayerNickname');
  const getServerPresenceFn = httpsCallable(functions, 'getServerPresence');

  async function call<T>(
    fn: (data: T) => Promise<{ data: TransactionResponse }>,
    data: T,
    fallback: string
  ): Promise<TransactionResponse> {
    try {
      await ensureCallableAuth();
      const result = await fn(data);
      return result.data;
    } catch (error: unknown) {
      return {
        success: false,
        message: fallback,
        error: getCallableErrorMessage(error, fallback),
      };
    }
  }

  return {
    initializeUser: async () => {
      try {
        await ensureCallableAuth();
        const result = await initializeUserFn();
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('errors.server.accountCreateFailed'),
          error: getCallableErrorMessage(error, i18n.t('errors.server.accountCreateFailed')),
        };
      }
    },
    buyAsic: (machineType, referralCode) =>
      call((d) => buyAsicFn(d), { machineType, referralCode }, i18n.t('errors.server.buyFailed')),
    repairAsic: (asicId) => call((d) => repairAsicFn(d), { asicId }, i18n.t('errors.server.repairFailed')),
    resumeMining: (asicId) =>
      call((d) => resumeMiningFn(d), { asicId }, i18n.t('errors.server.resumeFailed')),
    payEnergy: (asicIds, useCoupons) =>
      call((d) => payEnergyFn(d), { asicIds, useCoupons }, i18n.t('errors.server.payEnergyFailed')),
    claimRewards: (asicIds) =>
      call((d) => claimRewardsFn(d), { asicIds }, i18n.t('errors.server.claimFailed')),
    fuseMachines: (machineType) =>
      call((d) => fuseMachinesFn(d), { machineType }, i18n.t('errors.server.fuseFailed')),
    buySurpriseBox: (line, quantity) =>
      call((d) => buySurpriseBoxFn(d), { line, quantity }, i18n.t('errors.server.openBoxFailed')),
    purchaseMetaBot: () =>
      call((d) => purchaseMetaBotFn(d), {}, i18n.t('errors.server.metaBotPurchaseFailed')),
    syncMetaBot: () =>
      call((d) => syncMetaBotFn(d), {}, i18n.t('errors.server.metaBotSyncFailed')),
    setMetaBotEnabled: (enabled: boolean) =>
      call(
        (d) => setMetaBotEnabledFn(d),
        { enabled },
        i18n.t('errors.server.metaBotToggleFailed')
      ),
    purchaseFarmSlot: () =>
      call((d) => purchaseFarmSlotFn(d), {}, i18n.t('errors.server.farmSlotPurchaseFailed')),
    addDevMcm: async () =>
      ({
        success: false,
        message: i18n.t('errors.server.notAvailable'),
        error: i18n.t('errors.server.localOnly'),
      }),
    withdrawDevMcm: (amount: number) =>
      call((d) => requestWithdrawalFn(d), { amountMcm: amount }, i18n.t('errors.server.withdrawRequestFailed')),
    requestWithdrawal: (amount: number) =>
      call((d) => requestWithdrawalFn(d), { amountMcm: amount }, i18n.t('errors.server.withdrawRequestFailed')),
    syncWithdrawals: () =>
      call((d) => syncWithdrawalsFn(d), {}, i18n.t('errors.server.syncWithdrawalsFailed')),
    getWithdrawalConfig: async () => {
      try {
        await ensureCallableAuth();
        const result = await getWithdrawalConfigFn();
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('errors.server.loadWithdrawConfigFailed'),
          error: getCallableErrorMessage(error, i18n.t('errors.server.loadWithdrawConfigFailed')),
        };
      }
    },
    setWithdrawalPayout: (network: string, address: string) =>
      call(
        (d) => setWithdrawalPayoutFn(d),
        { network, address },
        i18n.t('errors.server.saveWithdrawPayoutFailed')
      ),
    claimReferralReward: () =>
      call(
        (d) => claimReferralRewardFn(d),
        {},
        i18n.t('errors.server.claimReferralRewardFailed')
      ),
    advanceDevTime24h: async () =>
      ({
        success: false,
        message: i18n.t('errors.server.notAvailable'),
        error: i18n.t('errors.server.localOnly'),
      }),
    triggerDevDisaster: async () =>
      ({
        success: false,
        message: i18n.t('errors.server.notAvailable'),
        error: i18n.t('errors.server.localOnly'),
      }),
    clearDevDisaster: async () =>
      ({
        success: false,
        message: i18n.t('errors.server.notAvailable'),
        error: i18n.t('errors.server.localOnly'),
      }),
    resumeMining: (asicId: string) => devGameApi.resumeMining(asicId),
    listAsicForSale: (asicId, askingPrice) =>
      call(
        (d) => listAsicForSaleFn(d),
        { asicId, askingPrice },
        i18n.t('errors.server.listAsicFailed')
      ),
    sellAsicToSystem: (asicId) =>
      call((d) => sellAsicToSystemFn(d), { asicId }, i18n.t('errors.server.sellToSystemFailed')),
    cancelMarketplaceListing: (listingId) =>
      call(
        (d) => cancelMarketplaceListingFn(d),
        { listingId },
        i18n.t('errors.server.cancelListingFailed')
      ),
    buyMarketplaceListing: (listingId) =>
      call(
        (d) => buyMarketplaceListingFn(d),
        { listingId },
        i18n.t('errors.server.buyListingFailed')
      ),
    createCryptoDeposit: (payload: CreateCryptoDepositRequest) =>
      call(
        (d) => createCryptoDepositFn(d),
        payload,
        i18n.t('errors.server.createDepositFailed')
      ),
    syncCryptoDeposit: (depositId: string) =>
      call(
        (d) => syncCryptoDepositFn(d),
        { depositId },
        i18n.t('errors.server.verifyDepositFailed')
      ),
    getCryptoPaymentConfig: async () => {
      try {
        await ensureCallableAuth();
        const result = await getCryptoPaymentConfigFn();
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('errors.server.loadConfigFailed'),
          error: getCallableErrorMessage(error, i18n.t('errors.server.loadConfigFailed')),
        };
      }
    },
    transferAsic: (asicId, recipientEmail) =>
      call(
        (d) => transferAsicFn(d),
        { asicId, recipientEmail },
        i18n.t('errors.server.transferFailed')
      ),
    completeUserProfile: (payload: {
      nickname: string;
      birthdate: string;
      nationality: string;
    }) =>
      call(
        (d) => completeUserProfileFn(d),
        payload,
        i18n.t('onboarding.profile.saveFailed')
      ),
    completeTutorial: async () => {
      try {
        await ensureCallableAuth();
        const result = await completeTutorialFn();
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('errors.server.completeTutorialFailed'),
          error: getCallableErrorMessage(error, i18n.t('errors.server.completeTutorialFailed')),
        };
      }
    },
    checkAdminAccess: async () => {
      try {
        await ensureCallableAuth();
        const result = await checkAdminAccessFn();
        return result.data as TransactionResponse & { data?: { isAdmin: boolean } };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.errors.checkFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.errors.checkFailed')),
        };
      }
    },
    getAdminDashboard: async (payload: {
      page?: number;
      pageSize?: number;
      search?: string;
      includeAggregates?: boolean;
    }) => {
      try {
        await ensureCallableAuth();
        const result = await getAdminDashboardFn(payload);
        return result.data as TransactionResponse & { data?: AdminDashboardData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.errors.loadFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.errors.loadFailed')),
        };
      }
    },
    getAdminUserDetail: async (uid: string) => {
      try {
        await ensureCallableAuth();
        const result = await getAdminUserDetailFn({ uid });
        return result.data as TransactionResponse & { data?: AdminUserDetailData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.errors.detailFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.errors.detailFailed')),
        };
      }
    },
    setUserAccessBlocked: async (uid: string, blocked: boolean) => {
      try {
        await ensureCallableAuth();
        const result = await setUserAccessBlockedFn({ uid, blocked });
        return result.data as TransactionResponse & { data?: { uid: string; blocked: boolean } };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.errors.blockFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.errors.blockFailed')),
        };
      }
    },
    adminRechargeMcm: async (uid: string, amount: number, note?: string) => {
      try {
        await ensureCallableAuth();
        const result = await adminRechargeMcmFn({ uid, amount, note });
        return result.data as TransactionResponse & {
          data?: { uid: string; amount: number; newBalance: number };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.errors.rechargeFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.errors.rechargeFailed')),
        };
      }
    },
    getPublicFarmByNickname: async (nickname: string) => {
      try {
        await ensureCallableAuth();
        const result = await getPublicFarmByNicknameFn({ nickname });
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('farm.visit.notFound'),
          error: getCallableErrorMessage(error, i18n.t('farm.visit.notFound')),
        };
      }
    },
    getSimPlayersAdmin: async () => {
      try {
        await ensureCallableAuth();
        const result = await getSimPlayersAdminFn();
        return result.data as TransactionResponse & { data?: SimPlayersAdminData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.simPlayers.errors.loadFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.simPlayers.errors.loadFailed')),
        };
      }
    },
    createSimPlayer: async (payload: CreateSimPlayerRequest) => {
      try {
        await ensureCallableAuth();
        const result = await createSimPlayerFn(payload);
        return result.data as TransactionResponse & { data?: SimPlayer };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.simPlayers.errors.createFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.simPlayers.errors.createFailed')),
        };
      }
    },
    updateSimPlayer: async (payload: UpdateSimPlayerRequest) => {
      try {
        await ensureCallableAuth();
        const result = await updateSimPlayerFn(payload);
        return result.data as TransactionResponse & { data?: SimPlayer };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.simPlayers.errors.updateFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.simPlayers.errors.updateFailed')),
        };
      }
    },
    deleteSimPlayer: async (id: string) => {
      try {
        await ensureCallableAuth();
        const result = await deleteSimPlayerFn({ id });
        return result.data as TransactionResponse & { data?: { id: string } };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.simPlayers.errors.deleteFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.simPlayers.errors.deleteFailed')),
        };
      }
    },
    bulkCreateSimPlayers: async (payload: BulkCreateSimPlayersRequest) => {
      try {
        await ensureCallableAuth();
        const result = await bulkCreateSimPlayersFn(payload);
        return result.data as TransactionResponse & {
          data?: { created: SimPlayer[]; count: number };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.simPlayers.errors.bulkFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.simPlayers.errors.bulkFailed')),
        };
      }
    },
    translateSimPlayerNickname: async (text: string, target: string) => {
      try {
        await ensureCallableAuth();
        const result = await translateSimPlayerNicknameFn({ text, target });
        return result.data as TransactionResponse & { data?: { nickname: string } };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.simPlayers.errors.translateFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.simPlayers.errors.translateFailed')),
        };
      }
    },
    getServerPresence: async () => {
      try {
        const result = await getServerPresenceFn();
        return result.data as TransactionResponse & { data?: ServerPresenceData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.simPlayers.errors.presenceFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.simPlayers.errors.presenceFailed')),
        };
      }
    },
  };
}

let apiPromise: Promise<typeof devGameApi> | null = null;

export function resetCloudFunctionsApi(): void {
  apiPromise = null;
}

function getApi(): Promise<typeof devGameApi> {
  if (isLocalSession()) {
    return Promise.resolve(devGameApi);
  }
  if (!apiPromise) {
    apiPromise = firebaseApi();
  }
  return apiPromise;
}

export const cloudFunctionsService = {
  initializeUser: () => getApi().then((api) => api.initializeUser()),
  buyAsic: (machineType: MachineType, referralCode?: string) =>
    getApi().then((api) => api.buyAsic(machineType, referralCode)),
  repairAsic: (asicId: string) => getApi().then((api) => api.repairAsic(asicId)),
  payEnergy: (asicIds?: string[], useCoupons = true) =>
    getApi().then((api) => api.payEnergy(asicIds, useCoupons)),
  claimRewards: (asicIds?: string[]) => getApi().then((api) => api.claimRewards(asicIds)),
  fuseMachines: (machineType: FuseMachinesRequest['machineType']) =>
    getApi().then((api) => api.fuseMachines(machineType)),
  buySurpriseBox: (line: MachineLine, quantity?: number) =>
    getApi().then((api) => api.buySurpriseBox(line, quantity)),
  purchaseMetaBot: () => getApi().then((api) => api.purchaseMetaBot()),
  syncMetaBot: () => getApi().then((api) => api.syncMetaBot()),
  setMetaBotEnabled: (enabled: boolean) =>
    getApi().then((api) => api.setMetaBotEnabled(enabled)),
  purchaseFarmSlot: () => getApi().then((api) => api.purchaseFarmSlot()),
  addDevMcm: (amount: number) => getApi().then((api) => api.addDevMcm(amount)),
  withdrawDevMcm: (amount: number) => getApi().then((api) => api.withdrawDevMcm(amount)),
  requestWithdrawal: (amount: number) =>
    getApi().then((api) => api.requestWithdrawal(amount)),
  syncWithdrawals: () => getApi().then((api) => api.syncWithdrawals()),
  getWithdrawalConfig: () => getApi().then((api) => api.getWithdrawalConfig()),
  setWithdrawalPayout: (network: string, address: string) =>
    getApi().then((api) => api.setWithdrawalPayout(network, address)),
  claimReferralReward: () => getApi().then((api) => api.claimReferralReward()),
  advanceDevTime24h: () => getApi().then((api) => api.advanceDevTime24h()),
  triggerDevDisaster: (type: import('../types').NaturalDisasterType) =>
    getApi().then((api) => api.triggerDevDisaster(type)),
  clearDevDisaster: () => getApi().then((api) => api.clearDevDisaster()),
  resumeMining: (asicId: string) => getApi().then((api) => api.resumeMining(asicId)),
  listAsicForSale: (asicId: string, askingPrice: number) =>
    getApi().then((api) => api.listAsicForSale(asicId, askingPrice)),
  sellAsicToSystem: (asicId: string) =>
    getApi().then((api) => api.sellAsicToSystem(asicId)),
  cancelMarketplaceListing: (listingId: string) =>
    getApi().then((api) => api.cancelMarketplaceListing(listingId)),
  buyMarketplaceListing: (listingId: string) =>
    getApi().then((api) => api.buyMarketplaceListing(listingId)),
  createCryptoDeposit: (payload: CreateCryptoDepositRequest) =>
    getApi().then((api) => api.createCryptoDeposit(payload)),
  syncCryptoDeposit: (depositId: string) =>
    getApi().then((api) => api.syncCryptoDeposit(depositId)),
  getCryptoPaymentConfig: () =>
    getApi().then((api) => api.getCryptoPaymentConfig()),
  transferAsic: (asicId: string, recipientEmail: string) =>
    getApi().then((api) => api.transferAsic(asicId, recipientEmail)),
  completeUserProfile: (payload: {
    nickname: string;
    birthdate: string;
    nationality: string;
  }) => getApi().then((api) => api.completeUserProfile(payload)),
  completeTutorial: () => getApi().then((api) => api.completeTutorial()),
  checkAdminAccess: () => getApi().then((api) => api.checkAdminAccess()),
  getAdminDashboard: (payload: {
    page?: number;
    pageSize?: number;
    search?: string;
    includeAggregates?: boolean;
  }) => getApi().then((api) => api.getAdminDashboard(payload)),
  getAdminUserDetail: (uid: string) =>
    getApi().then((api) => api.getAdminUserDetail(uid)),
  setUserAccessBlocked: (uid: string, blocked: boolean) =>
    getApi().then((api) => api.setUserAccessBlocked(uid, blocked)),
  adminRechargeMcm: (uid: string, amount: number, note?: string) =>
    getApi().then((api) => api.adminRechargeMcm(uid, amount, note)),
  getPublicFarmByNickname: (nickname: string) =>
    getApi().then((api) => api.getPublicFarmByNickname(nickname)),
  getSimPlayersAdmin: () => getApi().then((api) => api.getSimPlayersAdmin()),
  createSimPlayer: (payload: CreateSimPlayerRequest) =>
    getApi().then((api) => api.createSimPlayer(payload)),
  updateSimPlayer: (payload: UpdateSimPlayerRequest) =>
    getApi().then((api) => api.updateSimPlayer(payload)),
  deleteSimPlayer: (id: string) => getApi().then((api) => api.deleteSimPlayer(id)),
  bulkCreateSimPlayers: (payload: BulkCreateSimPlayersRequest) =>
    getApi().then((api) => api.bulkCreateSimPlayers(payload)),
  getServerPresence: () => getApi().then((api) => api.getServerPresence()),
};
