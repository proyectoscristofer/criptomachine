import type { GameServerId } from '../config/gameServers';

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

export interface SimPlayersAdminData {
  players: SimPlayer[];
  countsByServer: Record<GameServerId, number>;
  enabledCount: number;
  totalCount: number;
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

export interface BulkCreateSimPlayersRequest {
  count: number;
  serverId?: GameServerId;
  namePrefix?: string;
}
