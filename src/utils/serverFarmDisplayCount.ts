import type { GameServerId } from '../config/gameServers';

/** Contador visible inicial por servidor. */
const BASE_FARM_COUNT = 643;

/** Día 0 del contador (= BASE_FARM_COUNT). 9 jun 2026 UTC. */
const COUNT_EPOCH_MS = Date.UTC(2026, 5, 9);

const MS_PER_DAY = 86_400_000;

function utcDayIndex(ms: number): number {
  return Math.floor(ms / MS_PER_DAY);
}

/** Incremento diario determinista entre 3 y 10 granjas. */
function dailyIncrement(serverId: GameServerId, dayIndex: number): number {
  let seed = dayIndex * 1_103 + serverId.charCodeAt(0) * 89 + serverId.length * 41;
  seed = (seed ^ (seed >>> 16)) >>> 0;
  seed = (Math.imul(seed, 0x9e3779b1) ^ seed) >>> 0;
  return 3 + (seed % 8);
}

/** Granjas mostradas en el top: base + crecimiento diario simulado. */
export function getServerFarmDisplayCount(serverId: GameServerId, now = Date.now()): number {
  const elapsedDays = Math.max(0, utcDayIndex(now) - utcDayIndex(COUNT_EPOCH_MS));
  let total = BASE_FARM_COUNT;
  for (let day = 0; day < elapsedDays; day++) {
    total += dailyIncrement(serverId, day);
  }
  return total;
}
