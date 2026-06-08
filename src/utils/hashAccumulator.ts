export const HASH_DAY_MS = 24 * 60 * 60 * 1000;
export const HASH_MAX = 6;
export const HASH_TICK_MS = 100;
export const HASH_DECIMALS = 6;

export interface HashAccumulatorSnapshot {
  ratio: number;
  hashCount: number;
  mcmPending: number;
  fillPct: number;
  isComplete: boolean;
  mcmPerSecond: number;
}

export function computeHashAccumulator(
  lastClaim: number,
  dailyProduction: number,
  now: number,
  active = true
): HashAccumulatorSnapshot {
  const elapsed = active ? Math.max(0, now - lastClaim) : 0;
  const ratio = Math.min(1, elapsed / HASH_DAY_MS);
  const hashCount = ratio * HASH_MAX;
  const mcmPending = ratio * dailyProduction;
  const mcmPerSecond = dailyProduction / (HASH_DAY_MS / 1000);
  return {
    ratio,
    hashCount,
    mcmPending,
    fillPct: ratio * 100,
    isComplete: ratio >= 1,
    mcmPerSecond,
  };
}

export function splitHashCounter(value: number, decimals = HASH_DECIMALS) {
  const clamped = Math.max(0, value);
  const fixed = clamped.toFixed(decimals);
  const [intPart, fracPart = ''] = fixed.split('.');
  return { intPart, fracPart, fixed };
}
