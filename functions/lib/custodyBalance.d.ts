import { type NowPaymentsErrorKey } from './nowpayments';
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
    mode: 'sandbox' | 'live';
    fetchedAt: number;
    error?: string;
    errorKey?: NowPaymentsErrorKey;
    rejectedIp?: string;
}
export declare function fetchAdminCustodyAlert(mcmInCirculation: number): Promise<AdminCustodyAlert>;
//# sourceMappingURL=custodyBalance.d.ts.map