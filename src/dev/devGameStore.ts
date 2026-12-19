import { MACHINE_CONFIGS, FUSION_BY_BASE, calcEvolutionFuseCost } from '../config/machines';
import {
  normalizeFusableType,
  getEvolutionTarget,
  getMachineLine,
  getLegacyMapForLine,
} from '../config/machineLines';
import {
  FRAGMENTS_REQUIRED_FOR_EVOLUTION,
  formatBoxRollSummary,
  getRequiredFragmentId,
  getEvolutionFragmentLabel,
  seriesUsesFragments,
  rollSurpriseBox,
  rollLootRouletteBox,
  SURPRISE_BOXES,
} from '../config/fragments';
import {
  getLootRouletteTier,
  nextLootRouletteSpend,
  rollLootRewardForTier,
} from '../config/lootRoulette';
import type { MachineLine } from '../config/machineLines';
import {
  DEV_INITIAL_BALANCE_MCM,
  DEV_INITIAL_COUPONS,
  DEV_PLAYER_EMAIL,
  DEV_PLAYER_UID,
} from '../config/devMode';
import {
  calcWithdrawFee,
  calcWithdrawNet,
  DEV_WITHDRAW_PROCESSING_MS,
  MIN_WITHDRAW_MCM,
  resolveWithdrawEligibility,
  WITHDRAW_FEE_RATE,
  countsTowardWithdrawLimit,
} from '../config/withdrawals';
import {
  isWithdrawalNetworkId,
  validateWithdrawalAddress,
} from '../config/withdrawalPayout';
import { getMcmTransferEligibility } from '../config/mcmTransfer';
import {
  REFERRAL_POINTS_FOR_REWARD,
  REFERRAL_REWARD_MACHINE,
  REFERRAL_FIRST_MACHINE_COUPONS,
  REFERRAL_POINTS_PER_REFERRAL,
  REFERRAL_PRODUCTION_BOOST_MS,
  REFERRAL_PRODUCTION_SHARE_RATE,
  REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE,
} from '../config/referrals';
import type {
  ASIC,
  Farm,
  MachineType,
  TransactionResponse,
  User,
  UserInventory,
  Withdrawal,
  ActiveNaturalDisaster,
  NaturalDisasterType,
  MarketplaceListing,
  UserTransaction,
  UserNotification,
  UserNotificationType,
  ReferralMemberSummary,
} from '../types';
import { suggestMarketplacePrice } from '../utils/marketplacePricing';
import {
  canSellToSystemNow,
  getSystemBuybackPrice,
} from '../utils/systemBuybackPricing';
import {
  getMachineTransferFee,
  isValidTransferRecipient,
  normalizeTransferEmail,
} from '../config/machineTransfer';
import { deliverAsicToDevAccount, ensureDevAccount, findDevAccountByNickname, findDevAccountByUid, listDevAccountEntries, saveDevAccountEntry } from './devAccountRegistry';
import {
  applyEnergyShutdown,
  applyEnergyPayment,
  selectEnergyPaymentTargets,
  ensureLastEnergyPaid,
  getPrepaidEnergyDays,
  getEnergyCoveredUntil,
  resumeOfflinePause,
} from '../utils/energyCycle';
import { splitFarmEnergyPayment } from '../utils/energyCoupons';
import {
  canClaimMachineRewards,
  normalizeAsicClaimTimer,
  REWARD_CYCLE_MS,
  REPAIR_CYCLE_MS,
  getClaimBlockReason,
} from '../utils/rewardCycle';
import {
  applyClaimWear,
} from '../utils/asicEconomy';
import {
  pauseAsicForInventory,
  resumeAsicFromInventory,
} from '../utils/inventoryMachine';
import {
  applyLocalRepairVisual,
  calcLocalClaimReward,
  LOCAL_DISASTER_RANDOM_CHANCE,
  normalizeLocalFarmEconomy,
  syncLocalDisplayEconomy,
} from '../config/localModeEconomy';
import {
  DISASTER_DURATION_MS,
  DISASTER_ICONS,
  getDisasterLabel,
  pickRandomDisasterType,
} from '../config/naturalDisasters';
import i18n from '../i18n';
import {
  applyBlizzardHeatingUnfreeze,
  applyCountermeasureActivation,
  applyDisasterOngoingEffects,
  applyDisasterStartEffects,
  applyTornadoShieldRestore,
  clearDisasterFlagsFromAsics,
  getEffectiveDisasterEnergyMultiplier,
  getEffectiveDisasterProductionMultiplier,
  resumeFromDisasterShelter,
} from '../utils/disasterEffects';
import {
  calcCountermeasureCost,
  canAffordCountermeasure,
  countermeasureBlocksActivation,
  isCountermeasureValidForDisaster,
  isShelterCountermeasure,
  type DisasterCountermeasureId,
} from '../config/disasterCountermeasures';
import {
  calcMetaBotDailyFee,
  isMetaBotActive,
  isMetaBotRunning,
  META_BOT_PERMANENT_EXPIRY,
} from '../config/metaBot';
import {
  canAddMachineToFarm,
  getFarmSlotCapacity,
  getNextFarmSlotPrice,
} from '../config/farmSlots';

const STORAGE_KEY = 'mcm-dev-save';
const MAX_WITHDRAWAL_HISTORY = 50;
const MAX_USER_TRANSACTIONS = 50;
const MAX_USER_NOTIFICATIONS = 40;

interface DevDepositRecord {
  id: string;
  amountMcm: number;
  createdAt: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

const DEV_REFERRAL_RELATIONS_KEY = 'mcm-dev-referral-relations';

interface DevReferralRelation {
  referrerId: string;
  referredUid: string;
  referredNickname: string;
  linkedAt: number;
  expiresAt: number;
  lastAccrualAt: number;
  pendingMcm: number;
  totalAccruedMcm: number;
}

function devReferralRelationId(referrerId: string, referredUid: string) {
  return `${referrerId}_${referredUid}`;
}

function loadDevReferralRelations(): Record<string, DevReferralRelation> {
  try {
    const raw = localStorage.getItem(DEV_REFERRAL_RELATIONS_KEY);
    if (raw) return JSON.parse(raw) as Record<string, DevReferralRelation>;
  } catch {
    /* ignore */
  }
  return {};
}

function persistDevReferralRelations(relations: Record<string, DevReferralRelation>) {
  localStorage.setItem(DEV_REFERRAL_RELATIONS_KEY, JSON.stringify(relations));
}

function ensureDevReferralRelation(opts: {
  referrerId: string;
  referredUid: string;
  referredNickname?: string;
  linkedAt?: number;
}) {
  const relations = loadDevReferralRelations();
  const id = devReferralRelationId(opts.referrerId, opts.referredUid);
  if (!relations[id]) {
    const linkedAt = opts.linkedAt ?? Date.now();
    relations[id] = {
      referrerId: opts.referrerId,
      referredUid: opts.referredUid,
      referredNickname: opts.referredNickname?.trim() || '—',
      linkedAt,
      expiresAt: linkedAt + REFERRAL_PRODUCTION_BOOST_MS,
      lastAccrualAt: linkedAt,
      pendingMcm: 0,
      totalAccruedMcm: 0,
    };
    persistDevReferralRelations(relations);
    return;
  }
  const nickname = opts.referredNickname?.trim();
  if (nickname && nickname !== relations[id].referredNickname) {
    relations[id].referredNickname = nickname;
    persistDevReferralRelations(relations);
  }
}

function applyDevReferralAccrual(
  relation: DevReferralRelation,
  dailyProduction: number,
  now: number
): DevReferralRelation {
  const updated = { ...relation };

  if (now >= relation.expiresAt) return updated;

  const singlePeriodMcm = round2(dailyProduction * REFERRAL_PRODUCTION_SHARE_RATE);

  if (singlePeriodMcm > 0 && updated.pendingMcm > singlePeriodMcm) {
    updated.pendingMcm = singlePeriodMcm;
  }

  if (updated.pendingMcm > 0) return updated;

  if (now < relation.lastAccrualAt + REWARD_CYCLE_MS) return updated;

  updated.pendingMcm = singlePeriodMcm;
  return updated;
}

function getDevSimulatedNow(): number {
  const offset = save.simulatedDayOffset ?? 0;
  return Date.now() + offset * REWARD_CYCLE_MS;
}

function syncDevReferrerRelations(referrerId: string): ReferralMemberSummary[] {
  const now = getDevSimulatedNow();
  const relations = loadDevReferralRelations();
  const referredEntries = listDevAccountEntries().filter(
    (entry) => entry.user.referrerId === referrerId
  );
  const summaries: ReferralMemberSummary[] = [];

  for (const entry of referredEntries) {
    ensureDevReferralRelation({
      referrerId,
      referredUid: entry.uid,
      referredNickname: entry.user.nickname,
      linkedAt: entry.user.referralLinkedAt ?? entry.user.createdAt,
    });

    const id = devReferralRelationId(referrerId, entry.uid);
    const relation = relations[id] ?? loadDevReferralRelations()[id];
    if (!relation) continue;

    const dailyProduction = round2(entry.farm.totalProduction ?? 0);
    const updated = applyDevReferralAccrual(relation, dailyProduction, now);
    updated.referredNickname = entry.user.nickname?.trim() || '—';
    relations[id] = updated;

    summaries.push({
      referredUid: entry.uid,
      nickname: updated.referredNickname,
      dailyProduction,
      pendingMcm: updated.pendingMcm,
      totalAccruedMcm: updated.totalAccruedMcm,
      linkedAt: updated.linkedAt,
      expiresAt: updated.expiresAt,
      active: now < updated.expiresAt,
      dailyShareEstimate: round2(dailyProduction * REFERRAL_PRODUCTION_SHARE_RATE),
      daysRemaining: Math.max(0, Math.ceil((updated.expiresAt - now) / (24 * 60 * 60 * 1000))),
    });
  }

  persistDevReferralRelations(relations);
  summaries.sort((a, b) => b.pendingMcm - a.pendingMcm || b.linkedAt - a.linkedAt);
  return summaries;
}

export function getDevReferrerAdminStats(referrerId: string): {
  referralCount: number;
  referralProductionMcm: number;
} {
  const referrals = syncDevReferrerRelations(referrerId);
  return {
    referralCount: referrals.length,
    referralProductionMcm: round2(
      referrals.reduce((sum, r) => sum + r.totalAccruedMcm + r.pendingMcm, 0)
    ),
  };
}

interface DevSave {
  user: User;
  farm: Farm;
  inventory?: UserInventory;
  /** Días extra simulados con +24 h (dev) */
  simulatedDayOffset?: number;
  /** Desastre natural activo (modo local) */
  activeDisaster?: ActiveNaturalDisaster;
  /** Historial de retiros */
  withdrawalHistory?: Withdrawal[];
  /** Equipos en venta (sacados de la granja del vendedor) */
  marketplaceListings?: MarketplaceListing[];
  /** Depósitos simulados (modo dev) */
  devDeposits?: DevDepositRecord[];
  /** Compras/ventas marketplace registradas localmente */
  userTransactions?: UserTransaction[];
  /** Notificaciones in-app (modo dev) */
  userNotifications?: UserNotification[];
  /** PIN de retiro local (solo modo dev; nunca en producción) */
  devWithdrawPin?: string;
}

const DEV_MAX_DAILY_WITHDRAW_MCM = 800;
const DEV_WITHDRAW_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;

function normalizeDevWithdrawPin(raw: unknown): string | null {
  const pin = String(raw ?? '').trim();
  if (!/^\d{6}$/.test(pin)) return null;
  return pin;
}

const NPC_SELLER_PREFIX = 'npc-market-';

function cloneAsic(asic: ASIC): ASIC {
  return JSON.parse(JSON.stringify(asic)) as ASIC;
}

function buildNpcListing(type: MachineType, sellerIdx: number, priceFactor: number): MarketplaceListing {
  const cfg = MACHINE_CONFIGS[type];
  const now = Date.now() - 86_400_000 * (sellerIdx + 2);
  const asic: ASIC = {
    id: `npc-asic-${sellerIdx}-${type}`,
    type,
    level: cfg.level,
    status: 'active',
    durability: 88,
    maxDurability: 100,
    energyCost: cfg.energyCost,
    production: cfg.production,
    lastClaim: now - REWARD_CYCLE_MS,
    lastEnergyPaid: now,
    profitMultiplier: 1,
    createdAt: now - REWARD_CYCLE_MS * 12,
    boughtAt: now - REWARD_CYCLE_MS * 12,
    nextRepairDue: now + REPAIR_CYCLE_MS,
    totalEarned: round2(cfg.production * 6),
  };
  syncLocalDisplayEconomy(asic);
  const breakdown = suggestMarketplacePrice(asic);
  return {
    id: `npc-listing-${sellerIdx}`,
    sellerId: `${NPC_SELLER_PREFIX}${sellerIdx}`,
    sellerEmail: `miner${sellerIdx + 1}@mercado.mcm`,
    asic,
    askingPrice: round2(breakdown.suggestedPrice * priceFactor),
    suggestedPrice: breakdown.suggestedPrice,
    listedAt: now,
  };
}

function seedMarketplaceIfEmpty(target: DevSave) {
  if (target.marketplaceListings?.length) return;
  target.marketplaceListings = [
    buildNpcListing('Andromeda-V0', 0, 1),
    buildNpcListing('Nebula-V1', 1, 0.95),
    buildNpcListing('Andromeda-V1', 2, 1.05),
  ];
}

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;

function createInitialSave(): DevSave {
  const now = Date.now();
  return {
    simulatedDayOffset: 0,
    withdrawalHistory: [],
    devDeposits: [],
    userTransactions: [],
    userNotifications: [],
    user: {
      uid: DEV_PLAYER_UID,
      email: DEV_PLAYER_EMAIL,
      balance: DEV_INITIAL_BALANCE_MCM,
      coupons: DEV_INITIAL_COUPONS,
      hasRecharged: false,
      welcomeBonusClaimed: false,
      fragments: {},
      tutorialAreasSeen: {},
      createdAt: now,
      updatedAt: now,
    },
    farm: {
      uid: DEV_PLAYER_UID,
      asics: [],
      totalProduction: 0,
      totalEnergyCost: 0,
      createdAt: now,
      updatedAt: now,
    },
  };
}

function loadSave(): DevSave {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DevSave;
      if (!parsed.user.fragments) parsed.user.fragments = {};
      if (!parsed.user.tutorialAreasSeen) parsed.user.tutorialAreasSeen = {};
      if (parsed.simulatedDayOffset == null) parsed.simulatedDayOffset = 0;
      if (!parsed.withdrawalHistory) parsed.withdrawalHistory = [];
      if (!parsed.marketplaceListings) parsed.marketplaceListings = [];
      if (!parsed.devDeposits) parsed.devDeposits = [];
      if (!parsed.userTransactions) parsed.userTransactions = [];
      if (!parsed.userNotifications) parsed.userNotifications = [];
      if (parsed.activeDisaster && Date.now() >= parsed.activeDisaster.endsAt) {
        parsed.activeDisaster = undefined;
      }
      normalizeLocalFarmEconomy(parsed.farm.asics);
      prepareFarmAsics(parsed.farm.asics);
      const active = parsed.farm.asics.filter((a) => a.status === 'active');
      parsed.farm.totalProduction = round2(active.reduce((s, a) => s + a.production, 0));
      parsed.farm.totalEnergyCost = round2(active.reduce((s, a) => s + a.energyCost, 0));
      seedMarketplaceIfEmpty(parsed);
      return parsed;
    }
  } catch {
    /* ignore */
  }
  const initial = createInitialSave();
  initial.marketplaceListings = [];
  seedMarketplaceIfEmpty(initial);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function migrateWithdrawalHistory(): void {
  if (!save.withdrawalHistory?.length) return;
  let changed = false;
  save.withdrawalHistory = save.withdrawalHistory.map((entry) => {
    const legacy = entry as Withdrawal & { amount?: number; createdAt?: number };
    if (legacy.amountMcm != null) return entry;
    if (legacy.amount == null) return entry;
    changed = true;
    const amountMcm = legacy.amount;
    const feeMcm = calcWithdrawFee(amountMcm);
    return {
      id: legacy.id,
      amountMcm,
      feeMcm,
      netMcm: calcWithdrawNet(amountMcm),
      balanceAfter: legacy.balanceAfter,
      status: 'completed' as const,
      requestedAt: legacy.createdAt ?? Date.now(),
      processAt: legacy.createdAt ?? Date.now(),
      completedAt: legacy.createdAt ?? Date.now(),
    };
  });
  if (changed) persist();
}

function processDevPendingWithdrawals(): number {
  if (!save.withdrawalHistory?.length) return 0;
  const now = Date.now();
  let completed = 0;
  for (const entry of save.withdrawalHistory) {
    if (
      (entry.status === 'pending' || entry.status === 'processing') &&
      entry.processAt <= now
    ) {
      entry.status = 'completed';
      entry.completedAt = now;
      completed++;
    }
  }
  if (completed > 0) persist();
  return completed;
}

function recordWithdrawal(entry: Omit<Withdrawal, 'id'>): void {
  if (!save.withdrawalHistory) save.withdrawalHistory = [];
  save.withdrawalHistory.unshift({
    id: `wd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...entry,
  });
  if (save.withdrawalHistory.length > MAX_WITHDRAWAL_HISTORY) {
    save.withdrawalHistory.length = MAX_WITHDRAWAL_HISTORY;
  }
}

function recordDevDeposit(amountMcm: number): void {
  if (!save.devDeposits) save.devDeposits = [];
  save.devDeposits.unshift({
    id: `dep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    amountMcm,
    createdAt: Date.now(),
  });
  if (save.devDeposits.length > MAX_USER_TRANSACTIONS) {
    save.devDeposits.length = MAX_USER_TRANSACTIONS;
  }
}

function pushDevNotification(
  type: UserNotificationType,
  params?: Record<string, string | number | boolean | null>
): void {
  if (!save.userNotifications) save.userNotifications = [];
  save.userNotifications.unshift({
    id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    uid: DEV_PLAYER_UID,
    type,
    read: false,
    createdAt: Date.now(),
    ...(params ? { params } : {}),
  });
  if (save.userNotifications.length > MAX_USER_NOTIFICATIONS) {
    save.userNotifications.length = MAX_USER_NOTIFICATIONS;
  }
}

function recordUserTransaction(
  entry: Omit<UserTransaction, 'id' | 'uid' | 'status'>
): void {
  if (!save.userTransactions) save.userTransactions = [];
  save.userTransactions.unshift({
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    uid: DEV_PLAYER_UID,
    status: 'completed',
    ...entry,
  });
  if (save.userTransactions.length > MAX_USER_TRANSACTIONS) {
    save.userTransactions.length = MAX_USER_TRANSACTIONS;
  }

  if (entry.type === 'marketplace_purchase' || entry.type === 'marketplace_sale') {
    pushDevNotification(
      entry.type === 'marketplace_purchase' ? 'marketplace_purchase' : 'marketplace_sale',
      {
        amount: entry.amountMcm,
        machineType: entry.machineType ?? '',
      }
    );
  }

  if (entry.type === 'mcm_transfer_sent') {
    pushDevNotification('mcm_sent', {
      amount: entry.amountMcm,
      recipient: entry.description ?? '',
    });
  }

  if (entry.type === 'mcm_transfer_received') {
    pushDevNotification('mcm_received', {
      amount: entry.amountMcm,
      sender: entry.description ?? '',
    });
  }
}

let save = loadSave();
migrateWithdrawalHistory();

function prepareFarmAsics(asics: ASIC[]) {
  for (const asic of asics) {
    normalizeAsicClaimTimer(asic);
    ensureLastEnergyPaid(asic);
  }
  applyEnergyShutdown(asics);
  applyActiveDisasterEffects();
}

function applyActiveDisasterEffects(): boolean {
  if (!save.activeDisaster || Date.now() >= save.activeDisaster.endsAt) {
    return false;
  }
  return applyDisasterOngoingEffects(save.activeDisaster, save.farm.asics, Date.now(), {
    tornadoShieldUntil: save.user.tornadoShieldUntil,
    blizzardShieldUntil: save.user.blizzardShieldUntil,
    sandstormShieldUntil: save.user.sandstormShieldUntil,
  });
}

function refreshFarmEnergyState() {
  prepareFarmAsics(save.farm.asics);
  recalcFarmTotals(save.farm.asics);
}

function expireDisasterIfNeeded(): boolean {
  if (!save.activeDisaster) return false;
  if (Date.now() >= save.activeDisaster.endsAt) {
    clearDisasterFlagsFromAsics(save.farm.asics);
    save.activeDisaster = undefined;
    return true;
  }
  return false;
}

function isDisasterActive(): boolean {
  if (expireDisasterIfNeeded()) {
    emit();
    return false;
  }
  return save.activeDisaster != null;
}

function disasterProductionMultiplier(): number {
  if (!isDisasterActive()) return 1;
  return getEffectiveDisasterProductionMultiplier(save.activeDisaster, save.user.stormShieldUntil);
}

function disasterEnergyMultiplier(): number {
  if (!isDisasterActive()) return 1;
  return getEffectiveDisasterEnergyMultiplier(save.activeDisaster, save.user.blizzardShieldUntil);
}

function startDisaster(type: NaturalDisasterType, durationMs = DISASTER_DURATION_MS): ActiveNaturalDisaster {
  const now = Date.now();
  save.activeDisaster = { type, startedAt: now, endsAt: now + durationMs };
  applyDisasterStartEffects(type, save.farm.asics, save.activeDisaster, now);
  return save.activeDisaster;
}

function maybeTriggerRandomDisaster(): ActiveNaturalDisaster | null {
  if (isDisasterActive()) return null;
  if (Math.random() > LOCAL_DISASTER_RANDOM_CHANCE) return null;
  return startDisaster(pickRandomDisasterType());
}

export function getActiveDisasterSnapshot(): ActiveNaturalDisaster | null {
  if (expireDisasterIfNeeded()) {
    persist();
    return null;
  }
  return save.activeDisaster ? { ...save.activeDisaster } : null;
}

function persist() {
  refreshFarmEnergyState();
  save.user.updatedAt = Date.now();
  save.farm.updatedAt = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  emit();
}

export function getDevElapsedDays(): number {
  const offset = save.simulatedDayOffset ?? 0;
  const natural = Math.floor((Date.now() - save.user.createdAt) / REWARD_CYCLE_MS);
  return offset + natural;
}

export function syncDevEnergyState() {
  const beforeStatus = save.farm.asics.map((a) => a.status).join('|');
  const beforeProd = save.farm.totalProduction;
  const beforeEnergy = save.farm.totalEnergyCost;
  refreshFarmEnergyState();
  const changed =
    beforeStatus !== save.farm.asics.map((a) => a.status).join('|') ||
    beforeProd !== save.farm.totalProduction ||
    beforeEnergy !== save.farm.totalEnergyCost;
  if (changed) {
    save.user.updatedAt = Date.now();
    save.farm.updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    emit();
  }
}

export function subscribeDevGame(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getDevUser(): User {
  return save.user;
}

export function getDevFarm(): Farm {
  return save.farm;
}

function cloneUser(user: User): User {
  return {
    ...user,
    fragments: user.fragments ? { ...user.fragments } : {},
  };
}

function cloneFarm(farm: Farm): Farm {
  return {
    ...farm,
    asics: farm.asics.map((a) => ({ ...a })),
  };
}

function ensureDevInventory(): UserInventory {
  if (!save.inventory) {
    save.inventory = {
      uid: save.user.uid,
      machines: [],
      unopenedBoxes: {},
      updatedAt: Date.now(),
    };
  }
  return save.inventory;
}

function addMachineToDevFarmOrInventory(asic: ASIC): 'farm' | 'inventory' {
  if (canAddMachineToFarm(save.farm.asics.length, save.user.farmExtraSlots)) {
    save.farm.asics.push(asic);
    recalcFarmTotals(save.farm.asics);
    return 'farm';
  }
  const inv = ensureDevInventory();
  inv.machines.push(pauseAsicForInventory(asic));
  inv.updatedAt = Date.now();
  return 'inventory';
}

function addDevUnopenedBoxes(line: MachineLine, qty: number): void {
  const inv = ensureDevInventory();
  inv.unopenedBoxes[line] = (inv.unopenedBoxes[line] ?? 0) + qty;
  inv.updatedAt = Date.now();
}

export function getDevInventorySnapshot(): UserInventory {
  const inv = ensureDevInventory();
  let migrated = false;
  const machines = inv.machines.map((a) => {
    const copy = cloneAsic(a);
    if (!copy.inventoryPaused || copy.offlineSince == null) {
      migrated = true;
      return pauseAsicForInventory(copy);
    }
    return copy;
  });
  if (migrated) {
    inv.machines = machines;
    inv.updatedAt = Date.now();
    persist();
  }
  return {
    ...inv,
    machines: inv.machines.map((a) => cloneAsic(a)),
    unopenedBoxes: { ...inv.unopenedBoxes },
    consumables: { ...(inv.consumables ?? {}) },
  };
}

export function getDevWithdrawalHistorySnapshot(): Withdrawal[] {
  processDevPendingWithdrawals();
  return [...(save.withdrawalHistory ?? [])];
}

export function getDevUserTransactionsSnapshot(): UserTransaction[] {
  return [...(save.userTransactions ?? [])];
}

export function getDevNotificationsSnapshot(): UserNotification[] {
  return [...(save.userNotifications ?? [])];
}

export function markDevNotificationRead(notificationId: string): void {
  const notification = save.userNotifications?.find((item) => item.id === notificationId);
  if (!notification || notification.read) return;
  notification.read = true;
  notification.readAt = Date.now();
  persist();
  emit();
}

export function markAllDevNotificationsRead(): void {
  if (!save.userNotifications?.length) return;
  const now = Date.now();
  let changed = false;
  for (const notification of save.userNotifications) {
    if (!notification.read) {
      notification.read = true;
      notification.readAt = now;
      changed = true;
    }
  }
  if (changed) {
    persist();
    emit();
  }
}

export function getDevDepositsSnapshot(): DevDepositRecord[] {
  return [...(save.devDeposits ?? [])];
}

export function getDevMarketplaceSnapshot(): MarketplaceListing[] {
  if (!save.marketplaceListings?.length) {
    seedMarketplaceIfEmpty(save);
    persist();
  }
  return (save.marketplaceListings ?? []).map((l) => ({
    ...l,
    asic: cloneAsic(l.asic),
  }));
}

/** Copia nueva para que React detecte cambios tras mutar el save */
export function getDevUserSnapshot(): User {
  return cloneUser(save.user);
}

export function setDevUserBlocked(
  uid: string,
  blocked: boolean,
  reason?: string
): { ok: boolean; error?: string } {
  if (uid !== save.user.uid) {
    return { ok: false, error: 'User not found' };
  }
  save.user.blocked = blocked;
  if (blocked) {
    save.user.blockedAt = Date.now();
    if (reason?.trim()) {
      save.user.blockedReason = reason.trim();
    }
  } else {
    delete save.user.blockedAt;
    delete save.user.blockedReason;
    delete save.user.blockedBy;
  }
  save.user.updatedAt = Date.now();
  persist();
  emit();
  return { ok: true };
}

export function setDevUserWithdrawalAccess(
  uid: string,
  patch: {
    withdrawalsBlocked?: boolean;
    bypassNewAccountLock?: boolean;
    withdrawalsPayoutPaused?: boolean;
  }
): { ok: boolean; error?: string } {
  if (uid !== save.user.uid) {
    return { ok: false, error: 'User not found' };
  }

  const now = Date.now();
  if (typeof patch.withdrawalsBlocked === 'boolean') {
    save.user.withdrawalsBlocked = patch.withdrawalsBlocked;
    if (patch.withdrawalsBlocked) {
      save.user.withdrawalsBlockedAt = now;
    } else {
      delete save.user.withdrawalsBlockedAt;
      delete save.user.withdrawalsBlockedBy;
    }
  }

  if (typeof patch.withdrawalsPayoutPaused === 'boolean') {
    save.user.withdrawalsPayoutPaused = patch.withdrawalsPayoutPaused;
    if (patch.withdrawalsPayoutPaused) {
      save.user.withdrawalsPayoutPausedAt = now;
    } else {
      delete save.user.withdrawalsPayoutPausedAt;
      delete save.user.withdrawalsPayoutPausedBy;
    }
  }

  if (typeof patch.bypassNewAccountLock === 'boolean') {
    save.user.withdrawBypassNewAccountLock = patch.bypassNewAccountLock;
    if (patch.bypassNewAccountLock) {
      save.user.withdrawBypassNewAccountLockAt = now;
    } else {
      delete save.user.withdrawBypassNewAccountLockAt;
      delete save.user.withdrawBypassNewAccountLockBy;
    }
  }

  save.user.updatedAt = now;
  persist();
  emit();
  return { ok: true };
}

export function setDevUserMcmTransferAccess(
  uid: string,
  bypassAgeLock: boolean
): { ok: boolean; error?: string } {
  if (uid !== save.user.uid) {
    return { ok: false, error: 'User not found' };
  }

  const now = Date.now();
  save.user.mcmTransferBypassAgeLock = bypassAgeLock;
  if (bypassAgeLock) {
    save.user.mcmTransferBypassAgeLockAt = now;
  } else {
    delete save.user.mcmTransferBypassAgeLockAt;
    delete save.user.mcmTransferBypassAgeLockBy;
  }
  save.user.updatedAt = now;
  persist();
  emit();
  return { ok: true };
}

export function adminSetDevUserBalance(
  uid: string,
  balance: number
): {
  ok: boolean;
  error?: string;
  previousBalance?: number;
  newBalance?: number;
  delta?: number;
} {
  if (uid !== save.user.uid) {
    return { ok: false, error: 'User not found' };
  }
  const newBalance = round2(balance);
  if (newBalance < 0 || newBalance > 10_000_000) {
    return { ok: false, error: 'Invalid balance' };
  }
  const previousBalance = save.user.balance;
  save.user.balance = newBalance;
  if (newBalance > 0) {
    save.user.hasRecharged = true;
  }
  save.user.updatedAt = Date.now();
  persist();
  emit();
  const delta = round2(newBalance - previousBalance);
  return { ok: true, previousBalance, newBalance, delta };
}

export function adminRechargeDevUserMcm(
  uid: string,
  amount: number
): { ok: boolean; error?: string; amount?: number; newBalance?: number } {
  if (uid !== save.user.uid) {
    return { ok: false, error: 'User not found' };
  }
  const value = round2(amount);
  if (value <= 0 || value > 1_000_000) {
    return { ok: false, error: 'Invalid amount' };
  }
  save.user.balance = round2(save.user.balance + value);
  save.user.hasRecharged = true;
  save.user.updatedAt = Date.now();
  persist();
  emit();
  return { ok: true, amount: value, newBalance: save.user.balance };
}

export function adminAdjustDevUserCoupons(
  uid: string,
  mode: 'add' | 'set',
  amount: number
): {
  ok: boolean;
  error?: string;
  previousCoupons?: number;
  newCoupons?: number;
  delta?: number;
} {
  if (uid !== save.user.uid) {
    return { ok: false, error: 'User not found' };
  }
  if (!Number.isInteger(amount)) {
    return { ok: false, error: 'Invalid coupon amount' };
  }
  if (mode === 'add') {
    if (amount <= 0 || amount > 1_000) {
      return { ok: false, error: 'Invalid coupon amount' };
    }
  } else if (amount < 0 || amount > 10_000) {
    return { ok: false, error: 'Invalid coupon amount' };
  }

  const previousCoupons = save.user.coupons ?? 0;
  const newCoupons = mode === 'add' ? previousCoupons + amount : amount;
  save.user.coupons = newCoupons;
  save.user.updatedAt = Date.now();
  persist();
  emit();
  const delta = newCoupons - previousCoupons;
  return { ok: true, previousCoupons, newCoupons, delta };
}

export function getDevFarmSnapshot(): Farm {
  refreshFarmEnergyState();
  const farm = cloneFarm(save.farm);
  const prodMult = disasterProductionMultiplier();
  const energyMult = disasterEnergyMultiplier();
  if (prodMult < 1) {
    farm.totalProduction = round2(farm.totalProduction * prodMult);
    for (const a of farm.asics) {
      if (a.status === 'active') {
        a.production = round2(a.production * prodMult);
      }
    }
  }
  if (energyMult > 1) {
    farm.totalEnergyCost = round2(farm.totalEnergyCost * energyMult);
    for (const a of farm.asics) {
      if (a.status === 'active' || a.status === 'offline') {
        a.energyCost = round2(a.energyCost * energyMult);
      }
    }
  }
  return farm;
}

export function resetDevGame() {
  save = createInitialSave();
  persist();
}

export function ensureDevGame() {
  loadSave();
}

function ok(message: string, data?: unknown): TransactionResponse {
  return { success: true, message, data };
}

function fail(message: string): TransactionResponse {
  return { success: false, message, error: message };
}

function recalcFarmTotals(asics: ASIC[]) {
  for (const a of asics) {
    syncLocalDisplayEconomy(a);
  }
  const active = asics.filter((a) => a.status === 'active');
  save.farm.totalProduction = round2(active.reduce((s, a) => s + a.production, 0));
  save.farm.totalEnergyCost = round2(active.reduce((s, a) => s + a.energyCost, 0));
}

function isDevRepairDue(asic: ASIC, now: number): boolean {
  return (
    (asic.nextRepairDue != null && asic.nextRepairDue <= now) ||
    asic.status === 'broken' ||
    asic.status === 'maintenance' ||
    asic.durability < 5
  );
}

function runDevMetaBot(now = Date.now()): { ran: boolean; summary?: string } {
  if (!isMetaBotActive(save.user.metaBotExpiresAt, now)) {
    return { ran: false };
  }
  if (save.user.metaBotEnabled === false) {
    return { ran: false, summary: 'disabled' };
  }
  const lastRun = save.user.metaBotLastRunAt ?? 0;
  if (now - lastRun < REWARD_CYCLE_MS) {
    return { ran: false, summary: 'cooldown' };
  }

  refreshFarmEnergyState();

  const energyMult = disasterEnergyMultiplier();
  const prodMult = disasterProductionMultiplier();
  let energyPaid = 0;
  let energyCost = 0;
  let repaired = 0;
  let repairCostTotal = 0;
  let rewards = 0;

  const machineOrder = [...save.farm.asics].sort(
    (a, b) =>
      (a.boughtAt ?? a.createdAt) - (b.boughtAt ?? b.createdAt) || a.id.localeCompare(b.id)
  );

  for (const ordered of machineOrder) {
    const asic = save.farm.asics.find((a) => a.id === ordered.id);
    if (!asic) continue;

    if (isDevRepairDue(asic, now)) {
      const config = MACHINE_CONFIGS[asic.type];
      if (config && save.user.balance >= config.repairCost) {
        save.user.balance = round2(save.user.balance - config.repairCost);
        repairCostTotal = round2(repairCostTotal + config.repairCost);
        repaired += 1;
        asic.status = 'active';
        asic.nextRepairDue = now + REPAIR_CYCLE_MS;
        applyLocalRepairVisual(asic);
        refreshFarmEnergyState();
      }
    }

    if (asic.disasterPaused) continue;

    const energyTargets = selectEnergyPaymentTargets([asic], [asic.id], { includeOffline: true });
    const needsEnergy = energyTargets.length > 0 && getEnergyCoveredUntil(asic) <= now;

    if (needsEnergy) {
      const machineEnergy = round2(asic.energyCost * energyMult);
      if (save.user.balance >= machineEnergy) {
        save.user.balance = round2(save.user.balance - machineEnergy);
        energyCost = round2(energyCost + asic.energyCost * energyMult);
        energyPaid += 1;
        applyEnergyPayment(asic, now);
      }
    }

    if (canClaimMachineRewards(asic, now)) {
      const reward = calcLocalClaimReward(asic, prodMult);
      rewards = round2(rewards + reward);
      save.user.balance = round2(save.user.balance + reward);
      asic.totalEarned = (asic.totalEarned ?? 0) + reward;
      applyClaimWear(asic);
      asic.lastClaim = now;
    }
  }

  const didAnything = energyPaid > 0 || rewards > 0 || repaired > 0;
  if (!didAnything) {
    refreshFarmEnergyState();
    return { ran: false, summary: 'nothing_to_claim' };
  }

  let serviceFee = 0;
  if (rewards > 0) {
    const fee = calcMetaBotDailyFee(save.farm.totalProduction);
    if (fee > 0 && save.user.balance >= fee) {
      serviceFee = fee;
      save.user.balance = round2(save.user.balance - serviceFee);
    }
  }

  save.user.metaBotLastRunAt = now;
  refreshFarmEnergyState();
  recalcFarmTotals(save.farm.asics);
  persist();

  const parts: string[] = [];
  if (repaired > 0) parts.push(`repair ${repaired}`);
  if (energyPaid > 0) parts.push(`energy ${energyCost}`);
  if (rewards > 0) parts.push(`claim ${rewards}`);
  if (serviceFee > 0) parts.push(`fee ${serviceFee}`);

  return {
    ran: true,
    summary: parts.join(' · '),
  };
}

export const devGameApi = {
  async initializeUser(): Promise<TransactionResponse> {
    ensureDevGame();
    return ok(i18n.t('errors.server.localAccountReady'));
  },

  /** Solo desarrollo — agregar MCM de prueba (admite decimales) */
  async addDevMcm(amount: number): Promise<TransactionResponse> {
    const value = Math.round(amount * 100) / 100;
    if (value <= 0 || value > 1_000_000) {
      return fail(i18n.t('dev.invalidQuantity'));
    }
    save.user.balance = round2(save.user.balance + value);
    recordDevDeposit(value);
    pushDevNotification('deposit_credited', {
      amount: value,
      asset: 'MCM',
      balanceAfter: save.user.balance,
    });
    persist();
    return ok(i18n.t('errors.server.devMcmAdded', { amount: value.toFixed(2) }), {
      added: value,
      newBalance: save.user.balance,
    });
  },

  /** Solo desarrollo — retiro con reglas de producción (plazo acortado) */
  async withdrawDevMcm(amount: number, pin: string): Promise<TransactionResponse> {
    return devGameApi.requestWithdrawal(amount, pin);
  },

  async setupWithdrawPin(pin: string): Promise<TransactionResponse> {
    const normalized = normalizeDevWithdrawPin(pin);
    if (!normalized) {
      return fail(i18n.t('withdraw.pinInvalid'));
    }
    if (save.user.withdrawPinSetAt) {
      return fail(i18n.t('errors.server.withdrawPinAlreadySet'));
    }
    save.devWithdrawPin = normalized;
    save.user.withdrawPinSetAt = Date.now();
    save.user.updatedAt = Date.now();
    persist();
    return ok(i18n.t('withdraw.pinCreated'), { hasWithdrawPin: true });
  },

  async requestWithdrawal(amount: number, pin: string): Promise<TransactionResponse> {
    const normalizedPin = normalizeDevWithdrawPin(pin);
    if (!normalizedPin) {
      return fail(i18n.t('withdraw.pinInvalid'));
    }

    if (!save.user.withdrawPinSetAt || !save.devWithdrawPin) {
      save.devWithdrawPin = normalizedPin;
      save.user.withdrawPinSetAt = Date.now();
    } else if (save.devWithdrawPin !== normalizedPin) {
      return fail(i18n.t('errors.server.withdrawPinIncorrect'));
    }

    const value = round2(amount);
    if (value < MIN_WITHDRAW_MCM) {
      return fail(i18n.t('dev.minWithdraw', { min: MIN_WITHDRAW_MCM }));
    }
    if (value <= 0 || value > 1_000_000) {
      return fail(i18n.t('dev.invalidAmount'));
    }
    if (save.user.balance < value) {
      return fail(i18n.t('dev.insufficientBalance'));
    }

    const withdrawEligibility = resolveWithdrawEligibility({
      createdAt: save.user.createdAt,
      withdrawalsBlocked: save.user.withdrawalsBlocked,
      withdrawBypassNewAccountLock: save.user.withdrawBypassNewAccountLock,
    });
    if (!withdrawEligibility.allowed) {
      if (withdrawEligibility.reason === 'withdrawals_blocked') {
        return fail(i18n.t('errors.server.withdrawalsBlocked'));
      }
      return fail(
        i18n.t('errors.server.withdrawNewAccountLock', {
          days: withdrawEligibility.lock.daysRemaining,
        })
      );
    }

    const payoutNetwork = save.user.withdrawalNetwork;
    const payoutAddress = save.user.withdrawalAddress?.trim();
    if (
      !payoutNetwork ||
      !payoutAddress ||
      !isWithdrawalNetworkId(payoutNetwork) ||
      !validateWithdrawalAddress(payoutNetwork, payoutAddress)
    ) {
      return fail(i18n.t('bank.payoutRequired'));
    }

    const now = Date.now();
    const dayStart = now - DEV_WITHDRAW_DAILY_WINDOW_MS;
    const dailyTotal = (save.withdrawalHistory ?? []).reduce((sum, entry) => {
      if (entry.requestedAt < dayStart || !countsTowardWithdrawLimit(entry.status)) {
        return sum;
      }
      return round2(sum + entry.amountMcm);
    }, 0);
    if (round2(dailyTotal + value) > DEV_MAX_DAILY_WITHDRAW_MCM) {
      return fail(i18n.t('errors.server.withdrawDailyLimit'));
    }

    const feeMcm = calcWithdrawFee(value);
    const netMcm = calcWithdrawNet(value);
    const processAt = now + DEV_WITHDRAW_PROCESSING_MS;

    save.user.balance = round2(save.user.balance - value);
    recordWithdrawal({
      amountMcm: value,
      feeMcm,
      netMcm,
      balanceAfter: save.user.balance,
      status: 'pending',
      requestedAt: now,
      processAt,
      payoutNetwork,
      payoutAddress,
    });
    persist();
    processDevPendingWithdrawals();

    return ok(
      i18n.t('errors.server.withdrawRequested', {
        net: netMcm.toFixed(2),
        fee: feeMcm.toFixed(2),
        hours: '0',
      }),
      {
        amountMcm: value,
        feeMcm,
        netMcm,
        newBalance: save.user.balance,
        processAt,
        status: 'pending',
      }
    );
  },

  async syncWithdrawals(): Promise<TransactionResponse> {
    const completed = processDevPendingWithdrawals();
    return ok(
      completed > 0
        ? i18n.t('dev.withdrawalsProcessed', { count: completed })
        : i18n.t('dev.noWithdrawalsReady'),
      { completed }
    );
  },

  async getWithdrawalConfig(): Promise<TransactionResponse> {
    return ok('OK', {
      minWithdrawMcm: MIN_WITHDRAW_MCM,
      feeRate: WITHDRAW_FEE_RATE,
      processingMs: DEV_WITHDRAW_PROCESSING_MS,
      hasWithdrawPin: Boolean(save.user.withdrawPinSetAt),
    });
  },

  async setWithdrawalPayout(network: string, address: string): Promise<TransactionResponse> {
    if (!isWithdrawalNetworkId(network) || !validateWithdrawalAddress(network, address.trim())) {
      return fail(i18n.t('bank.payoutInvalid'));
    }
    save.user.withdrawalNetwork = network;
    save.user.withdrawalAddress = address.trim();
    save.user.updatedAt = Date.now();
    persist();
    return ok(i18n.t('bank.payoutSaved'));
  },

  async linkReferralNickname(referralNickname: string): Promise<TransactionResponse> {
    if (save.user.referrerId) {
      return ok('OK');
    }
    const referrer = findDevAccountByNickname(referralNickname);
    if (!referrer || referrer.uid === save.user.uid) {
      return ok('OK');
    }
    save.user.referrerId = referrer.uid;
    save.user.referralLinkedAt = Date.now();
    const { isDevReferrerFirstPurchasePromoEnabled } = await import('./devAdminMock');
    if (isDevReferrerFirstPurchasePromoEnabled(referrer.uid)) {
      save.user.referralFirstPurchaseDiscountEligible = true;
    }
    save.user.updatedAt = Date.now();
    ensureDevReferralRelation({
      referrerId: referrer.uid,
      referredUid: save.user.uid,
      referredNickname: save.user.nickname,
      linkedAt: save.user.referralLinkedAt,
    });
    persist();
    return ok('Referido vinculado.');
  },

  async getMyReferrals(): Promise<TransactionResponse> {
    const referrals = syncDevReferrerRelations(save.user.uid);
    const totalPendingMcm = round2(referrals.reduce((sum, r) => sum + r.pendingMcm, 0));
    const totalDailyShareEstimate = round2(
      referrals.reduce((sum, r) => sum + r.dailyShareEstimate, 0)
    );
    return ok('Referidos sincronizados.', {
      referrals,
      totalPendingMcm,
      totalDailyShareEstimate,
    });
  },

  async claimReferralProductionEarnings(): Promise<TransactionResponse> {
    const referrals = syncDevReferrerRelations(save.user.uid);
    const totalPendingMcm = round2(referrals.reduce((sum, r) => sum + r.pendingMcm, 0));
    if (totalPendingMcm <= 0) {
      return fail(i18n.t('shop.myReferralsNothingToClaim'));
    }

    const relations = loadDevReferralRelations();
    const claimedAt = getDevSimulatedNow();
    for (const member of referrals) {
      const id = devReferralRelationId(save.user.uid, member.referredUid);
      if (relations[id] && member.pendingMcm > 0) {
        relations[id].totalAccruedMcm = round2(
          (relations[id].totalAccruedMcm ?? 0) + relations[id].pendingMcm
        );
        relations[id].pendingMcm = 0;
        relations[id].lastAccrualAt = claimedAt;
      }
    }
    persistDevReferralRelations(relations);

    save.user.balance = round2(save.user.balance + totalPendingMcm);
    save.user.updatedAt = Date.now();
    persist();

    return ok(i18n.t('shop.myReferralsClaimed', { amount: totalPendingMcm }), {
      claimedMcm: totalPendingMcm,
      newBalance: save.user.balance,
    });
  },

  /** Solo desarrollo — crea un referido simulado con máquina y MCM pendiente */
  async simulateDevReferral(): Promise<TransactionResponse> {
    const now = Date.now();
    const simCount = listDevAccountEntries().filter((e) =>
      e.user.nickname?.startsWith('RefSim')
    ).length;
    const nickname = `RefSim${simCount + 1}`;
    const email = `refsim${simCount + 1}@local.dev`;

    const simSetups: Array<{ machine: MachineType }> = [
      { machine: 'Spark-V1' },
      { machine: 'Spark-V3' },
      { machine: 'Nebula-V1' },
      { machine: 'Nebula-V3' },
      { machine: 'TitanGrid-V2' },
      { machine: 'VoidRunner-V1' },
      { machine: 'GenesisPrime-V2' },
      { machine: 'Spark-V5' },
    ];
    const setup = simSetups[simCount % simSetups.length];

    const entry = ensureDevAccount(email);
    const linkedAt = now - REWARD_CYCLE_MS - 3_600_000;

    entry.user.nickname = nickname;
    entry.user.profileComplete = true;
    entry.user.referrerId = save.user.uid;
    entry.user.referralLinkedAt = linkedAt;
    entry.user.referralFirstMachinePointsGranted = true;
    entry.user.referralFirstMachineCouponRewardGranted = true;
    entry.user.updatedAt = now;

    const config = MACHINE_CONFIGS[setup.machine];
    if (!config) return fail(i18n.t('dev.invalidMachineType'));

    const asic: ASIC = {
      id: `${setup.machine}-sim-${now}`,
      type: setup.machine,
      level: config.level,
      status: 'active',
      durability: 100,
      maxDurability: 100,
      energyCost: config.energyCost,
      production: config.production,
      lastClaim: now,
      lastEnergyPaid: now,
      profitMultiplier: 1,
      createdAt: now,
      boughtAt: now,
      nextRepairDue: now + REPAIR_CYCLE_MS,
      totalEarned: 0,
    };
    entry.farm.asics.push(asic);
    const active = entry.farm.asics.filter((a) => a.status === 'active');
    entry.farm.totalProduction = round2(active.reduce((s, a) => s + a.production, 0));
    entry.farm.totalEnergyCost = round2(active.reduce((s, a) => s + a.energyCost, 0));
    entry.farm.updatedAt = now;

    save.user.referralPoints = (save.user.referralPoints ?? 0) + REFERRAL_POINTS_PER_REFERRAL;
    save.user.coupons = (save.user.coupons ?? 0) + REFERRAL_FIRST_MACHINE_COUPONS;
    save.user.updatedAt = now;

    pushDevNotification('referral_signup', { referralNickname: nickname });

    saveDevAccountEntry(entry);
    ensureDevReferralRelation({
      referrerId: save.user.uid,
      referredUid: entry.uid,
      referredNickname: nickname,
      linkedAt,
    });

    persist();

    const referrals = syncDevReferrerRelations(save.user.uid);
    const totalPendingMcm = round2(referrals.reduce((sum, r) => sum + r.pendingMcm, 0));
    const created = referrals.find((r) => r.referredUid === entry.uid);
    const pendingMcm = created?.pendingMcm ?? 0;

    return ok(
      i18n.t('dev.simulatedReferral', {
        nickname,
        pending: pendingMcm,
        machine: setup.machine,
      }),
      { referrals, totalPendingMcm, nickname, pendingMcm }
    );
  },

  async claimReferralReward(): Promise<TransactionResponse> {
    const points = save.user.referralPoints ?? 0;
    if (points < REFERRAL_POINTS_FOR_REWARD) {
      return fail(
        i18n.t('bank.referralPointsNeed', {
          current: points,
          required: REFERRAL_POINTS_FOR_REWARD,
        })
      );
    }

    const config = MACHINE_CONFIGS[REFERRAL_REWARD_MACHINE];
    if (!config) return fail(i18n.t('dev.invalidMachineType'));

    const now = Date.now();
    const asic: ASIC = {
      id: `${REFERRAL_REWARD_MACHINE}-${now}`,
      type: REFERRAL_REWARD_MACHINE,
      level: config.level,
      status: 'active',
      durability: 100,
      maxDurability: 100,
      energyCost: config.energyCost,
      production: config.production,
      lastClaim: now,
      lastEnergyPaid: now,
      profitMultiplier: 1,
      createdAt: now,
      boughtAt: now,
      nextRepairDue: now + REPAIR_CYCLE_MS,
      totalEarned: 0,
    };

    save.user.referralPoints = points - REFERRAL_POINTS_FOR_REWARD;
    const destination = addMachineToDevFarmOrInventory(asic);
    save.user.updatedAt = now;
    pushDevNotification('referral_reward', {
      machineType: REFERRAL_REWARD_MACHINE,
      pointsSpent: REFERRAL_POINTS_FOR_REWARD,
      pointsRemaining: save.user.referralPoints,
    });
    persist();

    return ok(
      i18n.t('bank.referralRewardClaimed', {
        machine: REFERRAL_REWARD_MACHINE,
        points: REFERRAL_POINTS_FOR_REWARD,
      }),
      {
        asicId: asic.id,
        referralPoints: save.user.referralPoints,
        machineType: REFERRAL_REWARD_MACHINE,
        destination,
      }
    );
  },

  /** Solo desarrollo — simula pasar 24 h (recompensas, reparaciones, etc.) */
  async advanceDevTime24h(): Promise<TransactionResponse> {
    const delta = REWARD_CYCLE_MS;
    for (const asic of save.farm.asics) {
      asic.lastClaim -= delta;
      asic.boughtAt -= delta;
      asic.createdAt -= delta;
      if (asic.lastEnergyPaid != null) asic.lastEnergyPaid -= delta;
      else ensureLastEnergyPaid(asic);
      if (asic.nextRepairDue) asic.nextRepairDue -= delta;
      if (asic.offlineSince != null) asic.offlineSince -= delta;
    }
    if (save.activeDisaster) {
      save.activeDisaster.startedAt -= delta;
      save.activeDisaster.endsAt -= delta;
      if (save.activeDisaster.lastSandstormRepairAt != null) {
        save.activeDisaster.lastSandstormRepairAt -= delta;
      }
      if (save.activeDisaster.lastBlizzardFreezeAt != null) {
        save.activeDisaster.lastBlizzardFreezeAt -= delta;
      }
      if (save.activeDisaster.lastTornadoGustAt != null) {
        save.activeDisaster.lastTornadoGustAt -= delta;
      }
      expireDisasterIfNeeded();
    }
    save.simulatedDayOffset = (save.simulatedDayOffset ?? 0) + 1;
    if (save.user.metaBotLastRunAt != null) {
      save.user.metaBotLastRunAt -= delta;
    }
    const newDisaster = maybeTriggerRandomDisaster();
    const metaBotResult = runDevMetaBot();
    persist();
    const claimable = save.farm.asics.filter((a) => canClaimMachineRewards(a)).length;
    const disasterMsg = newDisaster
      ? ` · ${DISASTER_ICONS[newDisaster.type]} ${getDisasterLabel(newDisaster.type)}`
      : '';
    const metaBotMsg = metaBotResult.ran
      ? ` · Meta Bot: ${metaBotResult.summary}`
      : isMetaBotActive(save.user.metaBotExpiresAt)
        ? ` · Meta Bot: ${metaBotResult.summary ?? 'skipped'}`
        : '';
    return ok(i18n.t('dev.simulated24h', { count: claimable, disaster: disasterMsg }) + metaBotMsg, {
      hoursAdvanced: 24,
      claimable,
      disaster: newDisaster?.type,
      metaBot: metaBotResult,
    });
  },

  async purchaseMetaBot(): Promise<TransactionResponse> {
    const now = Date.now();
    if (isMetaBotActive(save.user.metaBotExpiresAt, now)) {
      return ok(i18n.t('errors.server.metaBotAlreadyActive'), {
        metaBotExpiresAt: save.user.metaBotExpiresAt,
        newBalance: save.user.balance,
      });
    }
    save.user.metaBotExpiresAt = META_BOT_PERMANENT_EXPIRY;
    save.user.metaBotEnabled = true;
    persist();
    const initialRun = runDevMetaBot(now);
    return ok(i18n.t('errors.server.metaBotActivated'), {
      metaBotExpiresAt: save.user.metaBotExpiresAt,
      newBalance: save.user.balance,
      metaBotRun: initialRun,
    });
  },

  async syncMetaBot(): Promise<TransactionResponse> {
    if (!isMetaBotActive(save.user.metaBotExpiresAt)) {
      return fail(i18n.t('errors.server.metaBotPurchaseFailed'));
    }
    if (save.user.metaBotEnabled === false) {
      return fail(i18n.t('errors.server.metaBotDisabled'));
    }
    const result = runDevMetaBot();
    if (!result.ran) {
      if (result.summary === 'nothing_to_claim') {
        return ok(i18n.t('errors.server.metaBotNothingToClaim'), { summary: result });
      }
      if (result.summary === 'cooldown') {
        return ok(i18n.t('errors.server.metaBotAlreadyRan'), { summary: result });
      }
      return ok(i18n.t('errors.server.metaBotAlreadyRan'), { summary: result });
    }
    return ok(i18n.t('errors.server.metaBotRunComplete', { summary: result.summary ?? '' }), {
      summary: result,
    });
  },

  async setMetaBotEnabled(enabled: boolean): Promise<TransactionResponse> {
    if (!isMetaBotActive(save.user.metaBotExpiresAt)) {
      return fail(i18n.t('errors.server.metaBotPurchaseFailed'));
    }
    save.user.metaBotEnabled = enabled;
    persist();
    return ok(
      enabled ? i18n.t('errors.server.metaBotEnabled') : i18n.t('errors.server.metaBotDisabledMsg'),
      { metaBotEnabled: enabled }
    );
  },

  async setWorkerAvailability(availableAsWorker: boolean): Promise<TransactionResponse> {
    return ok(
      availableAsWorker
        ? i18n.t('errors.server.farmJobAvailable')
        : i18n.t('errors.server.farmJobUnavailable'),
      { availableAsWorker }
    );
  },

  async listFarmJobPlayers(
    _serverId: string,
    _search?: string
  ): Promise<TransactionResponse> {
    return ok('ok', { players: [] });
  },

  async requestFarmJob(_workerUid: string, _feeMcm: number): Promise<TransactionResponse> {
    return fail(i18n.t('errors.server.localOnly'));
  },

  async respondFarmJobRequest(_requestId: string, _accept: boolean): Promise<TransactionResponse> {
    return fail(i18n.t('errors.server.localOnly'));
  },

  async cancelFarmJob(_ownerUid?: string): Promise<TransactionResponse> {
    return fail(i18n.t('errors.server.localOnly'));
  },

  async getFarmJobsState(): Promise<TransactionResponse> {
    return ok('ok', {
      availableAsWorker: false,
      incoming: [],
      outgoing: [],
      myAssignmentAsOwner: null,
      myAssignmentsAsWorker: [],
    });
  },

  async runFarmJobTurn(_ownerUid: string): Promise<TransactionResponse> {
    return fail(i18n.t('errors.server.localOnly'));
  },

  async runFarmJobAction(
    _ownerUid: string,
    _action: 'energy' | 'claim' | 'repair'
  ): Promise<TransactionResponse> {
    return fail(i18n.t('errors.server.localOnly'));
  },

  async registerFcmToken(_token: string): Promise<TransactionResponse> {
    return ok(i18n.t('errors.server.fcmTokenRegistered'));
  },

  /** Solo desarrollo — forzar un desastre natural */
  async triggerDevDisaster(type: NaturalDisasterType): Promise<TransactionResponse> {
    clearDisasterFlagsFromAsics(save.farm.asics);
    startDisaster(type);
    persist();
    return ok(
      i18n.t('dev.disasterActivated', {
        icon: DISASTER_ICONS[type],
        name: getDisasterLabel(type),
      }),
      {
      type,
      endsAt: save.activeDisaster?.endsAt,
    });
  },

  /** Solo desarrollo — quitar el desastre activo */
  async clearDevDisaster(): Promise<TransactionResponse> {
    if (!save.activeDisaster) {
      return fail(i18n.t('dev.noActiveDisaster'));
    }
    const prev = save.activeDisaster.type;
    save.activeDisaster = undefined;
    clearDisasterFlagsFromAsics(save.farm.asics);
    persist();
    return ok(
      i18n.t('dev.disasterDeactivated', {
        icon: DISASTER_ICONS[prev],
        name: getDisasterLabel(prev),
      }),
      {
      cleared: true,
      previousType: prev,
    });
  },

  async activateDisasterCountermeasure(
    countermeasureId: DisasterCountermeasureId
  ): Promise<TransactionResponse> {
    if (!isDisasterActive() || !save.activeDisaster) {
      return fail(i18n.t('dev.noActiveDisaster'));
    }
    if (countermeasureBlocksActivation(save.activeDisaster.countermeasure, countermeasureId)) {
      return fail(i18n.t('disasters.countermeasures.alreadyActive'));
    }
    if (countermeasureId === 'storm_use_card') {
      return devGameApi.useStormShield();
    }
    if (countermeasureId === 'tornado_use_card') {
      return devGameApi.useTornadoShield();
    }
    if (countermeasureId === 'sandstorm_use_card') {
      return devGameApi.useSandstormShield();
    }
    if (countermeasureId === 'blizzard_use_card') {
      return devGameApi.useBlizzardShield();
    }
    if ((save.user.sandstormShieldUntil ?? 0) > Date.now()) {
      return fail(i18n.t('disasters.countermeasures.alreadyActive'));
    }
    if (!isCountermeasureValidForDisaster(countermeasureId, save.activeDisaster.type)) {
      return fail(i18n.t('disasters.countermeasures.invalid'));
    }

    const cost = calcCountermeasureCost(countermeasureId, save.farm.asics, save.user);
    if (!canAffordCountermeasure(cost, save.user)) {
      if (cost.type === 'coupons') {
        return fail(i18n.t('disasters.countermeasures.insufficientCoupons', { need: cost.coupons }));
      }
      if (cost.type === 'mcm') {
        return fail(i18n.t('disasters.countermeasures.insufficientMcm', { need: cost.mcm }));
      }
    }

    if (cost.mcm > 0) {
      save.user.balance -= cost.mcm;
    }
    if (cost.coupons > 0) {
      save.user.coupons -= cost.coupons;
    }

    save.activeDisaster.countermeasure = countermeasureId;
    save.activeDisaster.countermeasureActivatedAt = Date.now();
    applyCountermeasureActivation(countermeasureId, save.farm.asics);

    if (countermeasureId === 'sandstorm_emergency_repair') {
      for (const asic of save.farm.asics) {
        if (asic.status !== 'maintenance' && asic.durability >= 5) continue;
        asic.status = 'active';
        asic.nextRepairDue = Date.now() + REWARD_CYCLE_MS;
        applyLocalRepairVisual(asic);
      }
    }

    recalcFarmTotals(save.farm.asics);
    persist();
    return ok(i18n.t(`disasters.countermeasures.${countermeasureId}.activated`), {
      countermeasureId,
      cost,
    });
  },

  async purchaseFarmSlot(): Promise<TransactionResponse> {
    const extra = save.user.farmExtraSlots ?? 0;
    const price = getNextFarmSlotPrice(extra);
    if (save.user.balance < price) {
      return fail(i18n.t('farm.slots.shortfall', { amount: price - save.user.balance }));
    }
    save.user.balance = round2(save.user.balance - price);
    save.user.farmExtraSlots = extra + 1;
    persist();
    return ok(i18n.t('errors.server.farmSlotPurchased', { capacity: getFarmSlotCapacity(extra + 1) }), {
      farmExtraSlots: save.user.farmExtraSlots,
      slotCapacity: getFarmSlotCapacity(extra + 1),
      price,
      newBalance: save.user.balance,
    });
  },

  async buyAsic(machineType: MachineType, referralCode?: string): Promise<TransactionResponse> {
    const config = MACHINE_CONFIGS[machineType];
    if (!config) {
      return fail(i18n.t('dev.invalidMachineType'));
    }

    const isFirstMachineBefore = save.farm.asics.length === 0;
    let price = config.price;
    let appliedFirstPurchaseDiscount = false;

    if (isFirstMachineBefore && !save.user.referralFirstPurchaseDiscountUsed) {
      let referrerUid = save.user.referrerId;
      if (!referrerUid && referralCode) {
        const ref = findDevAccountByNickname(referralCode.trim());
        referrerUid = ref?.uid;
      }
      if (referrerUid && referrerUid !== save.user.uid) {
        const { isDevReferrerFirstPurchasePromoEnabled } = await import('./devAdminMock');
        if (
          isDevReferrerFirstPurchasePromoEnabled(referrerUid) ||
          save.user.referralFirstPurchaseDiscountEligible
        ) {
          appliedFirstPurchaseDiscount = true;
          price = round2(config.price * (1 - REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE));
        }
      }
    }

    if (save.user.balance < price) {
      return fail(i18n.t('dev.insufficientBalanceBuy'));
    }

    const now = Date.now();
    const asic: ASIC = {
      id: `${machineType}-${now}`,
      type: machineType,
      level: 1,
      status: 'active',
      durability: 100,
      maxDurability: 100,
      energyCost: config.energyCost,
      production: config.production,
      lastClaim: now,
      lastEnergyPaid: now,
      profitMultiplier: 1,
      createdAt: now,
      boughtAt: now,
      nextRepairDue: now + REPAIR_CYCLE_MS,
      totalEarned: 0,
    };

    save.user.balance -= price;
    if (appliedFirstPurchaseDiscount) {
      save.user.referralFirstPurchaseDiscountUsed = true;
      save.user.referralFirstPurchaseDiscountEligible = false;
    }
    const destination = addMachineToDevFarmOrInventory(asic);

    const isFirstMachine =
      destination === 'farm' && save.farm.asics.length === 1;
    const needsReferralCatchUp =
      !save.user.referralFirstMachinePointsGranted &&
      (!!save.user.referrerId || !!referralCode);
    if (isFirstMachine || needsReferralCatchUp) {
      let referrer: ReturnType<typeof findDevAccountByNickname> = null;
      if (referralCode) {
        const referrerNickname = referralCode.trim();
        if (NICKNAME_RE.test(referrerNickname) && referrerNickname !== save.user.nickname) {
          referrer = findDevAccountByNickname(referrerNickname);
        }
      }
      if (!referrer && save.user.referrerId) {
        referrer = findDevAccountByUid(save.user.referrerId);
      }
      if (referrer && referrer.uid !== save.user.uid) {
        if (!save.user.referralFirstMachinePointsGranted) {
          referrer.user.referralPoints =
            (referrer.user.referralPoints ?? 0) + REFERRAL_POINTS_PER_REFERRAL;
          save.user.referralFirstMachinePointsGranted = true;
          save.user.referrerId = referrer.uid;
          if (referrer.uid === save.user.uid) {
            pushDevNotification('referral_points', {
              points: REFERRAL_POINTS_PER_REFERRAL,
              totalPoints: referrer.user.referralPoints,
              referralNickname: save.user.nickname ?? '',
            });
          }
        }
        if (!save.user.referralFirstMachineCouponRewardGranted) {
          referrer.user.coupons =
            (referrer.user.coupons ?? 0) + REFERRAL_FIRST_MACHINE_COUPONS;
          save.user.referralFirstMachineCouponRewardGranted = true;
          if (referrer.uid === save.user.uid) {
            pushDevNotification('referral_coupons', {
              coupons: REFERRAL_FIRST_MACHINE_COUPONS,
              referralNickname: save.user.nickname ?? '',
            });
          }
        }
        referrer.user.updatedAt = Date.now();
        saveDevAccountEntry(referrer);
      }
    }

    if (save.user.referrerId) {
      if (!save.user.referralLinkedAt) {
        save.user.referralLinkedAt = Date.now();
      }
      ensureDevReferralRelation({
        referrerId: save.user.referrerId,
        referredUid: save.user.uid,
        referredNickname: save.user.nickname,
        linkedAt: save.user.referralLinkedAt,
      });
    }

    persist();
    return ok(i18n.t('errors.server.boughtMachine', { machineType }), {
      asicId: asic.id,
      newBalance: save.user.balance,
      machineType,
      destination,
    });
  },

  async buySurpriseBox(line: MachineLine, quantity = 1): Promise<TransactionResponse> {
    const box = SURPRISE_BOXES.find((b) => b.line === line);
    if (!box) return fail(i18n.t('dev.boxUnavailable'));

    const qty = Math.floor(quantity);
    if (![1, 3, 5, 10].includes(qty)) return fail(i18n.t('dev.invalidBoxQuantity'));

    const totalCost = box.price * qty;
    if (save.user.balance < totalCost) return fail(i18n.t('dev.insufficientBalanceBuy'));

    save.user.balance -= totalCost;
    addDevUnopenedBoxes(line, qty);
    persist();

    const label = qty === 1 ? box.name : `${qty}× ${box.name}`;
    return ok(i18n.t('inventory.toast.boxPurchased', { name: label }), {
      line,
      quantity: qty,
      totalCost,
      newBalance: save.user.balance,
      destination: 'inventory',
    });
  },

  async buyShopExtra(itemId: import('../config/shopExtrasCatalog').ShopExtraId): Promise<TransactionResponse> {
    const price = 50;
    if (save.user.balance < price) return fail(i18n.t('dev.insufficientBalanceBuy'));

    save.user.balance = round2(save.user.balance - price);
    const inv = ensureDevInventory();
    if (!inv.consumables) inv.consumables = {};
    inv.consumables[itemId] = (inv.consumables[itemId] ?? 0) + 1;
    inv.updatedAt = Date.now();
    persist();

    return ok(i18n.t('shop.extras.purchaseSuccess'), {
      itemId,
      price,
      newBalance: save.user.balance,
      owned: inv.consumables[itemId],
    });
  },

  async useTornadoShield(): Promise<TransactionResponse> {
    if (!isDisasterActive() || save.activeDisaster?.type !== 'tornado') {
      return fail(i18n.t('inventory.errors.tornadoShieldNoTornado'));
    }
    const priorCountermeasure = save.activeDisaster?.countermeasure;
    if (
      priorCountermeasure &&
      priorCountermeasure !== 'tornado_use_card' &&
      !isShelterCountermeasure(priorCountermeasure)
    ) {
      return fail(i18n.t('disasters.countermeasures.alreadyActive'));
    }
    if ((save.user.tornadoShieldUntil ?? 0) > Date.now()) {
      return fail(i18n.t('inventory.errors.tornadoShieldAlreadyActive'));
    }

    const inv = ensureDevInventory();
    const owned = inv.consumables?.tornado_shield ?? 0;
    if (owned <= 0) {
      return fail(i18n.t('inventory.errors.tornadoShieldMissing'));
    }

    inv.consumables!.tornado_shield = owned - 1;
    if (inv.consumables!.tornado_shield <= 0) {
      delete inv.consumables!.tornado_shield;
    }
    inv.updatedAt = Date.now();
    if (priorCountermeasure && isShelterCountermeasure(priorCountermeasure)) {
      resumeFromDisasterShelter(save.farm.asics);
    }
    applyTornadoShieldRestore(save.farm.asics);
    save.user.tornadoShieldUntil = save.activeDisaster!.endsAt;
    if (save.activeDisaster) {
      save.activeDisaster.countermeasure = 'tornado_use_card';
      save.activeDisaster.countermeasureActivatedAt = Date.now();
    }
    recalcFarmTotals(save.farm.asics);
    persist();
    return ok(i18n.t('disasters.countermeasures.tornado_use_card.activated'), {
      tornadoShieldUntil: save.user.tornadoShieldUntil,
      remaining: inv.consumables?.tornado_shield ?? 0,
    });
  },

  async useStormShield(): Promise<TransactionResponse> {
    if (!isDisasterActive() || save.activeDisaster?.type !== 'storm') {
      return fail(i18n.t('inventory.errors.stormShieldNoStorm'));
    }
    const priorCountermeasure = save.activeDisaster?.countermeasure;
    if (
      priorCountermeasure &&
      priorCountermeasure !== 'storm_use_card' &&
      !isShelterCountermeasure(priorCountermeasure)
    ) {
      return fail(i18n.t('disasters.countermeasures.alreadyActive'));
    }
    if ((save.user.stormShieldUntil ?? 0) > Date.now()) {
      return fail(i18n.t('inventory.errors.stormShieldAlreadyActive'));
    }

    const inv = ensureDevInventory();
    const owned = inv.consumables?.storm_shield ?? 0;
    if (owned <= 0) {
      return fail(i18n.t('inventory.errors.stormShieldMissing'));
    }

    inv.consumables!.storm_shield = owned - 1;
    if (inv.consumables!.storm_shield <= 0) {
      delete inv.consumables!.storm_shield;
    }
    inv.updatedAt = Date.now();
    if (priorCountermeasure && isShelterCountermeasure(priorCountermeasure)) {
      resumeFromDisasterShelter(save.farm.asics);
    }
    save.user.stormShieldUntil = save.activeDisaster!.endsAt;
    if (save.activeDisaster) {
      save.activeDisaster.countermeasure = 'storm_use_card';
      save.activeDisaster.countermeasureActivatedAt = Date.now();
    }
    persist();

    return ok(i18n.t('disasters.countermeasures.storm_use_card.activated'), {
      stormShieldUntil: save.user.stormShieldUntil,
      remaining: inv.consumables?.storm_shield ?? 0,
    });
  },

  async useBlizzardShield(): Promise<TransactionResponse> {
    if (!isDisasterActive() || save.activeDisaster?.type !== 'blizzard') {
      return fail(i18n.t('inventory.errors.blizzardShieldNoBlizzard'));
    }
    const priorCountermeasure = save.activeDisaster?.countermeasure;
    if (
      priorCountermeasure &&
      priorCountermeasure !== 'blizzard_use_card' &&
      !isShelterCountermeasure(priorCountermeasure)
    ) {
      return fail(i18n.t('disasters.countermeasures.alreadyActive'));
    }
    if ((save.user.blizzardShieldUntil ?? 0) > Date.now()) {
      return fail(i18n.t('inventory.errors.blizzardShieldAlreadyActive'));
    }

    const inv = ensureDevInventory();
    const owned = inv.consumables?.blizzard_shield ?? 0;
    if (owned <= 0) {
      return fail(i18n.t('inventory.errors.blizzardShieldMissing'));
    }

    inv.consumables!.blizzard_shield = owned - 1;
    if (inv.consumables!.blizzard_shield <= 0) {
      delete inv.consumables!.blizzard_shield;
    }
    inv.updatedAt = Date.now();
    applyBlizzardHeatingUnfreeze(save.farm.asics);
    save.user.blizzardShieldUntil = save.activeDisaster!.endsAt;
    if (save.activeDisaster) {
      save.activeDisaster.countermeasure = 'blizzard_use_card';
      save.activeDisaster.countermeasureActivatedAt = Date.now();
    }
    recalcFarmTotals(save.farm.asics);
    persist();
    return ok(i18n.t('disasters.countermeasures.blizzard_use_card.activated'), {
      blizzardShieldUntil: save.user.blizzardShieldUntil,
      remaining: inv.consumables?.blizzard_shield ?? 0,
    });
  },

  async useSandstormShield(): Promise<TransactionResponse> {
    if (!isDisasterActive() || save.activeDisaster?.type !== 'sandstorm') {
      return fail(i18n.t('inventory.errors.sandstormShieldNoSandstorm'));
    }
    const priorCountermeasure = save.activeDisaster?.countermeasure;
    if (
      priorCountermeasure &&
      priorCountermeasure !== 'sandstorm_use_card' &&
      !isShelterCountermeasure(priorCountermeasure)
    ) {
      return fail(i18n.t('disasters.countermeasures.alreadyActive'));
    }
    if ((save.user.sandstormShieldUntil ?? 0) > Date.now()) {
      return fail(i18n.t('inventory.errors.sandstormShieldAlreadyActive'));
    }

    const inv = ensureDevInventory();
    const owned = inv.consumables?.sandstorm_shield ?? 0;
    if (owned <= 0) {
      return fail(i18n.t('inventory.errors.sandstormShieldMissing'));
    }

    inv.consumables!.sandstorm_shield = owned - 1;
    if (inv.consumables!.sandstorm_shield <= 0) {
      delete inv.consumables!.sandstorm_shield;
    }
    inv.updatedAt = Date.now();
    if (priorCountermeasure && isShelterCountermeasure(priorCountermeasure)) {
      resumeFromDisasterShelter(save.farm.asics);
    }
    save.user.sandstormShieldUntil = save.activeDisaster!.endsAt;
    if (save.activeDisaster) {
      save.activeDisaster.countermeasure = 'sandstorm_use_card';
      save.activeDisaster.countermeasureActivatedAt = Date.now();
    }
    persist();
    return ok(i18n.t('disasters.countermeasures.sandstorm_use_card.activated'), {
      sandstormShieldUntil: save.user.sandstormShieldUntil,
      remaining: inv.consumables?.sandstorm_shield ?? 0,
    });
  },

  async openSurpriseBox(line: MachineLine, quantity = 1): Promise<TransactionResponse> {
    const qty = Math.floor(quantity);
    if (![1, 3, 5, 10].includes(qty)) return fail(i18n.t('dev.invalidBoxQuantity'));

    const inv = ensureDevInventory();
    const available = inv.unopenedBoxes[line] ?? 0;
    if (available < qty) {
      return fail(i18n.t('inventory.errors.notEnoughBoxes', { count: available }));
    }

    const rolls = [];
    if (!save.user.fragments) save.user.fragments = {};
    for (let i = 0; i < qty; i++) {
      const boxRolls = rollSurpriseBox(line);
      rolls.push(...boxRolls);
      for (const roll of boxRolls) {
        save.user.fragments[roll.fragmentId] = (save.user.fragments[roll.fragmentId] ?? 0) + 1;
      }
    }

    const remaining = available - qty;
    if (remaining > 0) {
      inv.unopenedBoxes[line] = remaining;
    } else {
      delete inv.unopenedBoxes[line];
    }
    inv.updatedAt = Date.now();
    persist();

    return ok(i18n.t('errors.server.openedBox', { name: String(qty), summary: formatBoxRollSummary(rolls) }), {
      rolls,
      quantity: qty,
      line,
      fragments: { ...save.user.fragments },
      unopenedBoxes: { ...inv.unopenedBoxes },
    });
  },

  async deployMachineFromInventory(asicId: string): Promise<TransactionResponse> {
    if (!canAddMachineToFarm(save.farm.asics.length, save.user.farmExtraSlots)) {
      return fail(i18n.t('farm.slots.full'));
    }
    const inv = ensureDevInventory();
    const idx = inv.machines.findIndex((m) => m.id === asicId);
    if (idx < 0) return fail(i18n.t('inventory.errors.machineNotFound'));

    const [asic] = inv.machines.splice(idx, 1);
    const resumed = resumeAsicFromInventory(asic);
    save.farm.asics.push(resumed);
    recalcFarmTotals(save.farm.asics);
    inv.updatedAt = Date.now();
    persist();

    return ok(i18n.t('inventory.toast.deployed'), {
      asicId,
      destination: 'farm',
      machineType: asic.type,
    });
  },

  async storeMachineInInventory(asicId: string): Promise<TransactionResponse> {
    const listed = save.marketplaceListings?.some((l) => l.asic.id === asicId);
    if (listed) return fail(i18n.t('dev.cancelBeforeSend'));

    const idx = save.farm.asics.findIndex((a) => a.id === asicId);
    if (idx < 0) return fail(i18n.t('errors.server.asicNotFound'));

    const asic = save.farm.asics[idx];
    if (asic.disasterPaused) {
      return fail(i18n.t('inventory.errors.resumeBeforeStore'));
    }

    save.farm.asics.splice(idx, 1);
    recalcFarmTotals(save.farm.asics);
    const inv = ensureDevInventory();
    inv.machines.push(pauseAsicForInventory(asic));
    inv.updatedAt = Date.now();
    persist();

    return ok(i18n.t('inventory.toast.stored'), {
      asicId,
      destination: 'inventory',
      machineType: asic.type,
    });
  },

  async buyLootRouletteSpin(tierId: string): Promise<TransactionResponse> {
    const tier = getLootRouletteTier(tierId);
    if (!tier) return fail(i18n.t('errors.server.rouletteUnavailable'));

    if (save.user.balance < tier.price) {
      return fail(i18n.t('dev.insufficientBalanceBuy'));
    }

    const spendBefore = save.user.lootRouletteSpendSinceMachine ?? 0;
    const reward = rollLootRewardForTier(tier, spendBefore);
    if (!save.user.fragments) save.user.fragments = {};

    let boxRolls: ReturnType<typeof rollLootRouletteBox> | undefined;
    let asicId: string | undefined;
    let machineType: MachineType | undefined;
    let destination: 'farm' | 'inventory' | undefined;

    if (reward.kind === 'fragment' && reward.fragmentId) {
      save.user.fragments[reward.fragmentId] =
        (save.user.fragments[reward.fragmentId] ?? 0) + 1;
    } else if (reward.kind === 'box' && reward.boxLine) {
      addDevUnopenedBoxes(reward.boxLine, 1);
      destination = 'inventory';
    } else if (reward.kind === 'machine' && reward.machineType) {
      const config = MACHINE_CONFIGS[reward.machineType];
      if (!config) return fail(i18n.t('dev.invalidMachineType'));

      const now = Date.now();
      machineType = reward.machineType;
      asicId = `${machineType}-${now}`;
      destination = addMachineToDevFarmOrInventory({
        id: asicId,
        type: machineType,
        level: 1,
        status: 'active',
        durability: 100,
        maxDurability: 100,
        energyCost: config.energyCost,
        production: config.production,
        lastClaim: now,
        lastEnergyPaid: now,
        profitMultiplier: 1,
        createdAt: now,
        boughtAt: now,
        nextRepairDue: now + REPAIR_CYCLE_MS,
        totalEarned: 0,
      });
    }

    save.user.balance -= tier.price;
    save.user.lootRouletteSpendSinceMachine = nextLootRouletteSpend(
      spendBefore,
      tier.price,
      reward.kind === 'machine'
    );
    persist();

    return ok(i18n.t('errors.server.lootSpinWon', { label: reward.label }), {
      tierId: tier.id,
      reward,
      boxRolls,
      asicId,
      machineType,
      destination,
      newBalance: save.user.balance,
      fragments: { ...save.user.fragments },
    });
  },

  async repairAsic(asicId: string): Promise<TransactionResponse> {
    const asic = save.farm.asics.find((a) => a.id === asicId);
    if (!asic) {
      return fail(i18n.t('dev.machineNotFound'));
    }
    const config = MACHINE_CONFIGS[asic.type];
    if (!config) {
      return fail(i18n.t('dev.configNotFound'));
    }
    if (save.user.balance < config.repairCost) {
      return fail(i18n.t('dev.insufficientRepair'));
    }

    save.user.balance -= config.repairCost;
    asic.status = 'active';
    asic.nextRepairDue = Date.now() + REPAIR_CYCLE_MS;
    applyLocalRepairVisual(asic);
    recalcFarmTotals(save.farm.asics);
    persist();
    return ok(i18n.t('errors.server.machineRepaired'), { asicId, newBalance: save.user.balance });
  },

  async payEnergy(asicIds?: string[], useCoupons = true): Promise<TransactionResponse> {
    refreshFarmEnergyState();

    const targets = selectEnergyPaymentTargets(save.farm.asics, asicIds, {
      includeOffline: !asicIds?.length,
    });

    if (targets.length === 0) {
      return fail(i18n.t('dev.noMachinesNeedEnergy'));
    }

    let total = targets.reduce((s, a) => s + a.energyCost, 0);
    total = round2(total * disasterEnergyMultiplier());

    const payment = splitFarmEnergyPayment(
      total,
      save.user.balance,
      save.user.coupons,
      useCoupons,
      asicIds
    );
    if ('error' in payment) {
      return fail(i18n.t('dev.insufficientEnergy'));
    }

    const { couponsUsed, balanceDeduction } = payment;

    const now = Date.now();
    save.user.balance = round2(save.user.balance - balanceDeduction);
    save.user.coupons -= couponsUsed;
    for (const a of targets) {
      applyEnergyPayment(a, now);
    }
    recalcFarmTotals(save.farm.asics);
    persist();
    const maxPrepaid = Math.max(0, ...targets.map((a) => getPrepaidEnergyDays(a, now)));
    const extra =
      maxPrepaid > 1 ? i18n.t('errors.server.energyPaidExtra', { days: maxPrepaid }) : '';
    const message =
      disasterEnergyMultiplier() > 1
        ? i18n.t('errors.server.energyPaidBlizzard', { extra })
        : i18n.t('errors.server.energyPaidDev', { note: '', extra });
    return ok(message, { totalEnergyCost: balanceDeduction, couponsUsed, powered: targets.length });
  },

  /** Reanudar minería congelada por nevada */
  async resumeMining(asicId: string): Promise<TransactionResponse> {
    if (!isDisasterActive() || save.activeDisaster?.type !== 'blizzard') {
      return fail(i18n.t('dev.blizzardOnly'));
    }
    const cm = save.activeDisaster.countermeasure;
    if (cm && isShelterCountermeasure(cm)) {
      return fail(i18n.t('disasters.countermeasures.shelterBlocksResume'));
    }
    if (cm === 'blizzard_use_card' || (save.user.blizzardShieldUntil ?? 0) > Date.now()) {
      return fail(i18n.t('disasters.countermeasures.heatingNoResume'));
    }
    const asic = save.farm.asics.find((a) => a.id === asicId);
    if (!asic) {
      return fail(i18n.t('dev.machineNotFound'));
    }
    if (!asic.disasterPaused) {
      return fail(i18n.t('dev.notFrozen'));
    }
    if (asic.durability < 5) {
      return fail(i18n.t('dev.repairBeforeResume'));
    }
    asic.disasterPaused = false;
    resumeOfflinePause(asic);
    asic.status = 'active';
    recalcFarmTotals(save.farm.asics);
    persist();
    return ok(i18n.t('errors.server.miningResumed'), { asicId });
  },

  async claimRewards(asicIds?: string[]): Promise<TransactionResponse> {
    refreshFarmEnergyState();
    const now = Date.now();
    let totalRewards = 0;

    for (const asic of save.farm.asics) {
      const shouldClaim = !asicIds?.length || asicIds.includes(asic.id);
      if (shouldClaim && canClaimMachineRewards(asic, now)) {
        const reward = calcLocalClaimReward(asic, disasterProductionMultiplier());
        totalRewards += reward;
        asic.totalEarned = (asic.totalEarned ?? 0) + reward;
        applyClaimWear(asic);
        asic.lastClaim = now;
      }
    }

    if (totalRewards === 0) {
      const needsEnergy = save.farm.asics.some(
        (a) =>
          (!asicIds?.length || asicIds.includes(a.id)) &&
          getClaimBlockReason(a, now) === 'Paga energía antes de reclamar'
      );
      return fail(
        needsEnergy
          ? i18n.t('dev.payEnergyBeforeClaim')
          : i18n.t('dev.nothingToClaim')
      );
    }

    save.user.balance += totalRewards;
    recalcFarmTotals(save.farm.asics);
    persist();
    return ok(i18n.t('errors.server.rewardsClaimedDev'), { totalRewards, newBalance: save.user.balance });
  },

  async fuseMachines(machineType: import('../types').MachineType): Promise<TransactionResponse> {
    const normalized = normalizeFusableType(machineType) ?? machineType;
    const legacyMatch = machineType === 'AntMiner-Alpha' ? 'AntMiner-Alpha' : normalized;

    const fusionType =
      getEvolutionTarget(normalized) ??
      FUSION_BY_BASE[machineType] ??
      FUSION_BY_BASE[legacyMatch];

    if (!fusionType || !MACHINE_CONFIGS[fusionType]) {
      return fail(i18n.t('dev.cannotEvolveMore'));
    }

    const fusionConfig = MACHINE_CONFIGS[fusionType];
    const line = getMachineLine(normalized);
    const legacyMap = line ? getLegacyMapForLine(line) : {};
    const sourceTypes = new Set([
      machineType,
      normalized,
      ...Object.entries(legacyMap)
        .filter(([, v]) => v === normalized)
        .map(([k]) => k),
    ]);

    const eligible = save.farm.asics.filter(
      (a) => sourceTypes.has(a.type) && a.status === 'active'
    );
    if (eligible.length < 2) {
      return fail(i18n.t('dev.needTwoActive'));
    }

    const fragId = getRequiredFragmentId(normalized);
    if (!fragId) {
      return fail(i18n.t('dev.fragmentUndetermined'));
    }
    if (line && seriesUsesFragments(line)) {
      if (!save.user.fragments) save.user.fragments = {};
      const owned = save.user.fragments[fragId] ?? 0;
      if (owned < FRAGMENTS_REQUIRED_FOR_EVOLUTION) {
        return fail(
          i18n.t('errors.server.needFragments', {
            required: FRAGMENTS_REQUIRED_FOR_EVOLUTION,
            fragment: getEvolutionFragmentLabel(normalized),
            owned,
          })
        );
      }
      save.user.fragments[fragId] = owned - FRAGMENTS_REQUIRED_FOR_EVOLUTION;
    }

    const evolutionCost = calcEvolutionFuseCost(fusionConfig.production);
    if (save.user.balance < evolutionCost) {
      return fail(
        i18n.t('machine.stats.needEvolutionMcm', { cost: evolutionCost })
      );
    }

    save.user.balance = round2(save.user.balance - evolutionCost);

    const toFuse = eligible.slice(0, 2);
    const ids = new Set(toFuse.map((a) => a.id));

    const now = Date.now();
    const fused: ASIC = {
      id: `${fusionType}-${now}`,
      type: fusionType as import('../types').MachineType,
      level: fusionConfig.level,
      status: 'active',
      durability: 100,
      maxDurability: 100,
      energyCost: fusionConfig.energyCost,
      production: fusionConfig.production,
      lastClaim: now,
      lastEnergyPaid: now,
      profitMultiplier: 1,
      createdAt: now,
      boughtAt: now,
      nextRepairDue: now + REPAIR_CYCLE_MS,
      totalEarned: 0,
    };

    save.farm.asics = [...save.farm.asics.filter((a) => !ids.has(a.id)), fused];
    recalcFarmTotals(save.farm.asics);
    persist();
    return ok(i18n.t('errors.server.fusedInto', { type: fusionType }), {
      fusionType,
      asicId: fused.id,
      evolutionCost,
      newBalance: save.user.balance,
    });
  },

  async sellAsicToSystem(asicId: string): Promise<TransactionResponse> {
    const listed = save.marketplaceListings?.some((l) => l.asic.id === asicId);
    if (listed) {
      return fail(i18n.t('dev.cancelListingFirst'));
    }
    const idx = save.farm.asics.findIndex((a) => a.id === asicId);
    if (idx < 0) {
      return fail(i18n.t('dev.machineNotInFarm'));
    }
    const asic = save.farm.asics[idx];
    if (asic.disasterPaused) {
      return fail(i18n.t('dev.resumeBeforeSell'));
    }
    if (!canSellToSystemNow(asic)) {
      return fail(i18n.t('dev.waitBeforeSystemSell'));
    }
    const buybackPrice = getSystemBuybackPrice(asic.type);
    if (buybackPrice <= 0) {
      return fail(i18n.t('dev.cannotSellToSystem'));
    }
    save.user.balance = round2(save.user.balance + buybackPrice);
    save.farm.asics = save.farm.asics.filter((a) => a.id !== asicId);
    recalcFarmTotals(save.farm.asics);
    recordUserTransaction({
      type: 'marketplace_sale',
      amountMcm: buybackPrice,
      machineType: asic.type,
      asicId,
      createdAt: Date.now(),
    });
    persist();
    return ok(i18n.t('errors.server.systemSellSuccess', { price: buybackPrice }), {
      asicId,
      buybackPrice,
      newBalance: save.user.balance,
    });
  },

  async listAsicForSale(asicId: string, askingPrice: number): Promise<TransactionResponse> {
    if (!Number.isFinite(askingPrice) || askingPrice <= 0) {
      return fail(i18n.t('dev.invalidPrice'));
    }
    const listed = save.marketplaceListings?.some((l) => l.asic.id === asicId);
    if (listed) {
      return fail(i18n.t('dev.alreadyListed'));
    }
    const idx = save.farm.asics.findIndex((a) => a.id === asicId);
    if (idx < 0) {
      return fail(i18n.t('dev.machineNotInFarm'));
    }
    const asic = save.farm.asics[idx];
    if (asic.disasterPaused) {
      return fail(i18n.t('dev.resumeBeforeSell'));
    }
    if (!canSellToSystemNow(asic)) {
      return fail(i18n.t('dev.waitBeforeSystemSell'));
    }
    const breakdown = suggestMarketplacePrice(asic);
    const listing: MarketplaceListing = {
      id: `listing-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      sellerId: DEV_PLAYER_UID,
      sellerEmail: DEV_PLAYER_EMAIL,
      asic: cloneAsic(asic),
      askingPrice: round2(askingPrice),
      suggestedPrice: breakdown.suggestedPrice,
      listedAt: Date.now(),
    };
    if (!save.marketplaceListings) save.marketplaceListings = [];
    save.marketplaceListings.push(listing);
    save.farm.asics = save.farm.asics.filter((a) => a.id !== asicId);
    recalcFarmTotals(save.farm.asics);
    persist();
    return ok(i18n.t('errors.server.listingPublished'), {
      listingId: listing.id,
      askingPrice: listing.askingPrice,
      suggestedPrice: listing.suggestedPrice,
    });
  },

  async cancelMarketplaceListing(listingId: string): Promise<TransactionResponse> {
    const listings = save.marketplaceListings ?? [];
    const i = listings.findIndex((l) => l.id === listingId);
    if (i < 0) {
      return fail(i18n.t('dev.listingNotFound'));
    }
    const listing = listings[i];
    if (listing.sellerId !== DEV_PLAYER_UID) {
      return fail(i18n.t('dev.cancelOwnOnly'));
    }
    const destination = addMachineToDevFarmOrInventory(cloneAsic(listing.asic));
    save.marketplaceListings = listings.filter((l) => l.id !== listingId);
    persist();
    return ok(
      destination === 'inventory'
        ? i18n.t('inventory.toast.listingCancelledToInventory')
        : i18n.t('errors.server.listingCancelled'),
      { asicId: listing.asic.id, destination }
    );
  },

  async buyMarketplaceListing(listingId: string): Promise<TransactionResponse> {
    const listings = save.marketplaceListings ?? [];
    const listing = listings.find((l) => l.id === listingId);
    if (!listing) {
      return fail(i18n.t('dev.listingNotFound'));
    }
    if (listing.sellerId === DEV_PLAYER_UID) {
      return fail(i18n.t('dev.cannotBuyOwn'));
    }
    if (save.user.balance < listing.askingPrice) {
      return fail(i18n.t('dev.insufficientBalanceBuy'));
    }
    save.user.balance = round2(save.user.balance - listing.askingPrice);
    const purchased = cloneAsic(listing.asic);
    purchased.id = `${purchased.type}-bought-${Date.now()}`;
    purchased.boughtAt = Date.now();
    normalizeAsicClaimTimer(purchased);
    ensureLastEnergyPaid(purchased);
    const destination = addMachineToDevFarmOrInventory(purchased);
    save.marketplaceListings = listings.filter((l) => l.id !== listingId);
    recordUserTransaction({
      type: 'marketplace_purchase',
      amountMcm: listing.askingPrice,
      machineType: listing.asic.type,
      listingId,
      asicId: purchased.id,
      createdAt: Date.now(),
    });
    persist();
    return ok(
      destination === 'inventory'
        ? i18n.t('inventory.toast.purchaseToInventory')
        : i18n.t('errors.server.purchaseComplete'),
      {
      asicId: purchased.id,
      price: listing.askingPrice,
      newBalance: save.user.balance,
      destination,
    });
  },

  async transferAsic(asicId: string, recipientEmail: string): Promise<TransactionResponse> {
    const trimmed = recipientEmail.trim();
    if (!isValidTransferRecipient(trimmed)) {
      return fail(i18n.t('dev.invalidRecipient'));
    }

    let email: string;
    if (trimmed.includes('@')) {
      email = normalizeTransferEmail(trimmed);
    } else {
      if (save.user.nickname?.toLowerCase() === trimmed.toLowerCase()) {
        return fail(i18n.t('dev.cannotSendSelf'));
      }
      const peer = findDevAccountByNickname(trimmed);
      if (!peer) {
        return fail(i18n.t('errors.server.recipientNotFound'));
      }
      email = peer.email;
    }

    if (email === normalizeTransferEmail(DEV_PLAYER_EMAIL)) {
      return fail(i18n.t('dev.cannotSendSelf'));
    }
    const listed = save.marketplaceListings?.some((l) => l.asic.id === asicId);
    if (listed) {
      return fail(i18n.t('dev.cancelBeforeSend'));
    }
    const idx = save.farm.asics.findIndex((a) => a.id === asicId);
    if (idx < 0) {
      return fail(i18n.t('dev.machineNotInFarm'));
    }
    const asic = save.farm.asics[idx];
    if (asic.disasterPaused) {
      return fail(i18n.t('dev.resumeBeforeSell'));
    }
    const fee = getMachineTransferFee(asic.type);
    if (fee <= 0) {
      return fail(i18n.t('dev.feeCalcFailed'));
    }
    if (save.user.balance < fee) {
      return fail(i18n.t('dev.insufficientTransferFee', { fee }));
    }

    let recipientUid = email;
    let recipientLabel = email;
    const peerEntry =
      (trimmed.includes('@') ? null : findDevAccountByNickname(trimmed)) ??
      listDevAccountEntries().find((entry) => entry.email === email) ??
      findDevAccountByUid(email);
    if (peerEntry) {
      recipientUid = peerEntry.uid;
      recipientLabel = trimmed.includes('@') ? email : trimmed;
      if (!canAddMachineToFarm(peerEntry.farm.asics.length, peerEntry.user.farmExtraSlots)) {
        return fail(i18n.t('farm.slots.full'));
      }
    }

    save.user.balance = round2(save.user.balance - fee);
    save.farm.asics = save.farm.asics.filter((a) => a.id !== asicId);
    recalcFarmTotals(save.farm.asics);
    persist();

    const { createDevMachineTransferRequest } = await import('./devAdminMock');
    createDevMachineTransferRequest({
      senderUid: save.user.uid,
      senderEmail: save.user.email,
      recipientUid,
      recipientEmail: email,
      recipientLabel,
      originalAsicId: asicId,
      asicType: asic.type,
      asicLevel: asic.level,
      asicStatus: asic.status,
      fee,
      asic,
    });

    const displayRecipient = trimmed.includes('@') ? email : trimmed;
    return ok(i18n.t('errors.server.transferPending', { email: displayRecipient, fee }), {
      fee,
      recipientEmail: email,
      asicType: asic.type,
      newBalance: save.user.balance,
    });
  },

  async sendMcm(recipientInput: string, amountMcm: number): Promise<TransactionResponse> {
    const trimmed = recipientInput.trim();
    if (!isValidTransferRecipient(trimmed)) {
      return fail(i18n.t('errors.server.invalidRecipient'));
    }
    const amount = round2(amountMcm);
    if (amount < 1 || amount > 100_000) {
      return fail(i18n.t('errors.server.invalidMcmTransferAmount'));
    }
    if (save.user.balance < amount) {
      return fail(i18n.t('errors.server.insufficientBalance'));
    }

    const eligibility = getMcmTransferEligibility(save.user.createdAt, {
      bypassAgeLock: save.user.mcmTransferBypassAgeLock === true,
    });
    if (!eligibility.allowed) {
      return fail(
        i18n.t('errors.server.mcmTransferAgeLock', { days: eligibility.daysRemaining })
      );
    }

    let peerEmail: string;
    let peerLabel: string;
    if (trimmed.includes('@')) {
      peerEmail = normalizeTransferEmail(trimmed);
      peerLabel = peerEmail;
    } else {
      if (save.user.nickname?.toLowerCase() === trimmed.toLowerCase()) {
        return fail(i18n.t('errors.server.cannotSendSelf'));
      }
      const peer = findDevAccountByNickname(trimmed);
      if (!peer) {
        return fail(i18n.t('errors.server.recipientNotFound'));
      }
      peerEmail = peer.email;
      peerLabel = trimmed;
    }

    if (peerEmail === normalizeTransferEmail(DEV_PLAYER_EMAIL)) {
      return fail(i18n.t('errors.server.cannotSendSelf'));
    }

    const peerEntry = ensureDevAccount(peerEmail);
    peerEntry.user.balance = round2(peerEntry.user.balance + amount);
    peerEntry.user.updatedAt = Date.now();
    saveDevAccountEntry(peerEntry);

    save.user.balance = round2(save.user.balance - amount);
    save.user.updatedAt = Date.now();
    recordUserTransaction({
      type: 'mcm_transfer_sent',
      amountMcm: amount,
      description: peerLabel,
      createdAt: Date.now(),
    });
    persist();
    return ok(i18n.t('errors.server.sendMcmSuccess', { amount, recipient: peerLabel }), {
      amountMcm: amount,
      recipientLabel: peerLabel,
      newBalance: save.user.balance,
    });
  },

  async completeUserProfile(payload: {
    nickname: string;
    birthdate: string;
    nationality: string;
  }): Promise<TransactionResponse> {
    save.user.nickname = payload.nickname;
    save.user.birthdate = payload.birthdate;
    save.user.nationality = payload.nationality;
    save.user.profileComplete = true;
    save.user.updatedAt = Date.now();
    persist();
    return ok(i18n.t('errors.server.profileSaved'), { nickname: payload.nickname });
  },

  async markAreaTutorialSeen(areaId: string): Promise<TransactionResponse> {
    if (!save.user.tutorialAreasSeen) save.user.tutorialAreasSeen = {};
    save.user.tutorialAreasSeen[areaId] = true;
    save.user.updatedAt = Date.now();
    persist();
    return ok(i18n.t('errors.server.tutorialSaved'));
  },

  async completeTutorial(): Promise<TransactionResponse> {
    if (!save.user.tutorialAreasSeen) save.user.tutorialAreasSeen = {};
    for (const areaId of ['bank', 'shop', 'farm', 'fusion', 'marketplace']) {
      save.user.tutorialAreasSeen[areaId] = true;
    }
    save.user.tutorialCompleted = true;
    save.user.updatedAt = Date.now();
    persist();
    return ok(i18n.t('errors.server.tutorialSaved'));
  },

  async createCryptoDeposit(
    _payload?: import('../types').CreateCryptoDepositRequest
  ): Promise<TransactionResponse> {
    return fail(i18n.t('dev.cryptoProdOnly'));
  },

  async regenerateCryptoDeposit(
    _payload?: import('../types').RegenerateCryptoDepositRequest
  ): Promise<TransactionResponse> {
    return fail(i18n.t('dev.cryptoProdOnly'));
  },

  async syncCryptoDeposit(_depositId: string): Promise<TransactionResponse> {
    return fail(i18n.t('dev.cryptoProdOnly'));
  },

  async getCryptoPaymentConfig(): Promise<TransactionResponse> {
    const min = 4;
    return ok('Dev', {
      sandbox: false,
      mode: 'live',
      minDepositUsd: min,
      minPerAsset: { USDT_BSC: min, BTC: min },
      maxDepositUsd: 5000,
    });
  },

  async checkAdminAccess(): Promise<TransactionResponse & { data?: { isAdmin: boolean } }> {
    const { devAdminAccessAllowed } = await import('./devAdminMock');
    return ok('', { isAdmin: devAdminAccessAllowed() });
  },

  async getAdminDashboard(payload?: {
    search?: string;
    loadAll?: boolean;
    sortBy?: import('../types/admin').AdminUserSortKey;
    sortDirection?: import('../types/admin').AdminUserSortDirection;
  }): Promise<TransactionResponse & { data?: import('../types/admin').AdminDashboardData }> {
    const { getDevAdminDashboard } = await import('./devAdminMock');
    return ok('', getDevAdminDashboard(payload));
  },

  async getAdminCustodySnapshot(
    _mcmInCirculation?: number
  ): Promise<
    TransactionResponse & { data?: { custody: import('../types/admin').AdminCustodyAlert } }
  > {
    const { getDevAdminDashboard } = await import('./devAdminMock');
    const dashboard = getDevAdminDashboard();
    const custody = dashboard.aggregates?.custody;
    if (!custody) return fail(i18n.t('admin.errors.custodyFailed'));
    return ok('', { custody: { ...custody, fetchedAt: Date.now() } });
  },

  async getAdminUserDetail(
    uid: string
  ): Promise<TransactionResponse & { data?: import('../types/admin').AdminUserDetailData }> {
    const { getDevAdminUserDetail } = await import('./devAdminMock');
    const data = getDevAdminUserDetail(uid);
    if (!data) return fail(i18n.t('admin.errors.userNotFound'));
    return ok('', data);
  },

  async setUserAccessBlocked(
    uid: string,
    blocked: boolean,
    reason?: string
  ): Promise<TransactionResponse & { data?: { uid: string; blocked: boolean } }> {
    const { setDevUserBlocked } = await import('./devAdminMock');
    const result = setDevUserBlocked(uid, blocked, reason);
    if (!result.ok) return fail(result.error ?? i18n.t('admin.errors.blockFailed'));
    return ok('', { uid, blocked });
  },

  async setUserWithdrawalAccess(
    uid: string,
    patch: {
      withdrawalsBlocked?: boolean;
      bypassNewAccountLock?: boolean;
      withdrawalsPayoutPaused?: boolean;
    }
  ): Promise<
    TransactionResponse & {
      data?: {
        uid: string;
        withdrawalsBlocked?: boolean;
        bypassNewAccountLock?: boolean;
        withdrawalsPayoutPaused?: boolean;
      };
    }
  > {
    const { setDevUserWithdrawalAccess } = await import('./devAdminMock');
    const result = setDevUserWithdrawalAccess(uid, patch);
    if (!result.ok) return fail(result.error ?? i18n.t('admin.errors.withdrawAccessFailed'));
    return {
      success: true,
      data: { uid, ...patch },
      message: 'Withdrawal access updated',
    };
  },

  async setUserMcmTransferAccess(
    uid: string,
    bypassAgeLock: boolean
  ): Promise<TransactionResponse & { data?: { uid: string; bypassAgeLock: boolean } }> {
    const { setDevUserMcmTransferAccess } = await import('./devAdminMock');
    const result = setDevUserMcmTransferAccess(uid, bypassAgeLock);
    if (!result.ok) return fail(result.error ?? i18n.t('admin.mcmTransfer.errors.updateFailed'));
    return {
      success: true,
      data: { uid, bypassAgeLock },
      message: 'MCM transfer access updated',
    };
  },

  async adminSetUserBalance(
    uid: string,
    balance: number,
    _note?: string
  ): Promise<
    TransactionResponse & {
      data?: { uid: string; previousBalance: number; newBalance: number; delta: number };
    }
  > {
    const result = adminSetDevUserBalance(uid, balance);
    if (!result.ok) return fail(result.error ?? i18n.t('admin.errors.setBalanceFailed'));
    return {
      success: true,
      data: {
        uid,
        previousBalance: result.previousBalance!,
        newBalance: result.newBalance!,
        delta: result.delta!,
      },
      message: i18n.t('admin.recharge.successSet', { amount: result.newBalance!.toFixed(2) }),
    };
  },

  async adminRechargeMcm(
    uid: string,
    amount: number,
    _note?: string
  ): Promise<TransactionResponse & { data?: { uid: string; amount: number; newBalance: number } }> {
    const result = adminRechargeDevUserMcm(uid, amount);
    if (!result.ok) return fail(result.error ?? i18n.t('admin.errors.rechargeFailed'));
    return {
      success: true,
      data: { uid, amount: result.amount!, newBalance: result.newBalance! },
      message: i18n.t('admin.recharge.success', { amount: result.amount!.toFixed(2) }),
    };
  },

  async adminAdjustUserCoupons(
    uid: string,
    mode: 'add' | 'set',
    amount: number,
    _note?: string
  ): Promise<
    TransactionResponse & {
      data?: { uid: string; previousCoupons: number; newCoupons: number; delta: number };
    }
  > {
    const result = adminAdjustDevUserCoupons(uid, mode, amount);
    if (!result.ok) return fail(result.error ?? i18n.t('admin.errors.adjustCouponsFailed'));
    return {
      success: true,
      data: {
        uid,
        previousCoupons: result.previousCoupons!,
        newCoupons: result.newCoupons!,
        delta: result.delta!,
      },
      message:
        mode === 'add'
          ? i18n.t('admin.coupons.success', { amount: result.delta! })
          : i18n.t('admin.coupons.successSet', { amount: result.newCoupons! }),
    };
  },

  async adminSimulateTelegramDeposit(
    _uid: string,
    _amountMcm?: number
  ): Promise<TransactionResponse> {
    return fail(i18n.t('errors.server.notAvailable'));
  },

  async adminSimulateTelegramWithdrawal(
    _uid: string,
    _amountMcm?: number
  ): Promise<TransactionResponse> {
    return fail(i18n.t('errors.server.notAvailable'));
  },

  async getSimPlayersAdmin(): Promise<
    TransactionResponse & { data?: import('../types/simPlayers').SimPlayersAdminData }
  > {
    const { getDevSimPlayersAdmin } = await import('./devAdminMock');
    return ok('', getDevSimPlayersAdmin());
  },

  async getCreatorApplicationsAdmin(): Promise<
    TransactionResponse & { data?: import('../types/creatorApplications').CreatorApplicationsAdminData }
  > {
    const { getDevCreatorApplicationsAdmin } = await import('./devAdminMock');
    return ok('', getDevCreatorApplicationsAdmin());
  },

  async updateCreatorApplicationStatus(
    applicationId: string,
    status: import('../types/creatorApplications').CreatorApplicationStatus
  ): Promise<
    TransactionResponse & { data?: import('../types/creatorApplications').CreatorApplicationRecord }
  > {
    const { updateDevCreatorApplicationStatus } = await import('./devAdminMock');
    const result = updateDevCreatorApplicationStatus(applicationId, status);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return ok('', result.data);
  },

  async checkReferralFirstPurchasePromo(referralNickname: string): Promise<TransactionResponse> {
    const { checkDevReferralFirstPurchasePromo } = await import('./devAdminMock');
    return ok('', checkDevReferralFirstPurchasePromo(referralNickname));
  },

  async getReferralFirstPurchasePromoAdmin(): Promise<
    TransactionResponse & { data?: import('../types/referralFirstPurchasePromo').ReferralFirstPurchasePromoAdminData }
  > {
    const { getDevReferralFirstPurchasePromoAdmin } = await import('./devAdminMock');
    return ok('', getDevReferralFirstPurchasePromoAdmin());
  },

  async addReferralFirstPurchasePromoUser(nickname: string): Promise<
    TransactionResponse & { data?: import('../types/referralFirstPurchasePromo').ReferralFirstPurchasePromoUser }
  > {
    const { addDevReferralFirstPurchasePromoUser } = await import('./devAdminMock');
    const result = addDevReferralFirstPurchasePromoUser(nickname);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return ok('Usuario agregado a la promo de primera compra.', result.data);
  },

  async removeReferralFirstPurchasePromoUser(uid: string): Promise<TransactionResponse> {
    const { removeDevReferralFirstPurchasePromoUser } = await import('./devAdminMock');
    const result = removeDevReferralFirstPurchasePromoUser(uid);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return ok('Usuario eliminado de la promo de primera compra.');
  },

  async getMachineTransferRequestsAdmin(
    status: import('../types/machineTransferRequests').MachineTransferRequestStatus | 'all' = 'pending'
  ): Promise<
    TransactionResponse & { data?: import('../types/machineTransferRequests').MachineTransferRequestsAdminData }
  > {
    const { getDevMachineTransferRequestsAdmin } = await import('./devAdminMock');
    return ok('', getDevMachineTransferRequestsAdmin(status));
  },

  async reviewMachineTransferAdmin(
    requestId: string,
    decision: import('../types/machineTransferRequests').MachineTransferReviewDecision
  ): Promise<
    TransactionResponse & { data?: import('../types/machineTransferRequests').MachineTransferRequestRecord }
  > {
    const {
      getDevMachineTransferRequestById,
      reviewDevMachineTransferRequest,
    } = await import('./devAdminMock');
    const pending = getDevMachineTransferRequestById(requestId);
    if (!pending?.asic) {
      return fail(i18n.t('admin.machineTransfers.errors.reviewFailed'));
    }

    if (decision === 'approved') {
      const delivered = deliverAsicToDevAccount(pending.recipientEmail, pending.asic);
      if (!delivered) {
        return fail(i18n.t('farm.slots.full'));
      }
    } else {
      const restored = JSON.parse(JSON.stringify(pending.asic)) as ASIC;
      restored.id = pending.originalAsicId;
      if (pending.senderUid === save.user.uid) {
        save.farm.asics.push(restored);
        save.user.balance = round2(save.user.balance + pending.fee);
        recalcFarmTotals(save.farm.asics);
        persist();
      } else {
        const senderEntry = findDevAccountByUid(pending.senderUid);
        if (senderEntry) {
          senderEntry.farm.asics.push(restored);
          senderEntry.user.balance = round2(senderEntry.user.balance + pending.fee);
          recalcFarmTotals(senderEntry.farm.asics);
          saveDevAccountEntry(senderEntry);
        }
      }
    }

    const result = reviewDevMachineTransferRequest(requestId, decision);
    if (!result.ok) return fail(result.error ?? i18n.t('admin.machineTransfers.errors.reviewFailed'));
    return ok('', result.data);
  },

  async createSimPlayer(
    payload: import('../types/simPlayers').CreateSimPlayerRequest
  ): Promise<TransactionResponse & { data?: import('../types/simPlayers').SimPlayer }> {
    const { createDevSimPlayer } = await import('./devAdminMock');
    const result = createDevSimPlayer(payload);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return ok('', result.data);
  },

  async updateSimPlayer(
    payload: import('../types/simPlayers').UpdateSimPlayerRequest
  ): Promise<TransactionResponse & { data?: import('../types/simPlayers').SimPlayer }> {
    const { updateDevSimPlayer } = await import('./devAdminMock');
    const result = updateDevSimPlayer(payload);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return ok('', result.data);
  },

  async deleteSimPlayer(id: string): Promise<TransactionResponse & { data?: { id: string } }> {
    const { deleteDevSimPlayer } = await import('./devAdminMock');
    const result = deleteDevSimPlayer(id);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return ok('', { id });
  },

  async bulkDeleteSimPlayers(
    payload: import('../types/simPlayers').BulkDeleteSimPlayersRequest
  ): Promise<
    TransactionResponse & { data?: { deleted: string[]; notFound: string[]; count: number } }
  > {
    const { bulkDeleteDevSimPlayers } = await import('./devAdminMock');
    const result = bulkDeleteDevSimPlayers(payload.ids);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return ok('', result.data);
  },

  async bulkCreateSimPlayers(
    payload: import('../types/simPlayers').BulkCreateSimPlayersRequest
  ): Promise<
    TransactionResponse & { data?: { created: import('../types/simPlayers').SimPlayer[]; count: number } }
  > {
    if (payload.players?.length) {
      const { bulkCreateDevSimPlayers } = await import('./devAdminMock');
      const result = bulkCreateDevSimPlayers(payload);
      if (!result.ok) return fail(result.error ?? 'Failed');
      return ok('', { created: result.data ?? [], count: result.data?.length ?? 0 });
    }

    const count = Math.min(100, Math.max(1, Math.floor(payload.count || 1)));
    const lang = payload.nicknameLanguage ?? 'none';
    if (lang !== 'none') {
      const { createDevSimPlayer, isDevSimNicknameTaken } = await import('./devAdminMock');
      const { translateSimNicknameFromSpanish } = await import('../utils/simNicknameTranslate');
      const { GAME_SERVERS } = await import('../config/gameServers');
      const { MACHINE_CONFIGS } = await import('../config/machines');
      const servers = GAME_SERVERS.map((s) => s.id);
      const fixedMachines = payload.machineTypes?.filter((t) => MACHINE_CONFIGS[t]) ?? null;
      const created: import('../types/simPlayers').SimPlayer[] = [];
      for (let i = 0; i < count; i++) {
        let nickname = '';
        for (let attempt = 0; attempt < 20; attempt++) {
          const num = Math.floor(Math.random() * 900) + 100;
          const prefix =
            (payload.namePrefix || 'miner').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 8) || 'miner';
          const base = `${prefix}_${num}`.slice(0, 16);
          try {
            nickname =
              lang === 'es'
                ? base
                : await translateSimNicknameFromSpanish(base, lang);
          } catch {
            nickname = base;
          }
          if (nickname.length >= 3 && !isDevSimNicknameTaken(nickname)) break;
          nickname = '';
          await new Promise((r) => setTimeout(r, 120));
        }
        if (!nickname) continue;
        const result = createDevSimPlayer({
          nickname,
          serverId: payload.serverId ?? servers[Math.floor(Math.random() * servers.length)],
          machineTypes: fixedMachines ?? undefined,
          metaBotActive: payload.metaBotActive,
          enabled: true,
        });
        if (result.ok && result.data) created.push(result.data);
      }
      return ok('', { created, count: created.length });
    }
    const { bulkCreateDevSimPlayers } = await import('./devAdminMock');
    const result = bulkCreateDevSimPlayers(payload);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return ok('', { created: result.data ?? [], count: result.data?.length ?? 0 });
  },

  async translateSimPlayerNickname(
    text: string,
    target: string
  ): Promise<TransactionResponse & { data?: { nickname: string } }> {
    const { translateSimNicknameFromSpanish } = await import('../utils/simNicknameTranslate');
    try {
      const nickname = await translateSimNicknameFromSpanish(
        text,
        target as import('../utils/simNicknameTranslate').SimNicknameTranslateTarget
      );
      return ok('', { nickname });
    } catch {
      return fail(i18n.t('admin.simPlayers.errors.translateFailed'));
    }
  },

  async getServerPresence(): Promise<
    TransactionResponse & { data?: import('../types/simPlayers').ServerPresenceData }
  > {
    const { getDevServerPresence } = await import('./devAdminMock');
    return ok('', getDevServerPresence());
  },

  async getServerLeaderboard(
    serverId: import('../config/gameServers').GameServerId
  ): Promise<TransactionResponse & { data?: import('../types').ServerLeaderboardData }> {
    const { getDevServerLeaderboard } = await import('./devAdminMock');
    return {
      success: true,
      message: i18n.t('leaderboard.loaded'),
      data: getDevServerLeaderboard(serverId, { myNickname: save.user.nickname ?? null }),
    };
  },

  async syncGameServer(
    serverId: import('../config/gameServers').GameServerId
  ): Promise<TransactionResponse> {
    save.user.gameServerId = serverId;
    save.user.gameServerUpdatedAt = Date.now();
    save.user.updatedAt = Date.now();
    persist();
    return { success: true, message: i18n.t('leaderboard.synced') };
  },

  async getPublicFarmByNickname(nickname: string): Promise<TransactionResponse> {
    const trimmed = nickname.trim();
    if (!trimmed) return fail(i18n.t('farm.visit.notFound'));

    if (save.user.nickname?.toLowerCase() === trimmed.toLowerCase()) {
      const extraSlots = save.user.farmExtraSlots ?? 0;
      return ok(i18n.t('farm.visit.loaded'), {
        nickname: save.user.nickname ?? trimmed,
        farmExtraSlots: extraSlots,
        slotCapacity: getFarmSlotCapacity(extraSlots),
        machineCount: save.farm.asics.length,
        totalProduction: save.farm.totalProduction,
        totalEnergyCost: save.farm.totalEnergyCost,
        metaBotActive: isMetaBotActive(save.user.metaBotExpiresAt),
        metaBotRunning: isMetaBotRunning(save.user.metaBotExpiresAt, save.user.metaBotEnabled),
        asics: save.farm.asics.map((a) => cloneAsic(a)),
      });
    }

    const { findDevSimPlayerByNickname, buildDevSimPublicFarm } = await import('./devAdminMock');
    const sim = findDevSimPlayerByNickname(trimmed);
    if (sim) {
      return ok(i18n.t('farm.visit.loaded'), buildDevSimPublicFarm(sim, sim.nickname));
    }

    const peer = findDevAccountByNickname(trimmed);
    if (!peer) return fail(i18n.t('farm.visit.notFound'));

    const extraSlots = peer.user.farmExtraSlots ?? 0;
    return ok(i18n.t('farm.visit.loaded'), {
      nickname: peer.user.nickname ?? trimmed,
      farmExtraSlots: extraSlots,
      slotCapacity: getFarmSlotCapacity(extraSlots),
      machineCount: peer.farm.asics.length,
      totalProduction: peer.farm.totalProduction,
      totalEnergyCost: peer.farm.totalEnergyCost,
      metaBotActive: isMetaBotActive(peer.user.metaBotExpiresAt),
      metaBotRunning: isMetaBotRunning(peer.user.metaBotExpiresAt, peer.user.metaBotEnabled),
      asics: peer.farm.asics.map((a) => cloneAsic(a)),
    });
  },

  async submitBugReport(payload: {
    description: string;
    telegram?: string;
  }): Promise<TransactionResponse> {
    void payload;
    return ok(i18n.t('auth.bugReport.success'));
  },

  async getBugReportsAdmin(): Promise<
    TransactionResponse & {
      data?: import('../types/bugReports').BugReportsAdminData;
    }
  > {
    return ok('', { reports: [], total: 0, pendingCount: 0 });
  },

  async updateBugReportStatus(
    _reportId: string,
    status: import('../types/bugReports').BugReportStatus
  ): Promise<
    TransactionResponse & { data?: import('../types/bugReports').BugReportRecord }
  > {
    return ok(i18n.t('admin.bugs.statusUpdated'), {
      id: _reportId,
      description: '',
      telegram: '',
      locale: 'es',
      page: 'login',
      userAgent: '',
      source: 'login',
      status,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },

  async getLiquidityDeferredWithdrawalsAdmin(): Promise<
    TransactionResponse & {
      data?: import('../types/adminLiquidityWithdrawals').AdminLiquidityWithdrawalsData;
    }
  > {
    return ok('', { withdrawals: [], totalNetMcm: 0, count: 0 });
  },

  async cancelLiquidityDeferredWithdrawalAdmin(
    withdrawalId: string
  ): Promise<
    TransactionResponse & { data?: { withdrawalId: string; uid: string; amountMcm: number } }
  > {
    return ok(i18n.t('admin.liquidityWithdrawals.cancelSuccess', { amount: '0 MCM', user: '—' }), {
      withdrawalId,
      uid: 'dev-user',
      amountMcm: 0,
    });
  },

  async setLiquidityWithdrawalSystemPauseAdmin(
    withdrawalId: string,
    paused: boolean
  ): Promise<TransactionResponse & { data?: { withdrawalId: string; paused: boolean } }> {
    return ok(
      paused
        ? i18n.t('admin.liquidityWithdrawals.pauseSuccess')
        : i18n.t('admin.liquidityWithdrawals.resumeSuccess'),
      { withdrawalId, paused }
    );
  },

  async getNaturalDisasterAdmin(): Promise<
    TransactionResponse & { data?: import('../types/adminDisasters').AdminNaturalDisasterData }
  > {
    const active = getActiveDisasterSnapshot();
    return ok('', { active });
  },

  async adminTriggerNaturalDisaster(
    type: import('../types').NaturalDisasterType
  ): Promise<
    TransactionResponse & {
      data?: import('../types/adminDisasters').AdminTriggerNaturalDisasterResult;
    }
  > {
    clearDisasterFlagsFromAsics(save.farm.asics);
    const disaster = startDisaster(type);
    persist();
    return ok('', { disaster, farmsUpdated: 1 });
  },

  async adminClearNaturalDisaster(): Promise<
    TransactionResponse & { data?: import('../types/adminDisasters').AdminClearNaturalDisasterResult }
  > {
    if (!save.activeDisaster) {
      return ok('', { cleared: false });
    }
    const previous = { ...save.activeDisaster };
    save.activeDisaster = undefined;
    clearDisasterFlagsFromAsics(save.farm.asics);
    persist();
    return ok('', { cleared: true, previous, farmsUpdated: 1 });
  },

  async adminSetUserWithdrawPin(
    uid: string,
    pin: string
  ): Promise<
    TransactionResponse & {
      data?: { uid: string; hasWithdrawPin: boolean; withdrawPinSetAt: number };
    }
  > {
    if (uid !== save.user.uid) return fail(i18n.t('admin.errors.userNotFound'));
    if (!/^\d{6}$/.test(pin)) return fail(i18n.t('admin.withdrawSecurity.errors.invalidPin'));
    save.devWithdrawPin = pin;
    save.user.withdrawPinSetAt = Date.now();
    save.user.updatedAt = Date.now();
    persist();
    return ok('', {
      uid,
      hasWithdrawPin: true,
      withdrawPinSetAt: save.user.withdrawPinSetAt,
    });
  },

  async adminResetUserWithdrawPin(
    uid: string
  ): Promise<TransactionResponse & { data?: { uid: string; hasWithdrawPin: boolean } }> {
    if (uid !== save.user.uid) return fail(i18n.t('admin.errors.userNotFound'));
    save.devWithdrawPin = undefined;
    save.user.withdrawPinSetAt = undefined;
    save.user.updatedAt = Date.now();
    persist();
    return ok('', { uid, hasWithdrawPin: false });
  },

  async adminSetUserWithdrawalPayout(
    uid: string,
    network: string,
    address: string
  ): Promise<TransactionResponse & { data?: { uid: string; network: string; address: string } }> {
    if (uid !== save.user.uid) return fail(i18n.t('admin.errors.userNotFound'));
    if (!isWithdrawalNetworkId(network) || !validateWithdrawalAddress(network, address.trim())) {
      return fail(i18n.t('admin.withdrawSecurity.errors.invalidWallet'));
    }
    save.user.withdrawalNetwork = network;
    save.user.withdrawalAddress = address.trim();
    save.user.updatedAt = Date.now();
    persist();
    return ok('', { uid, network, address: address.trim() });
  },

  async getDuplicateWithdrawalWalletsAdmin(): Promise<
    TransactionResponse & {
      data?: import('../types/adminWithdrawalDuplicates').AdminDuplicateWithdrawalWalletsData;
    }
  > {
    return ok('', { groups: [], groupCount: 0, duplicateAccountCount: 0 });
  },

  async getWithdrawalsHistoryAdmin(
    _limit = 120
  ): Promise<
    TransactionResponse & {
      data?: import('../types/adminWithdrawalsHistory').AdminWithdrawalsHistoryData;
    }
  > {
    const withdrawals = (save.withdrawalHistory ?? []).map((w) => ({
      id: w.id,
      uid: save.user.uid,
      email: save.user.email,
      nickname: save.user.nickname ?? null,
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
    }));
    return ok('', { withdrawals, total: withdrawals.length });
  },

  async updateWithdrawalAdmin(
    withdrawalId: string,
    amountMcm: number,
    requestedAt: number
  ): Promise<TransactionResponse> {
    const entry = save.withdrawalHistory?.find((w) => w.id === withdrawalId);
    if (!entry) {
      return fail(i18n.t('admin.withdrawalsHistory.errors.saveFailed'));
    }
    const value = round2(amountMcm);
    if (value < MIN_WITHDRAW_MCM) {
      return fail(i18n.t('admin.withdrawalsHistory.errors.invalidAmount'));
    }
    const feeMcm = calcWithdrawFee(value);
    const netMcm = calcWithdrawNet(value);
    const amountDelta = round2(entry.amountMcm - value);
    const timeDelta = requestedAt - entry.requestedAt;
    const affectsBalance =
      (entry.status === 'pending' || entry.status === 'processing') && entry.refundedAt == null;

    if (affectsBalance && amountDelta < 0 && save.user.balance < Math.abs(amountDelta)) {
      return fail(i18n.t('dev.insufficientBalance'));
    }

    entry.amountMcm = value;
    entry.feeMcm = feeMcm;
    entry.netMcm = netMcm;
    entry.requestedAt = requestedAt;
    entry.processAt += timeDelta;
    entry.balanceAfter = round2(entry.balanceAfter + amountDelta);
    if (entry.completedAt != null) entry.completedAt += timeDelta;
    if (entry.refundedAt != null) entry.refundedAt += timeDelta;

    if (affectsBalance && amountDelta !== 0) {
      save.user.balance = round2(save.user.balance + amountDelta);
    }
    save.user.updatedAt = Date.now();
    persist();
    return ok(i18n.t('admin.withdrawalsHistory.saveSuccess', { user: save.user.nickname ?? save.user.email }));
  },
};
