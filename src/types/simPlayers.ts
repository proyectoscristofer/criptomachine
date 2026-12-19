import type { GameServerId } from '../config/gameServers';
import type { SimNicknameTranslateTarget } from '../utils/simNicknameTranslate';

export type BulkNicknameLanguage = SimNicknameTranslateTarget | 'none';

export interface SimPlayer {
  id: string;
  nickname: string;
  nicknameLower: string;
  serverId: GameServerId;
  enabled: boolean;
  nationality?: string;
  machineTypes: string[];
  farmExtraSlots?: number;
  metaBotActive?: boolean;
  lastActiveAt: number;
  createdAt: number;
  updatedAt: number;
  createdBy: string;
}

export interface SimPlayersDailyAutoConfig {
  enabled: boolean;
  lastRunDayKey?: string;
  lastRunAt?: number;
  lastCount?: number;
  minCount: number;
  maxCount: number;
}

export interface ServerPopulationBreakdown {
  real: number;
  sim: number;
  total: number;
}

export interface ServerPopulationStats {
  byServer: Record<GameServerId, ServerPopulationBreakdown>;
  uniqueRealPlayers: number;
  totalSimPlayers: number;
  totalListedFarms: number;
}

export interface SimPlayersAdminData {
  players: SimPlayer[];
  countsByServer: Record<GameServerId, number>;
  enabledCount: number;
  totalCount: number;
  dailyAuto?: SimPlayersDailyAutoConfig;
  population?: ServerPopulationStats;
}

export interface ServerPresenceEntry {
  simCount: number;
  loadPercent: number;
}

export interface ServerPresenceData {
  asia: ServerPresenceEntry;
  europe: ServerPresenceEntry;
  latam: ServerPresenceEntry;
  updatedAt: number;
}

export interface CreateSimPlayerRequest {
  nickname: string;
  serverId: GameServerId;
  machineTypes?: string[];
  metaBotActive?: boolean;
  enabled?: boolean;
}

export interface UpdateSimPlayerRequest {
  id: string;
  nickname?: string;
  serverId?: GameServerId;
  enabled?: boolean;
  nationality?: string;
  machineTypes?: string[];
  farmExtraSlots?: number;
  metaBotActive?: boolean;
}

export interface BulkDeleteSimPlayersRequest {
  ids: string[];
}

export interface BulkCreateSimPlayersRequest {
  count?: number;
  serverId?: GameServerId;
  namePrefix?: string;
  /** Traduce apodos generados desde español; `none` = apodos latinos sin traducir */
  nicknameLanguage?: BulkNicknameLanguage;
  /** Si se define, todos los jugadores del lote llevan exactamente estas máquinas */
  machineTypes?: string[];
  /** Granjas con producción diaria ~$80–200 (loadout seeded por apodo) */
  highProduction?: boolean;
  /** Granjas top con preset aleatorio distinto por jugador ($80–200) */
  highProductionRandom?: boolean;
  metaBotActive?: boolean;
  /** Lote previsualizado: crea exactamente estos jugadores */
  players?: BulkSimPlayerDraft[];
}

export interface BulkSimPlayerDraft {
  nickname: string;
  serverId: GameServerId;
  machineTypes: string[];
  metaBotActive?: boolean;
}
