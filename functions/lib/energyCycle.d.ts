interface EnergyAsic {
    lastEnergyPaid?: number;
    boughtAt: number;
    createdAt: number;
    status: string;
    durability: number;
    disasterPaused?: boolean;
    lastClaim?: number;
    offlineSince?: number;
    nextRepairDue?: number;
}
export declare function getLastEnergyPaid(asic: EnergyAsic): number;
export declare function getEnergyCoveredUntil(asic: EnergyAsic): number;
export declare function isMachineMining(asic: Pick<EnergyAsic, 'status' | 'disasterPaused'>): boolean;
export declare function markOfflinePause(asic: EnergyAsic, now?: number): void;
export declare function resumeOfflinePause(asic: EnergyAsic, now?: number): void;
export declare function applyEnergyShutdown(asics: EnergyAsic[], now?: number): void;
export declare function canPayEnergy(asic: {
    status: string;
}): boolean;
export declare function canReactivateWithEnergy(asic: {
    status: string;
    disasterPaused?: boolean;
}): boolean;
export declare function selectEnergyPaymentTargets<T extends {
    id: string;
    status: string;
    disasterPaused?: boolean;
}>(asics: T[], asicIds?: string[], opts?: {
    includeOffline?: boolean;
}): T[];
export declare function reactivateAfterEnergyPaid(asic: EnergyAsic): void;
export declare function applyEnergyPayment(asic: EnergyAsic, now?: number): void;
export declare function hasEnergyForClaim(asic: EnergyAsic, now?: number): boolean;
export declare function getPrepaidEnergyDays(asic: EnergyAsic, now?: number): number;
export {};
//# sourceMappingURL=energyCycle.d.ts.map