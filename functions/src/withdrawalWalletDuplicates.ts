import { db } from './firebaseAdmin';
import {
  isWithdrawalNetworkId,
  validateWithdrawalAddress,
  type WithdrawalNetworkId,
} from './config/withdrawalPayout';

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

interface UserWalletRow {
  uid: string;
  email: string;
  nickname?: string;
  blocked?: boolean;
  blockedReason?: string;
  createdAt: number;
  withdrawalNetwork?: string;
  withdrawalAddress?: string;
}

export function normalizeWithdrawalAddressForCompare(
  network: WithdrawalNetworkId,
  address: string
): string {
  const trimmed = address.trim();
  return network === 'BEP20' ? trimmed.toLowerCase() : trimmed;
}

export function buildWithdrawalWalletKey(
  network: string | undefined | null,
  address: string | undefined | null
): string | null {
  const net = String(network ?? '').trim();
  const addr = String(address ?? '').trim();
  if (!net || !addr) return null;
  if (!isWithdrawalNetworkId(net)) return null;
  if (!validateWithdrawalAddress(net, addr)) return null;
  return `${net}:${normalizeWithdrawalAddressForCompare(net, addr)}`;
}

function toSharedAccount(user: UserWalletRow): SharedWithdrawalWalletAccount {
  return {
    uid: user.uid,
    email: user.email,
    nickname: user.nickname ?? null,
    blocked: user.blocked === true,
    blockedReason: user.blockedReason ?? null,
    createdAt: user.createdAt,
  };
}

async function loadUsersWithWithdrawalWallets(): Promise<UserWalletRow[]> {
  const snap = await db
    .collection('users')
    .select(
      'email',
      'nickname',
      'blocked',
      'blockedReason',
      'createdAt',
      'withdrawalNetwork',
      'withdrawalAddress'
    )
    .get();

  const rows: UserWalletRow[] = [];
  snap.forEach((doc) => {
    const data = doc.data() as Omit<UserWalletRow, 'uid'>;
    if (!buildWithdrawalWalletKey(data.withdrawalNetwork, data.withdrawalAddress)) return;
    rows.push({ uid: doc.id, ...data });
  });
  return rows;
}

export async function findSharedWithdrawalWalletAccounts(
  targetUid: string,
  network: string | null | undefined,
  address: string | null | undefined
): Promise<SharedWithdrawalWalletAccount[]> {
  const targetKey = buildWithdrawalWalletKey(network, address);
  if (!targetKey) return [];

  const users = await loadUsersWithWithdrawalWallets();
  return users
    .filter(
      (user) =>
        user.uid !== targetUid &&
        buildWithdrawalWalletKey(user.withdrawalNetwork, user.withdrawalAddress) === targetKey
    )
    .map(toSharedAccount)
    .sort((a, b) => a.createdAt - b.createdAt);
}

export async function findDuplicateWithdrawalWalletGroups(): Promise<
  DuplicateWithdrawalWalletGroup[]
> {
  const users = await loadUsersWithWithdrawalWallets();
  const groups = new Map<string, { network: string; address: string; accounts: SharedWithdrawalWalletAccount[] }>();

  for (const user of users) {
    const key = buildWithdrawalWalletKey(user.withdrawalNetwork, user.withdrawalAddress);
    if (!key) continue;

    const network = String(user.withdrawalNetwork);
    const address = String(user.withdrawalAddress).trim();
    const existing = groups.get(key);
    const account = toSharedAccount(user);
    if (existing) {
      existing.accounts.push(account);
    } else {
      groups.set(key, { network, address, accounts: [account] });
    }
  }

  return [...groups.entries()]
    .filter(([, group]) => group.accounts.length >= 2)
    .map(([walletKey, group]) => ({
      walletKey,
      network: group.network,
      address: group.address,
      accountCount: group.accounts.length,
      accounts: group.accounts.sort((a, b) => a.createdAt - b.createdAt),
    }))
    .sort((a, b) => b.accountCount - a.accountCount || a.address.localeCompare(b.address));
}
