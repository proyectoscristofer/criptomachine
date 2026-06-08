export type GameServerId = 'asia' | 'europe' | 'latam';

export const GAME_SERVER_IDS: GameServerId[] = ['asia', 'europe', 'latam'];

export const LOAD_CAP: Record<GameServerId, number> = {
  asia: 60,
  europe: 26,
  latam: 26,
};

export const BASE_LOAD: Record<GameServerId, number> = {
  asia: 47,
  europe: 14,
  latam: 11,
};

export function hourWiggle(serverId: GameServerId, now = Date.now()): number {
  const hour = new Date(now).getUTCHours();
  const seed = serverId.charCodeAt(0) + hour * 7;
  return Math.sin(seed * 0.41) * 3 + Math.cos(seed * 0.17) * 2;
}

export function computeServerLoadPercent(
  serverId: GameServerId,
  simCount: number,
  now = Date.now()
): number {
  const cap = LOAD_CAP[serverId];
  const floor = 6;
  const raw = BASE_LOAD[serverId] + simCount * 0.8 + hourWiggle(serverId, now);
  return Math.round(Math.min(cap, Math.max(floor, raw)));
}

export function isGameServerId(value: string): value is GameServerId {
  return value === 'asia' || value === 'europe' || value === 'latam';
}
