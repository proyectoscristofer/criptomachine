export type UserTransactionType = 'marketplace_purchase' | 'marketplace_sale' | 'mcm_transfer_sent' | 'mcm_transfer_received';
/** User-visible marketplace transaction log (client-readable) */
export declare function logUserTransaction(params: {
    uid: string;
    type: UserTransactionType;
    amountMcm: number;
    machineType?: string;
    listingId?: string;
    asicId?: string;
    description?: string;
}): Promise<void>;
//# sourceMappingURL=userTransactions.d.ts.map