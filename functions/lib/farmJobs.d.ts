export declare const FARM_JOB_PROFILES = "farmJobProfiles";
export declare const FARM_JOB_REQUESTS = "farmJobRequests";
export declare const FARM_JOB_ASSIGNMENTS = "farmJobAssignments";
export interface FarmJobProfile {
    uid: string;
    availableAsWorker: boolean;
    nickname: string;
    nicknameLower: string;
    gameServerId?: string;
    updatedAt: number;
}
export interface FarmJobRequest {
    ownerUid: string;
    workerUid: string;
    ownerNickname: string;
    workerNickname: string;
    feeMcm: number;
    status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
    createdAt: number;
    updatedAt: number;
}
export interface FarmJobAssignment {
    ownerUid: string;
    workerUid: string;
    ownerNickname: string;
    workerNickname: string;
    feeMcm: number;
    active: boolean;
    lastRunAt: number;
    createdAt: number;
    updatedAt: number;
}
export declare function hasActiveFarmWorker(ownerUid: string): Promise<boolean>;
/** Opt-in: Quiero ser trabajador */
export declare const setWorkerAvailability: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
/** Lista jugadores del servidor + flag availableAsWorker */
export declare const listFarmJobPlayers: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
/** Dueño solicita trabajo a un trabajador disponible */
export declare const requestFarmJob: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
/** Trabajador acepta o rechaza */
export declare const respondFarmJobRequest: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const cancelFarmJob: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
/** Estado del panel Trabajos para el usuario actual */
export declare const getFarmJobsState: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
/** Trabajador ejecuta turno en la granja del dueño */
export declare const runFarmJobTurn: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
/**
 * Trabajador ejecuta UNA acción concreta (pagar energía, recolectar o reparar).
 * El sueldo se cobra una vez cada 24 h: en la primera acción del ciclo.
 */
export declare const runFarmJobAction: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
/** Guarda token FCM del trabajador */
export declare const registerFcmToken: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
//# sourceMappingURL=farmJobs.d.ts.map