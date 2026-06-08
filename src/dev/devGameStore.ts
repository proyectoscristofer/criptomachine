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
  rollSurpriseBox,
  SURPRISE_BOXES,
} from '../config/fragments';
import type { MachineLine } from '../config/machineLines';
import { DEV_PLAYER_EMAIL, DEV_PLAYER_UID } from '../config/devMode';
import {
  calcWithdrawFee,
  calcWithdrawNet,
  DEV_WITHDRAW_PROCESSING_MS,
  MIN_WITHDRAW_MCM,
  WITHDRAW_FEE_RATE,
} from '../config/withdrawals';
import {
  isWithdrawalNetworkId,
  validateWithdrawalAddress,
} from '../config/withdrawalPayout';
import {
  REFERRAL_POINTS_FOR_REWARD,
  REFERRAL_REWARD_MACHINE,
  REFERRAL_FIRST_MACHINE_COUPONS,
  REFERRAL_POINTS_PER_REFERRAL,
} from '../config/referrals';
import type {
  ASIC,
  Farm,
  MachineType,
  TransactionResponse,
  User,
  Withdrawal,
  ActiveNaturalDisaster,
  NaturalDisasterType,
  MarketplaceListing,
  UserTransaction,
} from '../types';
import { suggestMarketplacePrice } from '../utils/marketplacePricing';
import {
  canSellToSystemNow,
  getSystemBuybackPrice,
} from '../utils/systemBuybackPricing';
import {
  getMachineTransferFee,
  normalizeTransferEmail,
} from '../config/machineTransfer';
import { deliverAsicToDevAccount, findDevAccountByNickname, saveDevAccountEntry } from './devAccountRegistry';
import {
  applyEnergyShutdown,
  applyEnergyPayment,
  selectEnergyPaymentTargets,
  ensureLastEnergyPaid,
  getPrepaidEnergyDays,
  resumeOfflinePause,
} from '../utils/energyCycle';
import {
  canClaimMachineRewards,
  normalizeAsicClaimTimer,
  REWARD_CYCLE_MS,
  REPAIR_CYCLE_MS,
  getClaimBlockReason,
} from '../utils/rewardCycle';
import {
  applyRepairPenalties,
  applyClaimWear,
  syncAsicEconomyFromConfig,
  applyConfigEnergyToFarm,
} from '../utils/asicEconomy';
import {
  DISASTER_DURATION_MS,
  DISASTER_RANDOM_CHANCE,
  DISASTER_ICONS,
  getDisasterLabel,
  pickRandomDisasterType,
} from '../config/naturalDisasters';
import i18n from '../i18n';
import {
  applyDisasterOngoingEffects,
  applyDisasterStartEffects,
  clearDisasterFlagsFromAsics,
  getDisasterEnergyMultiplier,
  getDisasterProductionMultiplier,
} from '../utils/disasterEffects';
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

interface DevDepositRecord {
  id: string;
  amountMcm: number;
  createdAt: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

interface DevSave {
  user: User;
  farm: Farm;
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
  syncAsicEconomyFromConfig(asic);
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
    user: {
      uid: DEV_PLAYER_UID,
      email: DEV_PLAYER_EMAIL,
      balance: 0,
      coupons: 0,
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
      if (parsed.activeDisaster && Date.now() >= parsed.activeDisaster.endsAt) {
        parsed.activeDisaster = undefined;
      }
      applyConfigEnergyToFarm(parsed.farm);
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
    if (entry.status === 'pending' && entry.processAt <= now) {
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
  return applyDisasterOngoingEffects(save.activeDisaster, save.farm.asics);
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
  return getDisasterProductionMultiplier(save.activeDisaster?.type);
}

function disasterEnergyMultiplier(): number {
  if (!isDisasterActive()) return 1;
  return getDisasterEnergyMultiplier(save.activeDisaster?.type);
}

function startDisaster(type: NaturalDisasterType, durationMs = DISASTER_DURATION_MS): ActiveNaturalDisaster {
  const now = Date.now();
  save.activeDisaster = { type, startedAt: now, endsAt: now + durationMs };
  applyDisasterStartEffects(type, save.farm.asics, save.activeDisaster, now);
  return save.activeDisaster;
}

function maybeTriggerRandomDisaster(): ActiveNaturalDisaster | null {
  if (isDisasterActive()) return null;
  if (Math.random() > DISASTER_RANDOM_CHANCE) return null;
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

export function getDevWithdrawalHistorySnapshot(): Withdrawal[] {
  processDevPendingWithdrawals();
  return [...(save.withdrawalHistory ?? [])];
}

export function getDevUserTransactionsSnapshot(): UserTransaction[] {
  return [...(save.userTransactions ?? [])];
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
  blocked: boolean
): { ok: boolean; error?: string } {
  if (uid !== save.user.uid) {
    return { ok: false, error: 'User not found' };
  }
  save.user.blocked = blocked;
  if (blocked) {
    save.user.blockedAt = Date.now();
  } else {
    delete save.user.blockedAt;
    delete save.user.blockedReason;
    delete save.user.blockedBy;
  }
  save.user.updatedAt = Date.now();
  persist();
  notify();
  return { ok: true };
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
  notify();
  return { ok: true, amount: value, newBalance: save.user.balance };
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

function ok(message: string, data?: Record<string, unknown>): TransactionResponse {
  return { success: true, message, data };
}

function fail(message: string): TransactionResponse {
  return { success: false, message, error: message };
}

function recalcFarmTotals(asics: ASIC[]) {
  for (const a of asics) {
    syncAsicEconomyFromConfig(a);
  }
  const active = asics.filter((a) => a.status === 'active');
  save.farm.totalProduction = round2(active.reduce((s, a) => s + a.production, 0));
  save.farm.totalEnergyCost = round2(active.reduce((s, a) => s + a.energyCost, 0));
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

  let claimablePreview = 0;
  for (const asic of save.farm.asics) {
    const ready =
      (asic.status === 'active' || asic.status === 'offline') &&
      !asic.disasterPaused &&
      now - asic.lastClaim >= REWARD_CYCLE_MS;
    if (ready) {
      claimablePreview += round2(asic.production * disasterProductionMultiplier());
    }
  }
  claimablePreview = round2(claimablePreview);

  const serviceFee = calcMetaBotDailyFee(save.farm.totalProduction);
  if (serviceFee > 0 && round2(save.user.balance + claimablePreview) < serviceFee) {
    return { ran: false, summary: 'insufficient_fee' };
  }

  let rewards = 0;
  let resumed = 0;
  let repaired = 0;
  let energyPaid = 0;

  for (const asic of save.farm.asics) {
    if (asic.disasterPaused && asic.durability >= 5) {
      asic.disasterPaused = false;
      resumeOfflinePause(asic, now);
      asic.status = 'active';
      resumed++;
    }
  }

  for (const asic of save.farm.asics.filter((a) => a.status === 'maintenance')) {
    const config = MACHINE_CONFIGS[asic.type];
    if (!config || save.user.balance < config.repairCost) break;
    save.user.balance = round2(save.user.balance - config.repairCost);
    asic.status = 'active';
    asic.nextRepairDue = now + REPAIR_CYCLE_MS;
    applyRepairPenalties(asic);
    repaired++;
  }

  const energyTargets = selectEnergyPaymentTargets(save.farm.asics, undefined, {
    includeOffline: true,
  });
  if (energyTargets.length > 0) {
    let total = round2(
      energyTargets.reduce((s, a) => s + a.energyCost, 0) * disasterEnergyMultiplier()
    );
    let couponsUsed = 0;
    if (save.user.coupons > 0) {
      couponsUsed = Math.min(save.user.coupons, total);
      total = round2(total - couponsUsed);
    }
    if (save.user.balance >= total) {
      save.user.balance = round2(save.user.balance - total);
      save.user.coupons -= couponsUsed;
      for (const a of energyTargets) {
        applyEnergyPayment(a, now);
      }
      energyPaid = energyTargets.length;
    }
  }

  for (const asic of save.farm.asics) {
    if (canClaimMachineRewards(asic, now)) {
      const reward = round2(asic.production * disasterProductionMultiplier());
      rewards += reward;
      asic.totalEarned = (asic.totalEarned ?? 0) + reward;
      applyClaimWear(asic);
      asic.lastClaim = now;
    }
  }
  save.user.balance = round2(save.user.balance + rewards);

  save.user.balance = round2(save.user.balance - serviceFee);
  save.user.metaBotLastRunAt = now;
  recalcFarmTotals(save.farm.asics);
  persist();

  return {
    ran: true,
    summary: `fee ${serviceFee} · claim ${rewards} · resume ${resumed} · repair ${repaired} · energy ${energyPaid}`,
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
    persist();
    return ok(i18n.t('errors.server.devMcmAdded', { amount: value.toFixed(2) }), {
      added: value,
      newBalance: save.user.balance,
    });
  },

  /** Solo desarrollo — retiro con reglas de producción (plazo acortado) */
  async withdrawDevMcm(amount: number): Promise<TransactionResponse> {
    return devGameApi.requestWithdrawal(amount);
  },

  async requestWithdrawal(amount: number): Promise<TransactionResponse> {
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

    const feeMcm = calcWithdrawFee(value);
    const netMcm = calcWithdrawNet(value);
    const now = Date.now();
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
    if (!canAddMachineToFarm(save.farm.asics.length, save.user.farmExtraSlots)) {
      return fail(i18n.t('farm.slots.full'));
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
    save.farm.asics.push(asic);
    recalcFarmTotals(save.farm.asics);
    save.user.updatedAt = now;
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
    if (!canAddMachineToFarm(save.farm.asics.length, save.user.farmExtraSlots)) {
      return fail(i18n.t('farm.slots.full'));
    }
    if (save.user.balance < config.price) {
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

    save.user.balance -= config.price;
    save.farm.asics.push(asic);
    recalcFarmTotals(save.farm.asics);

    const isFirstMachine = save.farm.asics.length === 1;
    if (isFirstMachine && referralCode) {
      const referrerNickname = referralCode.trim();
      if (
        NICKNAME_RE.test(referrerNickname) &&
        referrerNickname !== save.user.nickname
      ) {
        const referrer = findDevAccountByNickname(referrerNickname);
        if (referrer && referrer.uid !== save.user.uid) {
          if (!save.user.hasRecharged) {
            referrer.user.referralPoints =
              (referrer.user.referralPoints ?? 0) + REFERRAL_POINTS_PER_REFERRAL;
            save.user.hasRecharged = true;
            save.user.referrerId = referrer.uid;
          }
          if (!save.user.referralFirstMachineCouponRewardGranted) {
            referrer.user.coupons =
              (referrer.user.coupons ?? 0) + REFERRAL_FIRST_MACHINE_COUPONS;
            save.user.referralFirstMachineCouponRewardGranted = true;
          }
          referrer.user.updatedAt = Date.now();
          saveDevAccountEntry(referrer);
        }
      }
    }

    persist();
    return ok(i18n.t('errors.server.boughtMachine', { machineType }), {
      asicId: asic.id,
      newBalance: save.user.balance,
      machineType,
    });
  },

  async buySurpriseBox(line: MachineLine, quantity = 1): Promise<TransactionResponse> {
    const box = SURPRISE_BOXES.find((b) => b.line === line);
    if (!box) return fail(i18n.t('dev.boxUnavailable'));

    const qty = Math.floor(quantity);
    if (![1, 3, 5, 10].includes(qty)) return fail(i18n.t('dev.invalidBoxQuantity'));

    const totalCost = box.price * qty;
    if (save.user.balance < totalCost) return fail(i18n.t('dev.insufficientBalanceBuy'));

    const rolls = [];
    if (!save.user.fragments) save.user.fragments = {};
    for (let i = 0; i < qty; i++) {
      const boxRolls = rollSurpriseBox(line);
      rolls.push(...boxRolls);
      for (const roll of boxRolls) {
        save.user.fragments[roll.fragmentId] = (save.user.fragments[roll.fragmentId] ?? 0) + 1;
      }
    }
    save.user.balance -= totalCost;
    persist();

    const label = qty === 1 ? box.name : `${qty}× ${box.name}`;
    return ok(i18n.t('errors.server.openedBox', { name: label, summary: formatBoxRollSummary(rolls) }), {
      rolls,
      quantity: qty,
      totalCost,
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
    applyRepairPenalties(asic);
    recalcFarmTotals(save.farm.asics);
    persist();
    return ok(i18n.t('errors.server.machineRepaired'), { asicId, newBalance: save.user.balance });
  },

  async payEnergy(asicIds?: string[], useCoupons = true): Promise<TransactionResponse> {
    refreshFarmEnergyState();

    const targets = selectEnergyPaymentTargets(save.farm.asics, asicIds);

    if (targets.length === 0) {
      return fail(i18n.t('dev.noMachinesNeedEnergy'));
    }

    let total = targets.reduce((s, a) => s + a.energyCost, 0);
    total = round2(total * disasterEnergyMultiplier());
    let couponsUsed = 0;
    if (useCoupons && save.user.coupons > 0) {
      couponsUsed = Math.min(save.user.coupons, total);
      total -= couponsUsed;
    }
    if (save.user.balance < total) {
      return fail(i18n.t('dev.insufficientEnergy'));
    }

    const now = Date.now();
    save.user.balance -= total;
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
    return ok(message, { totalEnergyCost: total, couponsUsed, powered: targets.length });
  },

  /** Reanudar minería congelada por nevada */
  async resumeMining(asicId: string): Promise<TransactionResponse> {
    if (!isDisasterActive() || save.activeDisaster?.type !== 'blizzard') {
      return fail(i18n.t('dev.blizzardOnly'));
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
        const reward = round2(asic.production * disasterProductionMultiplier());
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

    const evolutionCost = calcEvolutionFuseCost(fusionConfig.production);
    if (save.user.balance < evolutionCost) {
      return fail(
        i18n.t('machine.stats.needEvolutionMcm', { cost: evolutionCost })
      );
    }

    save.user.fragments[fragId] = owned - FRAGMENTS_REQUIRED_FOR_EVOLUTION;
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
    if (!canAddMachineToFarm(save.farm.asics.length, save.user.farmExtraSlots)) {
      return fail(i18n.t('farm.slots.full'));
    }
    save.farm.asics.push(cloneAsic(listing.asic));
    save.marketplaceListings = listings.filter((l) => l.id !== listingId);
    recalcFarmTotals(save.farm.asics);
    persist();
    return ok(i18n.t('errors.server.listingCancelled'), { asicId: listing.asic.id });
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
    if (!canAddMachineToFarm(save.farm.asics.length, save.user.farmExtraSlots)) {
      return fail(i18n.t('farm.slots.full'));
    }
    save.user.balance = round2(save.user.balance - listing.askingPrice);
    const purchased = cloneAsic(listing.asic);
    purchased.id = `${purchased.type}-bought-${Date.now()}`;
    purchased.boughtAt = Date.now();
    normalizeAsicClaimTimer(purchased);
    ensureLastEnergyPaid(purchased);
    save.farm.asics.push(purchased);
    save.marketplaceListings = listings.filter((l) => l.id !== listingId);
    recalcFarmTotals(save.farm.asics);
    recordUserTransaction({
      type: 'marketplace_purchase',
      amountMcm: listing.askingPrice,
      machineType: listing.asic.type,
      listingId,
      asicId: purchased.id,
      createdAt: Date.now(),
    });
    persist();
    return ok(i18n.t('errors.server.purchaseComplete'), {
      asicId: purchased.id,
      price: listing.askingPrice,
      newBalance: save.user.balance,
    });
  },

  async transferAsic(asicId: string, recipientEmail: string): Promise<TransactionResponse> {
    const email = normalizeTransferEmail(recipientEmail);
    if (!email || !email.includes('@')) {
      return fail(i18n.t('dev.invalidRecipient'));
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

    const delivered = deliverAsicToDevAccount(email, asic);
    if (!delivered) {
      return fail(i18n.t('farm.slots.full'));
    }
    save.user.balance = round2(save.user.balance - fee);
    save.farm.asics = save.farm.asics.filter((a) => a.id !== asicId);
    recalcFarmTotals(save.farm.asics);
    persist();
    return ok(i18n.t('errors.server.transferSuccess', { email, fee }), {
      fee,
      recipientEmail: email,
      asicType: asic.type,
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

  async createCryptoDeposit(): Promise<TransactionResponse> {
    return fail(i18n.t('dev.cryptoProdOnly'));
  },

  async syncCryptoDeposit(_depositId: string): Promise<TransactionResponse> {
    return fail(i18n.t('dev.cryptoProdOnly'));
  },

  async getCryptoPaymentConfig(): Promise<TransactionResponse> {
    const min = 3;
    return ok('Dev', {
      sandbox: false,
      mode: 'live',
      minDepositUsd: min,
      minPerAsset: { TRX: min, USDT_BSC: min, USDT_TRC20: min, BTC: min },
      maxDepositUsd: 5000,
    });
  },

  async checkAdminAccess(): Promise<TransactionResponse & { data?: { isAdmin: boolean } }> {
    const { devAdminAccessAllowed } = await import('./devAdminMock');
    return { success: true, data: { isAdmin: devAdminAccessAllowed() } };
  },

  async getAdminDashboard(payload?: {
    search?: string;
  }): Promise<TransactionResponse & { data?: import('../types/admin').AdminDashboardData }> {
    const { getDevAdminDashboard } = await import('./devAdminMock');
    return { success: true, data: getDevAdminDashboard(payload?.search) };
  },

  async getAdminUserDetail(
    uid: string
  ): Promise<TransactionResponse & { data?: import('../types/admin').AdminUserDetailData }> {
    const { getDevAdminUserDetail } = await import('./devAdminMock');
    const data = getDevAdminUserDetail(uid);
    if (!data) return fail(i18n.t('admin.errors.userNotFound'));
    return { success: true, data };
  },

  async setUserAccessBlocked(
    uid: string,
    blocked: boolean
  ): Promise<TransactionResponse & { data?: { uid: string; blocked: boolean } }> {
    const { setDevUserBlocked } = await import('./devAdminMock');
    const result = setDevUserBlocked(uid, blocked);
    if (!result.ok) return fail(result.error ?? i18n.t('admin.errors.blockFailed'));
    return { success: true, data: { uid, blocked } };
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

  async getSimPlayersAdmin(): Promise<
    TransactionResponse & { data?: import('../types/simPlayers').SimPlayersAdminData }
  > {
    const { getDevSimPlayersAdmin } = await import('./devAdminMock');
    return { success: true, data: getDevSimPlayersAdmin() };
  },

  async createSimPlayer(
    payload: import('../types/simPlayers').CreateSimPlayerRequest
  ): Promise<TransactionResponse & { data?: import('../types/simPlayers').SimPlayer }> {
    const { createDevSimPlayer } = await import('./devAdminMock');
    const result = createDevSimPlayer(payload);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return { success: true, data: result.data };
  },

  async updateSimPlayer(
    payload: import('../types/simPlayers').UpdateSimPlayerRequest
  ): Promise<TransactionResponse & { data?: import('../types/simPlayers').SimPlayer }> {
    const { updateDevSimPlayer } = await import('./devAdminMock');
    const result = updateDevSimPlayer(payload);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return { success: true, data: result.data };
  },

  async deleteSimPlayer(id: string): Promise<TransactionResponse & { data?: { id: string } }> {
    const { deleteDevSimPlayer } = await import('./devAdminMock');
    const result = deleteDevSimPlayer(id);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return { success: true, data: { id } };
  },

  async bulkCreateSimPlayers(
    payload: import('../types/simPlayers').BulkCreateSimPlayersRequest
  ): Promise<
    TransactionResponse & { data?: { created: import('../types/simPlayers').SimPlayer[]; count: number } }
  > {
    const { bulkCreateDevSimPlayers } = await import('./devAdminMock');
    const result = bulkCreateDevSimPlayers(payload);
    if (!result.ok) return fail(result.error ?? 'Failed');
    return { success: true, data: { created: result.data ?? [], count: result.data?.length ?? 0 } };
  },

  async getServerPresence(): Promise<
    TransactionResponse & { data?: import('../types/simPlayers').ServerPresenceData }
  > {
    const { getDevServerPresence } = await import('./devAdminMock');
    return { success: true, data: getDevServerPresence() };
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
};
