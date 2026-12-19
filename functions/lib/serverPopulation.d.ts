import { type GameServerId } from './config/gameServers';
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
export declare function computeAllServerPopulation(): Promise<ServerPopulationStats>;
//# sourceMappingURL=serverPopulation.d.ts.map