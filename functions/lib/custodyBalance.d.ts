import { type PaykassaErrorKey } from './paykassa';
import type { WithdrawalNetworkId } from './config/withdrawalPayout';
export interface CustodyBalanceLine {
    currency: string;
    amount: number;
    pendingAmount: number;
    usdEstimate: number;
}
export interface AdminCustodyAlert {
    availableUsd: number;
    pendingUsd: number;
    openWithdrawalsUsd: number;
    mcmInCirculation: number;
    coverageRatio: number;
    lowLiquidity: boolean;
    lines: CustodyBalanceLine[];
    provider: 'paykassa';
    fetchedAt: number;
    error?: string;
    errorKey?: PaykassaErrorKey;
}
/** Comprueba si la wallet PayKassa de la red tiene fondos para este retiro neto (USD). */
export declare function canPayoutWithdrawal(netMcm: number, network: WithdrawalNetworkId): Promise<boolean>;
export declare function fetchAdminCustodyAlert(mcmInCirculation: number): Promise<AdminCustodyAlert>;
//# sourceMappingURL=custodyBalance.d.ts.map