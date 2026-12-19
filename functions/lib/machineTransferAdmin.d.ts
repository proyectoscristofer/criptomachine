export type MachineTransferRequestStatus = 'pending' | 'approved' | 'rejected';
export type MachineTransferReviewDecision = 'approved' | 'rejected';
interface TransferAsic {
    id: string;
    type: string;
    level: number;
    status: 'active' | 'offline' | 'broken' | 'maintenance';
    production: number;
    energyCost: number;
    boughtAt: number;
    lastClaim: number;
    lastEnergyPaid?: number;
    disasterPaused?: boolean;
    [key: string]: unknown;
}
interface UserDoc {
    uid: string;
    email: string;
    balance: number;
    farmExtraSlots?: number;
}
interface FarmDoc {
    asics: TransferAsic[];
    totalProduction: number;
    totalEnergyCost: number;
}
export interface MachineTransferRequestDoc {
    id: string;
    senderUid: string;
    senderEmail: string;
    recipientUid: string;
    recipientEmail: string;
    recipientLabel: string;
    originalAsicId: string;
    asicType: string;
    fee: number;
    asic: TransferAsic;
    status: MachineTransferRequestStatus;
    createdAt: number;
    updatedAt: number;
    reviewedAt?: number;
    reviewedBy?: string;
}
declare function round2(n: number): number;
declare function transferFeeForType(type: string): number;
declare function recalcFarmTotalsFromAsics(asics: TransferAsic[]): {
    totalProduction: number;
    totalEnergyCost: number;
};
export declare const getMachineTransferRequestsAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const reviewMachineTransferAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export { transferFeeForType, round2, recalcFarmTotalsFromAsics };
export type { TransferAsic, UserDoc as TransferUserDoc, FarmDoc as TransferFarmDoc };
//# sourceMappingURL=machineTransferAdmin.d.ts.map