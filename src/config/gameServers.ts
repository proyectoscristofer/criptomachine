export type GameServerId = 'asia' | 'europe' | 'latam';

export interface GameServerDefinition {
  id: GameServerId;
  icon: string;
  /** UTC offset label for display */
  timezoneLabel: string;
}

export const GAME_SERVERS: GameServerDefinition[] = [
  { id: 'asia', icon: '🌏', timezoneLabel: 'UTC+8' },
  { id: 'europe', icon: '🌍', timezoneLabel: 'UTC+1' },
  { id: 'latam', icon: '🌎', timezoneLabel: 'UTC-3' },
];

const LOAD_CAP: Record<GameServerId, number> = {
  asia: 60,
  europe: 26,
  latam: 26,
};

const BASE_LOAD: Record<GameServerId, number> = {
  asia: 47,
  europe: 14,
  latam: 11,
};

/** Ocupación simulada. Asia hasta 60%; Europa y Latam hasta 26%. */
export function getSimulatedServerLoad(serverId: GameServerId, now = Date.now()): number {
  const hour = new Date(now).getUTCHours();
  const seed = serverId.charCodeAt(0) + hour * 7;
  const wiggle = Math.sin(seed * 0.41) * 8 + Math.cos(seed * 0.17) * 5;
  const cap = LOAD_CAP[serverId];
  const floor = 6;
  return Math.round(Math.min(cap, Math.max(floor, BASE_LOAD[serverId] + wiggle)));
}

export type ServerLoadTier = 'low' | 'medium' | 'high';

export function getServerLoadTier(load: number): ServerLoadTier {
  if (load < 50) return 'low';
  if (load < 80) return 'medium';
  return 'high';
}

/** Best-effort region hint from browser timezone. */
export function suggestServerFromTimezone(): GameServerId {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (
      tz.startsWith('Asia/') ||
      tz.startsWith('Australia/') ||
      tz.startsWith('Pacific/') ||
      tz === 'Indian/Maldives'
    ) {
      return 'asia';
    }
    if (
      tz.startsWith('America/Argentina') ||
      tz.startsWith('America/Bogota') ||
      tz.startsWith('America/Caracas') ||
      tz.startsWith('America/Chicago') ||
      tz.startsWith('America/Lima') ||
      tz.startsWith('America/Mexico') ||
      tz.startsWith('America/Panama') ||
      tz.startsWith('America/Santiago') ||
      tz.startsWith('America/Sao_Paulo') ||
      tz.startsWith('America/Toronto') ||
      tz.startsWith('America/New_York') ||
      tz.startsWith('America/Los_Angeles')
    ) {
      return 'latam';
    }
  } catch {
    /* ignore */
  }
  return 'europe';
}

export function isGameServerId(value: string): value is GameServerId {
  return value === 'asia' || value === 'europe' || value === 'latam';
}
