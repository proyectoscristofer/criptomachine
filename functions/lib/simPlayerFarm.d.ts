export type SimFarmBand = 'low' | 'mid' | 'high' | 'whale';
export declare function inferSimFarmBand(machineTypes: string[] | undefined): SimFarmBand;
export declare function generateSimFarmLoadout(input: {
    nicknameLower: string;
    createdAt: number;
    farmExtraSlots?: number;
    machineTypes?: string[];
    band?: SimFarmBand;
}): string[];
export declare function computeSimFarmMachineProductions(machineTypes: string[], seedInput: string): number[];
export declare function computeSimFarmProduction(machineTypes: string[], seedInput: string): number;
export declare function resolveSimFarmForDisplay(sim: {
    nicknameLower: string;
    createdAt: number;
    farmExtraSlots?: number;
    machineTypes?: string[];
}): {
    machineTypes: string[];
    totalProduction: number;
};
//# sourceMappingURL=simPlayerFarm.d.ts.map