export type NaturalDisasterType = 'blizzard' | 'storm' | 'sandstorm' | 'tornado';
export interface ActiveNaturalDisasterDoc {
    type: NaturalDisasterType;
    startedAt: number;
    endsAt: number;
    lastSandstormRepairAt?: number;
    lastBlizzardFreezeAt?: number;
    lastTornadoGustAt?: number;
    countermeasure?: string;
    countermeasureActivatedAt?: number;
    triggeredBy?: string;
    triggeredAt?: number;
}
export declare const NATURAL_DISASTER_TYPES: NaturalDisasterType[];
export declare const DISASTER_DURATION_MS: number;
export declare const STORM_PRODUCTION_MULTIPLIER = 0.5;
export declare const BLIZZARD_ENERGY_MULTIPLIER = 2;
export interface DisasterFarmAsic {
    status: string;
    durability: number;
    maxDurability?: number;
    disasterPaused?: boolean;
    offlineSince?: number;
    lastClaim?: number;
    nextRepairDue?: number;
}
export declare function applyTornadoShieldRestore(asics: DisasterFarmAsic[]): void;
export declare function applyDisasterStartEffects(type: NaturalDisasterType, asics: DisasterFarmAsic[], disaster: ActiveNaturalDisasterDoc, now?: number): void;
export declare function clearDisasterFlagsFromAsics(asics: DisasterFarmAsic[]): void;
export declare function getActiveDisasterProductionMultiplier(disaster: ActiveNaturalDisasterDoc | null | undefined, now?: number, stormShieldUntil?: number): number;
export declare function getActiveDisasterEnergyMultiplier(disaster: ActiveNaturalDisasterDoc | null | undefined, now?: number, blizzardShieldUntil?: number): number;
export declare function applyBlizzardShieldUnfreeze(asics: DisasterFarmAsic[]): void;
export declare function isNaturalDisasterType(value: string): value is NaturalDisasterType;
//# sourceMappingURL=naturalDisasters.d.ts.map