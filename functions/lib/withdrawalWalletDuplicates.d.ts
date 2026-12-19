import { type WithdrawalNetworkId } from './config/withdrawalPayout';
export interface SharedWithdrawalWalletAccount {
    uid: string;
    email: string;
    nickname: string | null;
    blocked: boolean;
    blockedReason: string | null;
    createdAt: number;
}
export interface DuplicateWithdrawalWalletGroup {
    network: string;
    address: string;
    walletKey: string;
    accountCount: number;
    accounts: SharedWithdrawalWalletAccount[];
}
export declare function normalizeWithdrawalAddressForCompare(network: WithdrawalNetworkId, address: string): string;
export declare function buildWithdrawalWalletKey(network: string | undefined | null, address: string | undefined | null): string | null;
export declare function findSharedWithdrawalWalletAccounts(targetUid: string, network: string | null | undefined, address: string | null | undefined): Promise<SharedWithdrawalWalletAccount[]>;
export declare function findDuplicateWithdrawalWalletGroups(): Promise<DuplicateWithdrawalWalletGroup[]>;
//# sourceMappingURL=withdrawalWalletDuplicates.d.ts.map