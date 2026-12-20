import type {
  FuseMachinesRequest,
  MachineType,
  NaturalDisasterType,
  ServerLeaderboardData,
  TransactionResponse,
  CreateCryptoDepositRequest,
  RegenerateCryptoDepositRequest,
  User,
} from '../types';
import type { AdminDashboardData, AdminUserDetailData } from '../types/admin';
import type {
  BulkCreateSimPlayersRequest,
  BulkDeleteSimPlayersRequest,
  CreateSimPlayerRequest,
  ServerPresenceData,
  SimPlayer,
  SimPlayersAdminData,
  UpdateSimPlayerRequest,
} from '../types/simPlayers';
import type {
  CreatorApplicationRecord,
  CreatorApplicationsAdminData,
  CreatorApplicationStatus,
} from '../types/creatorApplications';
import type { BugReportRecord, BugReportsAdminData, BugReportStatus } from '../types/bugReports';
import type {
  ReferralFirstPurchasePromoAdminData,
  ReferralFirstPurchasePromoUser,
} from '../types/referralFirstPurchasePromo';
import type { AdminLiquidityWithdrawalsData } from '../types/adminLiquidityWithdrawals';
import type { AdminWithdrawalsHistoryData } from '../types/adminWithdrawalsHistory';
import type {
  AdminClearNaturalDisasterResult,
  AdminNaturalDisasterData,
  AdminTriggerNaturalDisasterResult,
} from '../types/adminDisasters';
import type { AdminDuplicateWithdrawalWalletsData } from '../types/adminWithdrawalDuplicates';
import type {
  MachineTransferRequestRecord,
  MachineTransferRequestsAdminData,
  MachineTransferRequestStatus,
  MachineTransferReviewDecision,
} from '../types/machineTransferRequests';
import type { MachineLine } from '../config/machineLines';
import type { GameServerId } from '../config/gameServers';
import { isLocalSession } from '../config/devMode';
import { devGameApi } from '../dev/devGameStore';
import { ensureCallableAuth } from '../utils/callableAuth';
import i18n from '../i18n';

async function firebaseApi(): Promise<typeof devGameApi> {
  const { supabaseCallable } = await import('../utils/supabaseCallable');
  const { getCallableErrorMessage } = await import('../utils/functionErrors');

  const buyAsicFn = supabaseCallable(null, 'buyAsic');
  const repairAsicFn = supabaseCallable(null, 'repairAsic');
  const resumeMiningFn = supabaseCallable(null, 'resumeMining');
  const payEnergyFn = supabaseCallable(null, 'payEnergy');
  const claimRewardsFn = supabaseCallable(null, 'claimRewards');
  const initializeUserFn = supabaseCallable(null, 'initializeUser');
  const fuseMachinesFn = supabaseCallable(null, 'fuseMachines');
  const buySurpriseBoxFn = supabaseCallable(null, 'buySurpriseBox');
  const buyShopExtraFn = supabaseCallable(null, 'buyShopExtra');
  const useStormShieldFn = supabaseCallable(null, 'useStormShield');
  const useTornadoShieldFn = supabaseCallable(null, 'useTornadoShield');
  const useBlizzardShieldFn = supabaseCallable(null, 'useBlizzardShield');
  const useSandstormShieldFn = supabaseCallable(null, 'useSandstormShield');
  const openSurpriseBoxFn = supabaseCallable(null, 'openSurpriseBox');
  const deployMachineFromInventoryFn = supabaseCallable(null, 'deployMachineFromInventory');
  const storeMachineInInventoryFn = supabaseCallable(null, 'storeMachineInInventory');
  const buyLootRouletteSpinFn = supabaseCallable(null, 'buyLootRouletteSpin');
  const transferAsicFn = supabaseCallable(null, 'transferAsic');
  const sendMcmFn = supabaseCallable(null, 'sendMcm');
  const completeUserProfileFn = supabaseCallable(null, 'completeUserProfile');
  const completeTutorialFn = supabaseCallable(null, 'completeTutorial');
  const listAsicForSaleFn = supabaseCallable(null, 'listAsicForSale');
  const sellAsicToSystemFn = supabaseCallable(null, 'sellAsicToSystem');
  const cancelMarketplaceListingFn = supabaseCallable(null, 'cancelMarketplaceListing');
  const buyMarketplaceListingFn = supabaseCallable(null, 'buyMarketplaceListing');
  const createCryptoDepositFn = supabaseCallable(null, 'createCryptoDeposit');
  const regenerateCryptoDepositFn = supabaseCallable(null, 'regenerateCryptoDeposit');
  const syncCryptoDepositFn = supabaseCallable(null, 'syncCryptoDeposit');
  const getCryptoPaymentConfigFn = supabaseCallable(null, 'getCryptoPaymentConfig');
  const requestWithdrawalFn = supabaseCallable(null, 'requestWithdrawal');
  const setupWithdrawPinFn = supabaseCallable(null, 'setupWithdrawPin');
  const syncWithdrawalsFn = supabaseCallable(null, 'syncWithdrawals');
  const getWithdrawalConfigFn = supabaseCallable(null, 'getWithdrawalConfig');
  const setWithdrawalPayoutFn = supabaseCallable(null, 'setWithdrawalPayout');
  const claimReferralRewardFn = supabaseCallable(null, 'claimReferralReward');
  const linkReferralNicknameFn = supabaseCallable(null, 'linkReferralNickname');
  const getMyReferralsFn = supabaseCallable(null, 'getMyReferrals');
  const claimReferralProductionEarningsFn = supabaseCallable(null,
    'claimReferralProductionEarnings'
  );
  const purchaseMetaBotFn = supabaseCallable(null, 'purchaseMetaBot');
  const syncMetaBotFn = supabaseCallable(null, 'syncMetaBot');
  const setMetaBotEnabledFn = supabaseCallable(null, 'setMetaBotEnabled');
  const setWorkerAvailabilityFn = supabaseCallable(null, 'setWorkerAvailability');
  const listFarmJobPlayersFn = supabaseCallable(null, 'listFarmJobPlayers');
  const requestFarmJobFn = supabaseCallable(null, 'requestFarmJob');
  const respondFarmJobRequestFn = supabaseCallable(null, 'respondFarmJobRequest');
  const cancelFarmJobFn = supabaseCallable(null, 'cancelFarmJob');
  const getFarmJobsStateFn = supabaseCallable(null, 'getFarmJobsState');
  const runFarmJobTurnFn = supabaseCallable(null, 'runFarmJobTurn');
  const runFarmJobActionFn = supabaseCallable(null, 'runFarmJobAction');
  const registerFcmTokenFn = supabaseCallable(null, 'registerFcmToken');
  const purchaseFarmSlotFn = supabaseCallable(null, 'purchaseFarmSlot');
  const checkAdminAccessFn = supabaseCallable(null, 'checkAdminAccess');
  const getAdminDashboardFn = supabaseCallable(null, 'getAdminDashboard');
  const getAdminCustodySnapshotFn = supabaseCallable(null, 'getAdminCustodySnapshot');
  const getAdminUserDetailFn = supabaseCallable(null, 'getAdminUserDetail');
  const setUserAccessBlockedFn = supabaseCallable(null, 'setUserAccessBlocked');
  const setUserWithdrawalAccessFn = supabaseCallable(null, 'setUserWithdrawalAccess');
  const setUserMcmTransferAccessFn = supabaseCallable(null, 'setUserMcmTransferAccess');
  const adminRechargeMcmFn = supabaseCallable(null, 'adminRechargeMcm');
  const adminSetUserBalanceFn = supabaseCallable(null, 'adminSetUserBalance');
  const adminAdjustUserCouponsFn = supabaseCallable(null, 'adminAdjustUserCoupons');
  const adminSimulateTelegramDepositFn = supabaseCallable(null, 'adminSimulateTelegramDeposit');
  const adminSimulateTelegramWithdrawalFn = supabaseCallable(null,
    'adminSimulateTelegramWithdrawal'
  );
  const getPublicFarmByNicknameFn = supabaseCallable(null, 'getPublicFarmByNickname');
  const getSimPlayersAdminFn = supabaseCallable(null, 'getSimPlayersAdmin');
  const createSimPlayerFn = supabaseCallable(null, 'createSimPlayer');
  const updateSimPlayerFn = supabaseCallable(null, 'updateSimPlayer');
  const deleteSimPlayerFn = supabaseCallable(null, 'deleteSimPlayer');
  const bulkDeleteSimPlayersFn = supabaseCallable(null, 'bulkDeleteSimPlayers');
  const bulkCreateSimPlayersFn = supabaseCallable(null, 'bulkCreateSimPlayers');
  const translateSimPlayerNicknameFn = supabaseCallable(null, 'translateSimPlayerNickname');
  const getServerPresenceFn = supabaseCallable(null, 'getServerPresence');
  const getServerLeaderboardFn = supabaseCallable(null, 'getServerLeaderboard');
  const syncGameServerFn = supabaseCallable(null, 'syncGameServer');
  const getCreatorApplicationsAdminFn = supabaseCallable(null, 'getCreatorApplicationsAdmin');
  const updateCreatorApplicationStatusFn = supabaseCallable(null,
    'updateCreatorApplicationStatus'
  );
  const checkReferralFirstPurchasePromoFn = supabaseCallable(null,
    'checkReferralFirstPurchasePromo'
  );
  const getReferralFirstPurchasePromoAdminFn = supabaseCallable(null,
    'getReferralFirstPurchasePromoAdmin'
  );
  const addReferralFirstPurchasePromoUserFn = supabaseCallable(null,
    'addReferralFirstPurchasePromoUser'
  );
  const removeReferralFirstPurchasePromoUserFn = supabaseCallable(null,
    'removeReferralFirstPurchasePromoUser'
  );
  const submitBugReportFn = supabaseCallable(null, 'submitBugReport');
  const getBugReportsAdminFn = supabaseCallable(null, 'getBugReportsAdmin');
  const updateBugReportStatusFn = supabaseCallable(null, 'updateBugReportStatus');
  const getLiquidityDeferredWithdrawalsAdminFn = supabaseCallable(null,
    'getLiquidityDeferredWithdrawalsAdmin'
  );
  const cancelLiquidityDeferredWithdrawalAdminFn = supabaseCallable(null,
    'cancelLiquidityDeferredWithdrawalAdmin'
  );
  const setLiquidityWithdrawalSystemPauseAdminFn = supabaseCallable(null,
    'setLiquidityWithdrawalSystemPauseAdmin'
  );
  const getNaturalDisasterAdminFn = supabaseCallable(null, 'getNaturalDisasterAdmin');
  const adminTriggerNaturalDisasterFn = supabaseCallable(null, 'adminTriggerNaturalDisaster');
  const adminClearNaturalDisasterFn = supabaseCallable(null, 'adminClearNaturalDisaster');
  const adminSetUserWithdrawPinFn = supabaseCallable(null, 'adminSetUserWithdrawPin');
  const adminResetUserWithdrawPinFn = supabaseCallable(null, 'adminResetUserWithdrawPin');
  const adminSetUserWithdrawalPayoutFn = supabaseCallable(null, 'adminSetUserWithdrawalPayout');
  const getDuplicateWithdrawalWalletsAdminFn = supabaseCallable(null,
    'getDuplicateWithdrawalWalletsAdmin'
  );
  const getWithdrawalsHistoryAdminFn = supabaseCallable(null, 'getWithdrawalsHistoryAdmin');
  const updateWithdrawalAdminFn = supabaseCallable(null, 'updateWithdrawalAdmin');
  const getMachineTransferRequestsAdminFn = supabaseCallable(null,
    'getMachineTransferRequestsAdmin'
  );
  const reviewMachineTransferAdminFn = supabaseCallable(null, 'reviewMachineTransferAdmin');

  async function call<T>(
    fn: (data: T) => Promise<{ data: unknown }>,
    data: T,
    fallback: string
  ): Promise<TransactionResponse> {
    try {
      await ensureCallableAuth();
      const result = await fn(data);
      return result.data as TransactionResponse;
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
      call((d) => buySurpriseBoxFn(d), { line, quantity }, i18n.t('errors.server.buyBoxFailed')),
    buyShopExtra: (itemId: import('../config/shopExtrasCatalog').ShopExtraId) =>
      call((d) => buyShopExtraFn(d), { itemId }, i18n.t('errors.server.buyExtraFailed')),
    useStormShield: () =>
      call((d) => useStormShieldFn(d), {}, i18n.t('errors.server.useStormShieldFailed')),
    useTornadoShield: () =>
      call((d) => useTornadoShieldFn(d), {}, i18n.t('errors.server.useTornadoShieldFailed')),
    useBlizzardShield: () =>
      call((d) => useBlizzardShieldFn(d), {}, i18n.t('errors.server.useBlizzardShieldFailed')),
    useSandstormShield: () =>
      call((d) => useSandstormShieldFn(d), {}, i18n.t('errors.server.useSandstormShieldFailed')),
    openSurpriseBox: (line, quantity) =>
      call((d) => openSurpriseBoxFn(d), { line, quantity }, i18n.t('errors.server.openBoxFailed')),
    deployMachineFromInventory: (asicId: string) =>
      call(
        (d) => deployMachineFromInventoryFn(d),
        { asicId },
        i18n.t('inventory.errors.deployFailed')
      ),
    storeMachineInInventory: (asicId: string) =>
      call(
        (d) => storeMachineInInventoryFn(d),
        { asicId },
        i18n.t('inventory.errors.storeFailed')
      ),
    buyLootRouletteSpin: (tierId: string) =>
      call(
        (d) => buyLootRouletteSpinFn(d),
        { tierId },
        i18n.t('errors.server.lootSpinFailed')
      ),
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
    setWorkerAvailability: (availableAsWorker: boolean) =>
      call(
        (d) => setWorkerAvailabilityFn(d),
        { availableAsWorker },
        i18n.t('errors.server.farmJobAvailabilityFailed')
      ),
    listFarmJobPlayers: async (serverId: string, search?: string) => {
      try {
        await ensureCallableAuth();
        const result = await listFarmJobPlayersFn({ serverId, search });
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('errors.server.farmJobListFailed'),
          error: getCallableErrorMessage(error, i18n.t('errors.server.farmJobListFailed')),
        };
      }
    },
    requestFarmJob: (workerUid: string, feeMcm: number) =>
      call(
        (d) => requestFarmJobFn(d),
        { workerUid, feeMcm },
        i18n.t('errors.server.farmJobRequestFailed')
      ),
    respondFarmJobRequest: (requestId: string, accept: boolean) =>
      call(
        (d) => respondFarmJobRequestFn(d),
        { requestId, accept },
        i18n.t('errors.server.farmJobRespondFailed')
      ),
    cancelFarmJob: (ownerUid?: string) =>
      call(
        (d) => cancelFarmJobFn(d),
        ownerUid ? { ownerUid } : {},
        i18n.t('errors.server.farmJobCancelFailed')
      ),
    getFarmJobsState: async () => {
      try {
        await ensureCallableAuth();
        const result = await getFarmJobsStateFn();
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('errors.server.farmJobStateFailed'),
          error: getCallableErrorMessage(error, i18n.t('errors.server.farmJobStateFailed')),
        };
      }
    },
    runFarmJobTurn: (ownerUid: string) =>
      call(
        (d) => runFarmJobTurnFn(d),
        { ownerUid },
        i18n.t('errors.server.farmJobTurnFailed')
      ),
    runFarmJobAction: (ownerUid: string, action: 'energy' | 'claim' | 'repair') =>
      call(
        (d) => runFarmJobActionFn(d),
        { ownerUid, action },
        i18n.t('errors.server.farmJobTurnFailed')
      ),
    registerFcmToken: (token: string) =>
      call(
        (d) => registerFcmTokenFn(d),
        { token },
        i18n.t('errors.server.fcmTokenFailed')
      ),
    purchaseFarmSlot: () =>
      call((d) => purchaseFarmSlotFn(d), {}, i18n.t('errors.server.farmSlotPurchaseFailed')),
    addDevMcm: async (_amount: number) =>
      ({
        success: false,
        message: i18n.t('errors.server.notAvailable'),
        error: i18n.t('errors.server.localOnly'),
      }),
    withdrawDevMcm: (amount: number, pin: string) =>
      call(
        (d) => requestWithdrawalFn(d),
        { amountMcm: amount, pin },
        i18n.t('errors.server.withdrawRequestFailed')
      ),
    requestWithdrawal: (amount: number, pin: string) =>
      call(
        (d) => requestWithdrawalFn(d),
        { amountMcm: amount, pin },
        i18n.t('errors.server.withdrawRequestFailed')
      ),
    setupWithdrawPin: (pin: string) =>
      call(
        (d) => setupWithdrawPinFn(d),
        { pin },
        i18n.t('errors.server.setupWithdrawPinFailed')
      ),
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
    linkReferralNickname: (referralNickname: string) =>
      call(
        (d) => linkReferralNicknameFn(d),
        { referralNickname },
        i18n.t('errors.server.linkReferralFailed')
      ),
    getMyReferrals: async () => {
      try {
        await ensureCallableAuth();
        const result = await getMyReferralsFn();
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('errors.server.getMyReferralsFailed'),
          error: getCallableErrorMessage(error, i18n.t('errors.server.getMyReferralsFailed')),
        };
      }
    },
    claimReferralProductionEarnings: () =>
      call(
        (d) => claimReferralProductionEarningsFn(d),
        {},
        i18n.t('errors.server.claimReferralProductionFailed')
      ),
    simulateDevReferral: async () =>
      ({
        success: false,
        message: i18n.t('errors.server.notAvailable'),
        error: i18n.t('errors.server.localOnly'),
      }),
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
    activateDisasterCountermeasure: async () =>
      ({
        success: false,
        message: i18n.t('errors.server.notAvailable'),
        error: i18n.t('errors.server.localOnly'),
      }),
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
    regenerateCryptoDeposit: (payload: RegenerateCryptoDepositRequest) =>
      call(
        (d) => regenerateCryptoDepositFn(d),
        payload,
        i18n.t('errors.server.regenerateDepositFailed')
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
    sendMcm: (recipient, amountMcm) =>
      call(
        (d) => sendMcmFn(d),
        { recipient, amountMcm },
        i18n.t('errors.server.sendMcmFailed')
      ),
    completeUserProfile: (payload: {
      nickname: string;
      birthdate: string;
      nationality: string;
      registrationPassword?: string;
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
    markAreaTutorialSeen: async (areaId: string) => {
      try {
        const { resolveAuthUid } = await import('../utils/resolveAuthUid');
        const uid = await resolveAuthUid();
        const { supabaseDataService } = await import('./supabaseDataService');
        const user = await supabaseDataService.fetchUser(uid);
        if (user) {
          await supabaseDataService.upsertUser({
            ...user,
            tutorialAreasSeen: { ...(user.tutorialAreasSeen ?? {}), [areaId]: true },
            updatedAt: Date.now(),
          });
        } else {
          const now = Date.now();
          await supabaseDataService.upsertUser({
            uid,
            email: '',
            balance: 0,
            coupons: 0,
            hasRecharged: false,
            welcomeBonusClaimed: false,
            profileComplete: false,
            tutorialAreasSeen: { [areaId]: true },
            createdAt: now,
            updatedAt: now,
          } as User);
        }
        return { success: true, message: i18n.t('errors.server.tutorialSaved') };
      } catch (error: unknown) {
        const { getFirestoreErrorMessage } = await import('../utils/firestoreErrors');
        const message = getFirestoreErrorMessage(error, i18n.t('errors.server.completeTutorialFailed'));
        return { success: false, message, error: message };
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
      includeCustody?: boolean;
      includeActiveMachines?: boolean;
      cursorDocId?: string;
      aggregatesOnly?: boolean;
      loadAll?: boolean;
      sortBy?: import('../types/admin').AdminUserSortKey;
      sortDirection?: import('../types/admin').AdminUserSortDirection;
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
    getAdminCustodySnapshot: async (mcmInCirculation?: number) => {
      try {
        await ensureCallableAuth();
        const result = await getAdminCustodySnapshotFn(
          mcmInCirculation != null ? { mcmInCirculation } : {}
        );
        return result.data as TransactionResponse & {
          data?: { custody: import('../types/admin').AdminCustodyAlert };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.errors.custodyFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.errors.custodyFailed')),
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
    setUserAccessBlocked: async (uid: string, blocked: boolean, reason?: string) => {
      try {
        await ensureCallableAuth();
        const result = await setUserAccessBlockedFn({ uid, blocked, reason });
        return result.data as TransactionResponse & {
          data?: { uid: string; blocked: boolean; blockedReason?: string | null };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.errors.blockFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.errors.blockFailed')),
        };
      }
    },
    setUserWithdrawalAccess: async (
      uid: string,
      patch: {
        withdrawalsBlocked?: boolean;
        bypassNewAccountLock?: boolean;
        withdrawalsPayoutPaused?: boolean;
      }
    ) => {
      try {
        await ensureCallableAuth();
        const result = await setUserWithdrawalAccessFn({ uid, ...patch });
        return result.data as TransactionResponse & {
          data?: {
            uid: string;
            withdrawalsBlocked?: boolean;
            bypassNewAccountLock?: boolean;
            withdrawalsPayoutPaused?: boolean;
            syncedWithdrawals?: number;
          };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.errors.withdrawAccessFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.errors.withdrawAccessFailed')),
        };
      }
    },
    setUserMcmTransferAccess: async (uid: string, bypassAgeLock: boolean) => {
      try {
        await ensureCallableAuth();
        const result = await setUserMcmTransferAccessFn({ uid, bypassAgeLock });
        return result.data as TransactionResponse & {
          data?: { uid: string; bypassAgeLock: boolean };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.mcmTransfer.errors.updateFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.mcmTransfer.errors.updateFailed')),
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
    adminSetUserBalance: async (uid: string, balance: number, note?: string) => {
      try {
        await ensureCallableAuth();
        const result = await adminSetUserBalanceFn({ uid, balance, note });
        return result.data as TransactionResponse & {
          data?: {
            uid: string;
            previousBalance: number;
            newBalance: number;
            delta: number;
          };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.errors.setBalanceFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.errors.setBalanceFailed')),
        };
      }
    },
    adminAdjustUserCoupons: async (
      uid: string,
      mode: 'add' | 'set',
      amount: number,
      note?: string
    ) => {
      try {
        await ensureCallableAuth();
        const result = await adminAdjustUserCouponsFn({ uid, mode, amount, note });
        return result.data as TransactionResponse & {
          data?: {
            uid: string;
            previousCoupons: number;
            newCoupons: number;
            delta: number;
          };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.errors.adjustCouponsFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.errors.adjustCouponsFailed')),
        };
      }
    },
    adminSimulateTelegramDeposit: async (uid: string, amountMcm = 50) => {
      try {
        await ensureCallableAuth();
        const result = await adminSimulateTelegramDepositFn({ uid, amountMcm, amountUsd: amountMcm });
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.telegramSim.failed'),
          error: getCallableErrorMessage(error, i18n.t('admin.telegramSim.failed')),
        };
      }
    },
    adminSimulateTelegramWithdrawal: async (uid: string, amountMcm = 50) => {
      try {
        await ensureCallableAuth();
        const result = await adminSimulateTelegramWithdrawalFn({ uid, amountMcm });
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.telegramSim.failed'),
          error: getCallableErrorMessage(error, i18n.t('admin.telegramSim.failed')),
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
    getCreatorApplicationsAdmin: async () => {
      try {
        await ensureCallableAuth();
        const result = await getCreatorApplicationsAdminFn();
        return result.data as TransactionResponse & { data?: CreatorApplicationsAdminData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.creatorApplications.errors.loadFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.creatorApplications.errors.loadFailed')
          ),
        };
      }
    },
    updateCreatorApplicationStatus: async (
      applicationId: string,
      status: CreatorApplicationStatus
    ) => {
      try {
        await ensureCallableAuth();
        const result = await updateCreatorApplicationStatusFn({ applicationId, status });
        return result.data as TransactionResponse & { data?: CreatorApplicationRecord };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.creatorApplications.errors.updateFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.creatorApplications.errors.updateFailed')
          ),
        };
      }
    },
    checkReferralFirstPurchasePromo: async (referralNickname: string) => {
      try {
        const result = await checkReferralFirstPurchasePromoFn({ referralNickname });
        return result.data as TransactionResponse & { data?: { eligible: boolean } };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('errors.server.generic'),
          error: getCallableErrorMessage(error, i18n.t('errors.server.generic')),
        };
      }
    },
    getReferralFirstPurchasePromoAdmin: async () => {
      try {
        await ensureCallableAuth();
        const result = await getReferralFirstPurchasePromoAdminFn();
        return result.data as TransactionResponse & { data?: ReferralFirstPurchasePromoAdminData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.referralFirstPurchasePromo.errors.loadFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.referralFirstPurchasePromo.errors.loadFailed')
          ),
        };
      }
    },
    addReferralFirstPurchasePromoUser: async (nickname: string) => {
      try {
        await ensureCallableAuth();
        const result = await addReferralFirstPurchasePromoUserFn({ nickname });
        return result.data as TransactionResponse & { data?: ReferralFirstPurchasePromoUser };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.referralFirstPurchasePromo.errors.addFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.referralFirstPurchasePromo.errors.addFailed')
          ),
        };
      }
    },
    removeReferralFirstPurchasePromoUser: async (uid: string) => {
      try {
        await ensureCallableAuth();
        const result = await removeReferralFirstPurchasePromoUserFn({ uid });
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.referralFirstPurchasePromo.errors.removeFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.referralFirstPurchasePromo.errors.removeFailed')
          ),
        };
      }
    },
    getMachineTransferRequestsAdmin: async (status: MachineTransferRequestStatus | 'all' = 'pending') => {
      try {
        await ensureCallableAuth();
        const result = await getMachineTransferRequestsAdminFn({ status, limit: 100 });
        return result.data as TransactionResponse & { data?: MachineTransferRequestsAdminData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.machineTransfers.errors.loadFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.machineTransfers.errors.loadFailed')
          ),
        };
      }
    },
    reviewMachineTransferAdmin: async (
      requestId: string,
      decision: MachineTransferReviewDecision
    ) => {
      try {
        await ensureCallableAuth();
        const result = await reviewMachineTransferAdminFn({ requestId, decision });
        return result.data as TransactionResponse & { data?: MachineTransferRequestRecord };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.machineTransfers.errors.reviewFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.machineTransfers.errors.reviewFailed')
          ),
        };
      }
    },
    submitBugReport: async (payload: {
      description: string;
      telegram?: string;
      locale?: string;
      page?: string;
      userAgent?: string;
    }) => {
      try {
        const result = await submitBugReportFn(payload);
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('auth.bugReport.errors.submitFailed'),
          error: getCallableErrorMessage(error, i18n.t('auth.bugReport.errors.submitFailed')),
        };
      }
    },
    getBugReportsAdmin: async () => {
      try {
        await ensureCallableAuth();
        const result = await getBugReportsAdminFn();
        return result.data as TransactionResponse & { data?: BugReportsAdminData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.bugs.errors.loadFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.bugs.errors.loadFailed')),
        };
      }
    },
    updateBugReportStatus: async (reportId: string, status: BugReportStatus) => {
      try {
        await ensureCallableAuth();
        const result = await updateBugReportStatusFn({ reportId, status });
        return result.data as TransactionResponse & { data?: BugReportRecord };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.bugs.errors.updateFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.bugs.errors.updateFailed')),
        };
      }
    },
    getLiquidityDeferredWithdrawalsAdmin: async () => {
      try {
        await ensureCallableAuth();
        const result = await getLiquidityDeferredWithdrawalsAdminFn();
        return result.data as TransactionResponse & { data?: AdminLiquidityWithdrawalsData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.liquidityWithdrawals.errors.loadFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.liquidityWithdrawals.errors.loadFailed')
          ),
        };
      }
    },
    cancelLiquidityDeferredWithdrawalAdmin: async (withdrawalId: string) => {
      try {
        await ensureCallableAuth();
        const result = await cancelLiquidityDeferredWithdrawalAdminFn({ withdrawalId });
        return result.data as TransactionResponse & {
          data?: { withdrawalId: string; uid: string; amountMcm: number };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.liquidityWithdrawals.errors.cancelFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.liquidityWithdrawals.errors.cancelFailed')
          ),
        };
      }
    },
    setLiquidityWithdrawalSystemPauseAdmin: async (withdrawalId: string, paused: boolean) => {
      try {
        await ensureCallableAuth();
        const result = await setLiquidityWithdrawalSystemPauseAdminFn({ withdrawalId, paused });
        return result.data as TransactionResponse & {
          data?: { withdrawalId: string; paused: boolean };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t(
            paused
              ? 'admin.liquidityWithdrawals.errors.pauseFailed'
              : 'admin.liquidityWithdrawals.errors.resumeFailed'
          ),
          error: getCallableErrorMessage(
            error,
            i18n.t(
              paused
                ? 'admin.liquidityWithdrawals.errors.pauseFailed'
                : 'admin.liquidityWithdrawals.errors.resumeFailed'
            )
          ),
        };
      }
    },
    getWithdrawalsHistoryAdmin: async (limit = 120) => {
      try {
        await ensureCallableAuth();
        const result = await getWithdrawalsHistoryAdminFn({ limit });
        return result.data as TransactionResponse & { data?: AdminWithdrawalsHistoryData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.withdrawalsHistory.errors.loadFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.withdrawalsHistory.errors.loadFailed')
          ),
        };
      }
    },
    updateWithdrawalAdmin: async (
      withdrawalId: string,
      amountMcm: number,
      requestedAt: number
    ) => {
      try {
        await ensureCallableAuth();
        const result = await updateWithdrawalAdminFn({ withdrawalId, amountMcm, requestedAt });
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.withdrawalsHistory.errors.saveFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.withdrawalsHistory.errors.saveFailed')
          ),
        };
      }
    },
    getNaturalDisasterAdmin: async () => {
      try {
        await ensureCallableAuth();
        const result = await getNaturalDisasterAdminFn();
        return result.data as TransactionResponse & { data?: AdminNaturalDisasterData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.disasters.errors.loadFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.disasters.errors.loadFailed')),
        };
      }
    },
    adminTriggerNaturalDisaster: async (type: NaturalDisasterType) => {
      try {
        await ensureCallableAuth();
        const result = await adminTriggerNaturalDisasterFn({ type });
        return result.data as TransactionResponse & { data?: AdminTriggerNaturalDisasterResult };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.disasters.errors.triggerFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.disasters.errors.triggerFailed')),
        };
      }
    },
    adminClearNaturalDisaster: async () => {
      try {
        await ensureCallableAuth();
        const result = await adminClearNaturalDisasterFn();
        return result.data as TransactionResponse & { data?: AdminClearNaturalDisasterResult };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.disasters.errors.clearFailed'),
          error: getCallableErrorMessage(error, i18n.t('admin.disasters.errors.clearFailed')),
        };
      }
    },
    adminSetUserWithdrawPin: async (uid: string, pin: string) => {
      try {
        await ensureCallableAuth();
        const result = await adminSetUserWithdrawPinFn({ uid, pin });
        return result.data as TransactionResponse & {
          data?: { uid: string; hasWithdrawPin: boolean; withdrawPinSetAt: number };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.withdrawSecurity.errors.setPinFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.withdrawSecurity.errors.setPinFailed')
          ),
        };
      }
    },
    adminResetUserWithdrawPin: async (uid: string) => {
      try {
        await ensureCallableAuth();
        const result = await adminResetUserWithdrawPinFn({ uid });
        return result.data as TransactionResponse & {
          data?: { uid: string; hasWithdrawPin: boolean };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.withdrawSecurity.errors.resetPinFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.withdrawSecurity.errors.resetPinFailed')
          ),
        };
      }
    },
    adminSetUserWithdrawalPayout: async (uid: string, network: string, address: string) => {
      try {
        await ensureCallableAuth();
        const result = await adminSetUserWithdrawalPayoutFn({ uid, network, address });
        return result.data as TransactionResponse & {
          data?: { uid: string; network: string; address: string };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.withdrawSecurity.errors.setWalletFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.withdrawSecurity.errors.setWalletFailed')
          ),
        };
      }
    },
    getDuplicateWithdrawalWalletsAdmin: async () => {
      try {
        await ensureCallableAuth();
        const result = await getDuplicateWithdrawalWalletsAdminFn();
        return result.data as TransactionResponse & { data?: AdminDuplicateWithdrawalWalletsData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.withdrawDuplicates.errors.loadFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.withdrawDuplicates.errors.loadFailed')
          ),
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
    bulkDeleteSimPlayers: async (payload: BulkDeleteSimPlayersRequest) => {
      try {
        await ensureCallableAuth();
        const result = await bulkDeleteSimPlayersFn(payload);
        return result.data as TransactionResponse & {
          data?: { deleted: string[]; notFound: string[]; count: number };
        };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('admin.simPlayers.errors.bulkDeleteFailed'),
          error: getCallableErrorMessage(
            error,
            i18n.t('admin.simPlayers.errors.bulkDeleteFailed')
          ),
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
        const result = await translateSimPlayerNicknameFn({
          text,
          target,
          source: 'es',
        });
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
    getServerLeaderboard: async (serverId: GameServerId) => {
      try {
        await ensureCallableAuth();
        const result = await getServerLeaderboardFn({ serverId });
        return result.data as TransactionResponse & { data?: ServerLeaderboardData };
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('leaderboard.errors.loadFailed'),
          error: getCallableErrorMessage(error, i18n.t('leaderboard.errors.loadFailed')),
        };
      }
    },
    syncGameServer: async (serverId: GameServerId) => {
      try {
        await ensureCallableAuth();
        const result = await syncGameServerFn({ serverId });
        return result.data as TransactionResponse;
      } catch (error: unknown) {
        return {
          success: false,
          message: i18n.t('leaderboard.errors.syncFailed'),
          error: getCallableErrorMessage(error, i18n.t('leaderboard.errors.syncFailed')),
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
  buyShopExtra: (itemId: import('../config/shopExtrasCatalog').ShopExtraId) =>
    getApi().then((api) => api.buyShopExtra(itemId)),
  useStormShield: () => getApi().then((api) => api.useStormShield()),
  useTornadoShield: () => getApi().then((api) => api.useTornadoShield()),
  useBlizzardShield: () => getApi().then((api) => api.useBlizzardShield()),
  useSandstormShield: () => getApi().then((api) => api.useSandstormShield()),
  openSurpriseBox: (line: MachineLine, quantity?: number) =>
    getApi().then((api) => api.openSurpriseBox(line, quantity)),
  deployMachineFromInventory: (asicId: string) =>
    getApi().then((api) => api.deployMachineFromInventory(asicId)),
  storeMachineInInventory: (asicId: string) =>
    getApi().then((api) => api.storeMachineInInventory(asicId)),
  buyLootRouletteSpin: (tierId: string) =>
    getApi().then((api) => api.buyLootRouletteSpin(tierId)),
  purchaseMetaBot: () => getApi().then((api) => api.purchaseMetaBot()),
  syncMetaBot: () => getApi().then((api) => api.syncMetaBot()),
  setMetaBotEnabled: (enabled: boolean) =>
    getApi().then((api) => api.setMetaBotEnabled(enabled)),
  setWorkerAvailability: (availableAsWorker: boolean) =>
    getApi().then((api) => api.setWorkerAvailability(availableAsWorker)),
  listFarmJobPlayers: (serverId: string, search?: string) =>
    getApi().then((api) => api.listFarmJobPlayers(serverId, search)),
  requestFarmJob: (workerUid: string, feeMcm: number) =>
    getApi().then((api) => api.requestFarmJob(workerUid, feeMcm)),
  respondFarmJobRequest: (requestId: string, accept: boolean) =>
    getApi().then((api) => api.respondFarmJobRequest(requestId, accept)),
  cancelFarmJob: (ownerUid?: string) =>
    getApi().then((api) => api.cancelFarmJob(ownerUid)),
  getFarmJobsState: () => getApi().then((api) => api.getFarmJobsState()),
  runFarmJobTurn: (ownerUid: string) =>
    getApi().then((api) => api.runFarmJobTurn(ownerUid)),
  runFarmJobAction: (ownerUid: string, action: 'energy' | 'claim' | 'repair') =>
    getApi().then((api) => api.runFarmJobAction(ownerUid, action)),
  registerFcmToken: (token: string) =>
    getApi().then((api) => api.registerFcmToken(token)),
  purchaseFarmSlot: () => getApi().then((api) => api.purchaseFarmSlot()),
  addDevMcm: (amount: number) => getApi().then((api) => api.addDevMcm(amount)),
  withdrawDevMcm: (amount: number, pin: string) =>
    getApi().then((api) => api.withdrawDevMcm(amount, pin)),
  requestWithdrawal: (amount: number, pin: string) =>
    getApi().then((api) => api.requestWithdrawal(amount, pin)),
  setupWithdrawPin: (pin: string) => getApi().then((api) => api.setupWithdrawPin(pin)),
  syncWithdrawals: () => getApi().then((api) => api.syncWithdrawals()),
  getWithdrawalConfig: () => getApi().then((api) => api.getWithdrawalConfig()),
  setWithdrawalPayout: (network: string, address: string) =>
    getApi().then((api) => api.setWithdrawalPayout(network, address)),
  claimReferralReward: () => getApi().then((api) => api.claimReferralReward()),
  linkReferralNickname: (referralNickname: string) =>
    getApi().then((api) => api.linkReferralNickname(referralNickname)),
  getMyReferrals: () => getApi().then((api) => api.getMyReferrals()),
  claimReferralProductionEarnings: () =>
    getApi().then((api) => api.claimReferralProductionEarnings()),
  simulateDevReferral: () => getApi().then((api) => api.simulateDevReferral()),
  advanceDevTime24h: () => getApi().then((api) => api.advanceDevTime24h()),
  triggerDevDisaster: (type: import('../types').NaturalDisasterType) =>
    getApi().then((api) => api.triggerDevDisaster(type)),
  clearDevDisaster: () => getApi().then((api) => api.clearDevDisaster()),
  activateDisasterCountermeasure: (countermeasureId: import('../types').DisasterCountermeasureId) =>
    getApi().then((api) => api.activateDisasterCountermeasure(countermeasureId)),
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
  regenerateCryptoDeposit: (payload: RegenerateCryptoDepositRequest) =>
    getApi().then((api) => api.regenerateCryptoDeposit(payload)),
  syncCryptoDeposit: (depositId: string) =>
    getApi().then((api) => api.syncCryptoDeposit(depositId)),
  getCryptoPaymentConfig: () =>
    getApi().then((api) => api.getCryptoPaymentConfig()),
  transferAsic: (asicId: string, recipientEmail: string) =>
    getApi().then((api) => api.transferAsic(asicId, recipientEmail)),
  sendMcm: (recipient: string, amountMcm: number) =>
    getApi().then((api) => api.sendMcm(recipient, amountMcm)),
  completeUserProfile: (payload: {
    nickname: string;
    birthdate: string;
    nationality: string;
    registrationPassword?: string;
  }) => getApi().then((api) => api.completeUserProfile(payload)),
  completeTutorial: () => getApi().then((api) => api.completeTutorial()),
  checkAdminAccess: () => getApi().then((api) => api.checkAdminAccess()),
  getAdminDashboard: (payload: {
    page?: number;
    pageSize?: number;
    search?: string;
    includeAggregates?: boolean;
    includeCustody?: boolean;
    includeActiveMachines?: boolean;
    cursorDocId?: string;
    aggregatesOnly?: boolean;
    loadAll?: boolean;
    sortBy?: import('../types/admin').AdminUserSortKey;
    sortDirection?: import('../types/admin').AdminUserSortDirection;
  }) => getApi().then((api) => api.getAdminDashboard(payload)),
  getAdminCustodySnapshot: (mcmInCirculation?: number) =>
    getApi().then((api) => api.getAdminCustodySnapshot(mcmInCirculation)),
  getAdminUserDetail: (uid: string) =>
    getApi().then((api) => api.getAdminUserDetail(uid)),
  setUserAccessBlocked: (uid: string, blocked: boolean, reason?: string) =>
    getApi().then((api) => api.setUserAccessBlocked(uid, blocked, reason)),
  setUserWithdrawalAccess: (
    uid: string,
    patch: {
      withdrawalsBlocked?: boolean;
      bypassNewAccountLock?: boolean;
      withdrawalsPayoutPaused?: boolean;
    }
  ) => getApi().then((api) => api.setUserWithdrawalAccess(uid, patch)),
  setUserMcmTransferAccess: (uid: string, bypassAgeLock: boolean) =>
    getApi().then((api) => api.setUserMcmTransferAccess(uid, bypassAgeLock)),
  adminRechargeMcm: (uid: string, amount: number, note?: string) =>
    getApi().then((api) => api.adminRechargeMcm(uid, amount, note)),
  adminSetUserBalance: (uid: string, balance: number, note?: string) =>
    getApi().then((api) => api.adminSetUserBalance(uid, balance, note)),
  adminAdjustUserCoupons: (
    uid: string,
    mode: 'add' | 'set',
    amount: number,
    note?: string
  ) => getApi().then((api) => api.adminAdjustUserCoupons(uid, mode, amount, note)),
  adminSimulateTelegramDeposit: (uid: string, amountMcm?: number) =>
    getApi().then((api) => api.adminSimulateTelegramDeposit(uid, amountMcm)),
  adminSimulateTelegramWithdrawal: (uid: string, amountMcm?: number) =>
    getApi().then((api) => api.adminSimulateTelegramWithdrawal(uid, amountMcm)),
  getPublicFarmByNickname: (nickname: string) =>
    getApi().then((api) => api.getPublicFarmByNickname(nickname)),
  getSimPlayersAdmin: () => getApi().then((api) => api.getSimPlayersAdmin()),
  getCreatorApplicationsAdmin: () => getApi().then((api) => api.getCreatorApplicationsAdmin()),
  checkReferralFirstPurchasePromo: (referralNickname: string) =>
    getApi().then((api) => api.checkReferralFirstPurchasePromo(referralNickname)),
  getReferralFirstPurchasePromoAdmin: () =>
    getApi().then((api) => api.getReferralFirstPurchasePromoAdmin()),
  addReferralFirstPurchasePromoUser: (nickname: string) =>
    getApi().then((api) => api.addReferralFirstPurchasePromoUser(nickname)),
  removeReferralFirstPurchasePromoUser: (uid: string) =>
    getApi().then((api) => api.removeReferralFirstPurchasePromoUser(uid)),
  updateCreatorApplicationStatus: (applicationId: string, status: CreatorApplicationStatus) =>
    getApi().then((api) => api.updateCreatorApplicationStatus(applicationId, status)),
  getMachineTransferRequestsAdmin: (status?: MachineTransferRequestStatus | 'all') =>
    getApi().then((api) => api.getMachineTransferRequestsAdmin(status)),
  reviewMachineTransferAdmin: (requestId: string, decision: MachineTransferReviewDecision) =>
    getApi().then((api) => api.reviewMachineTransferAdmin(requestId, decision)),
  submitBugReport: (payload: {
    description: string;
    telegram?: string;
    locale?: string;
    page?: string;
    userAgent?: string;
  }) => getApi().then((api) => api.submitBugReport(payload)),
  getBugReportsAdmin: () => getApi().then((api) => api.getBugReportsAdmin()),
  updateBugReportStatus: (reportId: string, status: BugReportStatus) =>
    getApi().then((api) => api.updateBugReportStatus(reportId, status)),
  getLiquidityDeferredWithdrawalsAdmin: () =>
    getApi().then((api) => api.getLiquidityDeferredWithdrawalsAdmin()),
  cancelLiquidityDeferredWithdrawalAdmin: (withdrawalId: string) =>
    getApi().then((api) => api.cancelLiquidityDeferredWithdrawalAdmin(withdrawalId)),
  setLiquidityWithdrawalSystemPauseAdmin: (withdrawalId: string, paused: boolean) =>
    getApi().then((api) => api.setLiquidityWithdrawalSystemPauseAdmin(withdrawalId, paused)),
  getNaturalDisasterAdmin: () => getApi().then((api) => api.getNaturalDisasterAdmin()),
  adminTriggerNaturalDisaster: (type: NaturalDisasterType) =>
    getApi().then((api) => api.adminTriggerNaturalDisaster(type)),
  adminClearNaturalDisaster: () => getApi().then((api) => api.adminClearNaturalDisaster()),
  adminSetUserWithdrawPin: (uid: string, pin: string) =>
    getApi().then((api) => api.adminSetUserWithdrawPin(uid, pin)),
  adminResetUserWithdrawPin: (uid: string) =>
    getApi().then((api) => api.adminResetUserWithdrawPin(uid)),
  adminSetUserWithdrawalPayout: (uid: string, network: string, address: string) =>
    getApi().then((api) => api.adminSetUserWithdrawalPayout(uid, network, address)),
  getDuplicateWithdrawalWalletsAdmin: () =>
    getApi().then((api) => api.getDuplicateWithdrawalWalletsAdmin()),
  getWithdrawalsHistoryAdmin: (limit?: number) =>
    getApi().then((api) => api.getWithdrawalsHistoryAdmin(limit)),
  updateWithdrawalAdmin: (withdrawalId: string, amountMcm: number, requestedAt: number) =>
    getApi().then((api) => api.updateWithdrawalAdmin(withdrawalId, amountMcm, requestedAt)),
  createSimPlayer: (payload: CreateSimPlayerRequest) =>
    getApi().then((api) => api.createSimPlayer(payload)),
  updateSimPlayer: (payload: UpdateSimPlayerRequest) =>
    getApi().then((api) => api.updateSimPlayer(payload)),
  deleteSimPlayer: (id: string) => getApi().then((api) => api.deleteSimPlayer(id)),
  bulkDeleteSimPlayers: (payload: BulkDeleteSimPlayersRequest) =>
    getApi().then((api) => api.bulkDeleteSimPlayers(payload)),
  bulkCreateSimPlayers: (payload: BulkCreateSimPlayersRequest) =>
    getApi().then((api) => api.bulkCreateSimPlayers(payload)),
  translateSimPlayerNickname: (text: string, target: string) =>
    getApi().then((api) => api.translateSimPlayerNickname(text, target)),
  getServerPresence: () => getApi().then((api) => api.getServerPresence()),
  getServerLeaderboard: (serverId: GameServerId) =>
    getApi().then((api) => api.getServerLeaderboard(serverId)),
  syncGameServer: (serverId: GameServerId) =>
    getApi().then((api) => api.syncGameServer(serverId)),
};
