import { DEV_INITIAL_BALANCE_MCM, DEV_PLAYER_EMAIL } from '../config/devMode';
import { canAddMachineToFarm } from '../config/farmSlots';
import type { ASIC, Farm, User } from '../types';
import { syncAsicEconomyFromConfig } from '../utils/asicEconomy';
import { normalizeAsicClaimTimer } from '../utils/rewardCycle';
import { ensureLastEnergyPaid } from '../utils/energyCycle';

const REGISTRY_KEY = 'mcm-dev-account-registry';

export const DEV_DEMO_RECIPIENT_EMAIL = 'cuenta2@local.dev';
const DEV_DEMO_RECIPIENT_UID = 'local-dev-peer-1';

export interface DevAccountEntry {
  uid: string;
  email: string;
  user: User;
  farm: Farm;
}

type Registry = Record<string, DevAccountEntry>;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function createPeerUser(uid: string, email: string): User {
  const now = Date.now();
  return {
    uid,
    email,
    balance: DEV_INITIAL_BALANCE_MCM,
    coupons: 5,
    hasRecharged: false,
    welcomeBonusClaimed: true,
    fragments: {},
    createdAt: now,
    updatedAt: now,
  };
}

function createPeerFarm(uid: string): Farm {
  const now = Date.now();
  return {
    uid,
    asics: [],
    totalProduction: 0,
    totalEnergyCost: 0,
    createdAt: now,
    updatedAt: now,
  };
}

function recalcFarmTotals(farm: Farm) {
  for (const a of farm.asics) {
    syncAsicEconomyFromConfig(a);
  }
  const active = farm.asics.filter((a) => a.status === 'active');
  farm.totalProduction = round2(active.reduce((s, a) => s + a.production, 0));
  farm.totalEnergyCost = round2(active.reduce((s, a) => s + a.energyCost, 0));
  farm.updatedAt = Date.now();
}

function seedRegistry(registry: Registry): Registry {
  const key = DEV_DEMO_RECIPIENT_EMAIL;
  if (!registry[key]) {
    registry[key] = {
      uid: DEV_DEMO_RECIPIENT_UID,
      email: key,
      user: {
        ...createPeerUser(DEV_DEMO_RECIPIENT_UID, key),
        nickname: 'DemoPeer',
        profileComplete: true,
      },
      farm: createPeerFarm(DEV_DEMO_RECIPIENT_UID),
    };
  }
  return registry;
}

function loadRegistry(): Registry {
  try {
    const raw = localStorage.getItem(REGISTRY_KEY);
    if (raw) {
      return seedRegistry(JSON.parse(raw) as Registry);
    }
  } catch {
    /* ignore */
  }
  const initial = seedRegistry({});
  localStorage.setItem(REGISTRY_KEY, JSON.stringify(initial));
  return initial;
}

function persistRegistry(registry: Registry) {
  localStorage.setItem(REGISTRY_KEY, JSON.stringify(registry));
}

export function findDevAccountByEmail(email: string): DevAccountEntry | null {
  const normalized = email.trim().toLowerCase();
  const registry = loadRegistry();
  return registry[normalized] ?? null;
}

export function findDevAccountByNickname(nickname: string): DevAccountEntry | null {
  const trimmed = nickname.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  const registry = loadRegistry();
  for (const entry of Object.values(registry)) {
    if (entry.user.nickname?.toLowerCase() === lower) return entry;
  }
  return null;
}

export function findDevAccountByUid(uid: string): DevAccountEntry | null {
  const registry = loadRegistry();
  for (const entry of Object.values(registry)) {
    if (entry.uid === uid) return entry;
  }
  return null;
}

export function listDevAccountEntries(): DevAccountEntry[] {
  return Object.values(loadRegistry());
}

export function saveDevAccountEntry(entry: DevAccountEntry) {
  const registry = loadRegistry();
  registry[entry.email] = entry;
  persistRegistry(registry);
}

export function ensureDevAccount(email: string): DevAccountEntry {
  const normalized = email.trim().toLowerCase();
  if (normalized === DEV_PLAYER_EMAIL.trim().toLowerCase()) {
    throw new Error('Usa tu granja actual; no hace falta crear cuenta destino');
  }
  const registry = loadRegistry();
  if (!registry[normalized]) {
    const uid = `local-peer-${normalized.replace(/[^a-z0-9]/g, '-').slice(0, 24)}-${Date.now()}`;
    registry[normalized] = {
      uid,
      email: normalized,
      user: createPeerUser(uid, normalized),
      farm: createPeerFarm(uid),
    };
    persistRegistry(registry);
  }
  return registry[normalized];
}

export function deliverAsicToDevAccount(
  email: string,
  asic: ASIC
): DevAccountEntry | null {
  const entry = ensureDevAccount(email);
  if (!canAddMachineToFarm(entry.farm.asics.length, entry.user.farmExtraSlots)) {
    return null;
  }
  const delivered: ASIC = JSON.parse(JSON.stringify(asic)) as ASIC;
  delivered.id = `${delivered.type}-xfer-${Date.now()}`;
  delivered.boughtAt = Date.now();
  normalizeAsicClaimTimer(delivered);
  ensureLastEnergyPaid(delivered);
  entry.farm.asics.push(delivered);
  recalcFarmTotals(entry.farm);
  entry.user.updatedAt = Date.now();

  const registry = loadRegistry();
  registry[entry.email] = entry;
  persistRegistry(registry);
  return entry;
}
