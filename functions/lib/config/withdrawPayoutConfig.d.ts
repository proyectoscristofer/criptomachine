import type { WithdrawalNetworkId } from './withdrawalPayout';
/** Red de retiro → PayKassa system ID */
export declare const WITHDRAWAL_NETWORK_PAYOUT: Record<WithdrawalNetworkId, number>;
/** Red de retiro → PayKassa currency */
export declare const WITHDRAWAL_NETWORK_CURRENCY: Record<WithdrawalNetworkId, string>;
/** Estados PayKassa que marcan el retiro como enviado */
export declare const PAYOUT_FINISHED_STATUSES: Set<string>;
/** Estados terminales fallidos — reembolso al jugador */
export declare const PAYOUT_FAILED_STATUSES: Set<string>;
export interface PaykassaWithdrawalSnapshot {
    status: string;
    type?: string;
    tx_url?: string;
    tx?: Array<{
        txid?: string;
        tx_url?: string;
        url?: string;
    }>;
    tx_id?: string | string[];
    finished_at_utc?: number | null;
}
/** Cash-out aceptado o con prueba on-chain cuenta como enviado. */
export declare function isPaykassaWithdrawalFinished(op: PaykassaWithdrawalSnapshot): boolean;
//# sourceMappingURL=withdrawPayoutConfig.d.ts.map