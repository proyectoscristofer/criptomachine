import { getFusionResultConfig } from './machineBalance';
export interface MachineConfig {
    type: string;
    level: number;
    price: number;
    production: number;
    energyCost: number;
    repairCost: number;
    wearRate: number;
}
export declare const MACHINE_CONFIGS: Record<string, MachineConfig>;
export declare const FUSION_BY_BASE: Record<string, string>;
export declare const calculateNetDailyProfit: (machineType: string) => number;
export declare const calculateROI: (machineType: string) => number;
export { getFusionResultConfig };
//# sourceMappingURL=machines.d.ts.map