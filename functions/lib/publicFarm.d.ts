interface UserDoc {
    uid: string;
    nickname?: string;
    nicknameLower?: string;
    farmExtraSlots?: number;
    metaBotExpiresAt?: number;
    metaBotEnabled?: boolean;
    blocked?: boolean;
}
export declare function findUserByNickname(nickname: string): Promise<UserDoc | null>;
export declare const getPublicFarmByNickname: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export {};
//# sourceMappingURL=publicFarm.d.ts.map