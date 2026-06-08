export type GameServerId = 'asia' | 'europe' | 'latam';
export declare const GAME_SERVER_IDS: GameServerId[];
export declare const LOAD_CAP: Record<GameServerId, number>;
export declare const BASE_LOAD: Record<GameServerId, number>;
export declare function hourWiggle(serverId: GameServerId, now?: number): number;
export declare function computeServerLoadPercent(serverId: GameServerId, simCount: number, now?: number): number;
export declare function isGameServerId(value: string): value is GameServerId;
//# sourceMappingURL=gameServers.d.ts.map