interface UserLike {
    balance: number;
    farmExtraSlots?: number;
}
export declare function assertFarmHasSlotForMachine(currentMachineCount: number, user: Pick<UserLike, 'farmExtraSlots'>): void;
export declare const purchaseFarmSlot: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export {};
//# sourceMappingURL=farmSlots.d.ts.map