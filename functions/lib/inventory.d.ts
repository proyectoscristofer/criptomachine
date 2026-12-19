import type { Transaction } from 'firebase-admin/firestore';
import { type SurpriseBoxLine } from './surpriseBoxes';
export type MachineDestination = 'farm' | 'inventory';
export interface InventoryAsic {
    id: string;
    type: string;
    level: number;
    status: 'active' | 'offline' | 'broken' | 'maintenance';
    durability: number;
    maxDurability?: number;
    energyCost: number;
    production: number;
    lastClaim: number;
    lastEnergyPaid?: number;
    createdAt: number;
    boughtAt: number;
    nextRepairDue?: number;
    offlineSince?: number;
    disasterPaused?: boolean;
    inventoryPaused?: boolean;
    profitMultiplier?: number;
    totalEarned?: number;
}
export interface UserInventoryDoc {
    uid: string;
    machines: InventoryAsic[];
    unopenedBoxes: Partial<Record<string, number>>;
    consumables?: Partial<Record<string, number>>;
    updatedAt: number;
}
interface UserLike {
    farmExtraSlots?: number;
    balance?: number;
    fragments?: Record<string, number>;
}
export declare function createAsicFromConfig(machineType: string, machineConfig: {
    energyCost: number;
    production: number;
    level?: number;
}, asicId?: string): InventoryAsic;
export declare function assertMachineNotListed(transaction: Transaction, uid: string, asicId: string): Promise<void>;
export declare function pauseAsicForInventory(asic: InventoryAsic, now?: number): InventoryAsic;
export declare function resumeAsicFromInventory(asic: InventoryAsic, now?: number): InventoryAsic;
export declare function addMachineToFarmOrInventory(transaction: Transaction, uid: string, asic: InventoryAsic, user: Pick<UserLike, 'farmExtraSlots'>): Promise<{
    destination: MachineDestination;
    asicId: string;
}>;
export declare function addUnopenedBoxesToInventory(transaction: Transaction, uid: string, line: SurpriseBoxLine, quantity: number): Promise<void>;
export declare const deployMachineFromInventory: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const storeMachineInInventory: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const openSurpriseBox: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export {};
//# sourceMappingURL=inventory.d.ts.map