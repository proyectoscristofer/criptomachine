export interface AdminSharedWithdrawalWalletAccount {
  uid: string;
  email: string;
  nickname: string | null;
  blocked: boolean;
  blockedReason: string | null;
  createdAt: number;
}

export interface AdminDuplicateWithdrawalWalletGroup {
  network: string;
  address: string;
  walletKey: string;
  accountCount: number;
  accounts: AdminSharedWithdrawalWalletAccount[];
}

export interface AdminDuplicateWithdrawalWalletsData {
  groups: AdminDuplicateWithdrawalWalletGroup[];
  groupCount: number;
  duplicateAccountCount: number;
}
