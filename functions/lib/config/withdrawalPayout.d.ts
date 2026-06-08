export type WithdrawalNetworkId = 'TRC20' | 'BEP20' | 'BTC' | 'TRX';
export declare const WITHDRAWAL_NETWORK_IDS: WithdrawalNetworkId[];
export declare function isWithdrawalNetworkId(value: string): value is WithdrawalNetworkId;
export declare function validateWithdrawalAddress(network: WithdrawalNetworkId, address: string): boolean;
//# sourceMappingURL=withdrawalPayout.d.ts.map