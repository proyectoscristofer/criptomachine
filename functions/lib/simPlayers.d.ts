import { type GameServerId } from './config/gameServers';
declare function nicknameLookupKey(nickname: string): string;
export { nicknameLookupKey };
export declare function sanitizeSimNickname(raw: string): string;
export interface SimPlayerDoc {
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
interface ServerPresenceEntry {
    simCount: number;
    loadPercent: number;
}
export interface ServerPresenceDoc {
    asia: ServerPresenceEntry;
    europe: ServerPresenceEntry;
    latam: ServerPresenceEntry;
    updatedAt: number;
}
export declare function refreshServerPresence(now?: number): Promise<ServerPresenceDoc>;
export declare function buildSimPublicFarm(sim: SimPlayerDoc, displayNickname: string): {
    nickname: string;
    farmExtraSlots: number;
    slotCapacity: number;
    machineCount: number;
    totalProduction: number;
    totalEnergyCost: number;
    metaBotActive: boolean;
    metaBotRunning: boolean;
    asics: {
        id: string;
        type: string;
        level: number;
        status: string;
        durability: number;
        maxDurability: number;
        energyCost: number;
        production: number;
        lastClaim: number;
        lastEnergyPaid: number;
        disasterPaused: boolean;
        profitMultiplier: number;
    }[];
};
export declare const getSimPlayersAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const translateSimPlayerNickname: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const createSimPlayer: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const updateSimPlayer: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const deleteSimPlayer: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const bulkCreateSimPlayers: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const getServerPresence: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const processSimPlayers: import("firebase-functions/v2/scheduler").ScheduleFunction;
//# sourceMappingURL=simPlayers.d.ts.map