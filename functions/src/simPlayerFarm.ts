import { getFarmSlotCapacity } from './config/farmSlots';
import { MACHINE_CONFIGS } from './machines';

export type SimFarmBand = 'low' | 'mid' | 'high' | 'whale';

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MACHINE_TYPES_BY_BAND: Record<SimFarmBand, string[]> = {
  low: [],
  mid: [],
  high: [],
  whale: [],
};

for (const [type, cfg] of Object.entries(MACHINE_CONFIGS)) {
  const p = cfg.production;
  if (p < 15) MACHINE_TYPES_BY_BAND.low.push(type);
  else if (p < 80) MACHINE_TYPES_BY_BAND.mid.push(type);
  else if (p < 200) MACHINE_TYPES_BY_BAND.high.push(type);
  else MACHINE_TYPES_BY_BAND.whale.push(type);
}

function poolForBand(band: SimFarmBand): string[] {
  if (band === 'whale') return MACHINE_TYPES_BY_BAND.whale;
  if (band === 'high') return [...MACHINE_TYPES_BY_BAND.high, ...MACHINE_TYPES_BY_BAND.mid];
  if (band === 'mid') return [...MACHINE_TYPES_BY_BAND.mid, ...MACHINE_TYPES_BY_BAND.low];
  return MACHINE_TYPES_BY_BAND.low.length
    ? MACHINE_TYPES_BY_BAND.low
    : Object.keys(MACHINE_CONFIGS);
}

export function inferSimFarmBand(machineTypes: string[] | undefined): SimFarmBand {
  const types = (machineTypes ?? []).filter((t) => MACHINE_CONFIGS[t]);
  if (!types.length) return 'mid';

  const maxProd = Math.max(...types.map((t) => MACHINE_CONFIGS[t].production));
  const avgProd = types.reduce((s, t) => s + MACHINE_CONFIGS[t].production, 0) / types.length;

  if (maxProd >= 200 || avgProd >= 120 || types.length >= 15) return 'whale';
  if (maxProd >= 80 || avgProd >= 45) return 'high';
  if (maxProd >= 15 || types.length >= 4) return 'mid';
  return 'low';
}

function machineCountRange(band: SimFarmBand, capacity: number): { min: number; max: number } {
  const cap = Math.max(1, capacity);
  switch (band) {
    case 'whale':
      return { min: 2, max: Math.min(cap, 6) };
    case 'high':
      return { min: 2, max: Math.min(cap, 9) };
    case 'mid':
      return { min: 1, max: Math.min(cap, 6) };
    default:
      return { min: 1, max: Math.min(cap, 4) };
  }
}

export function generateSimFarmLoadout(input: {
  nicknameLower: string;
  createdAt: number;
  farmExtraSlots?: number;
  machineTypes?: string[];
  band?: SimFarmBand;
}): string[] {
  const seed = hashSeed(`${input.nicknameLower}:${input.createdAt}`);
  const rnd = mulberry32(seed);
  const capacity = getFarmSlotCapacity(input.farmExtraSlots ?? 0);
  const band = input.band ?? inferSimFarmBand(input.machineTypes);
  const pool = poolForBand(band);
  const { min, max } = machineCountRange(band, capacity);
  const count = min + Math.floor(rnd() * (max - min + 1));

  const types: string[] = [];
  for (let i = 0; i < count; i++) {
    types.push(pool[Math.floor(rnd() * pool.length)]!);
  }
  return types;
}

function machineProductionJitter(seed: number, index: number): number {
  return 0.9 + (((seed + index * 7919) >>> 0) % 2000) / 10000;
}

export function computeSimFarmMachineProductions(
  machineTypes: string[],
  seedInput: string
): number[] {
  const seed = hashSeed(seedInput);
  return machineTypes.map((type, i) => {
    const cfg = MACHINE_CONFIGS[type];
    if (!cfg) return 0;
    return Math.round(cfg.production * machineProductionJitter(seed, i) * 100) / 100;
  });
}

export function computeSimFarmProduction(machineTypes: string[], seedInput: string): number {
  const productions = computeSimFarmMachineProductions(machineTypes, seedInput);
  const total = productions.reduce((s, p) => s + p, 0);
  return Math.round(total * 100) / 100;
}

export function resolveSimFarmForDisplay(sim: {
  nicknameLower: string;
  createdAt: number;
  farmExtraSlots?: number;
  machineTypes?: string[];
}): { machineTypes: string[]; totalProduction: number } {
  const machineTypes = generateSimFarmLoadout(sim);
  const totalProduction = computeSimFarmProduction(
    machineTypes,
    `${sim.nicknameLower}:${sim.createdAt}:prod`
  );
  return { machineTypes, totalProduction };
}
