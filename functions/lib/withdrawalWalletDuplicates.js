"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeWithdrawalAddressForCompare = normalizeWithdrawalAddressForCompare;
exports.buildWithdrawalWalletKey = buildWithdrawalWalletKey;
exports.findSharedWithdrawalWalletAccounts = findSharedWithdrawalWalletAccounts;
exports.findDuplicateWithdrawalWalletGroups = findDuplicateWithdrawalWalletGroups;
const firebaseAdmin_1 = require("./firebaseAdmin");
const withdrawalPayout_1 = require("./config/withdrawalPayout");
function normalizeWithdrawalAddressForCompare(network, address) {
    const trimmed = address.trim();
    return network === 'BEP20' ? trimmed.toLowerCase() : trimmed;
}
function buildWithdrawalWalletKey(network, address) {
    const net = String(network ?? '').trim();
    const addr = String(address ?? '').trim();
    if (!net || !addr)
        return null;
    if (!(0, withdrawalPayout_1.isWithdrawalNetworkId)(net))
        return null;
    if (!(0, withdrawalPayout_1.validateWithdrawalAddress)(net, addr))
        return null;
    return `${net}:${normalizeWithdrawalAddressForCompare(net, addr)}`;
}
function toSharedAccount(user) {
    return {
        uid: user.uid,
        email: user.email,
        nickname: user.nickname ?? null,
        blocked: user.blocked === true,
        blockedReason: user.blockedReason ?? null,
        createdAt: user.createdAt,
    };
}
async function loadUsersWithWithdrawalWallets() {
    const snap = await firebaseAdmin_1.db
        .collection('users')
        .select('email', 'nickname', 'blocked', 'blockedReason', 'createdAt', 'withdrawalNetwork', 'withdrawalAddress')
        .get();
    const rows = [];
    snap.forEach((doc) => {
        const data = doc.data();
        if (!buildWithdrawalWalletKey(data.withdrawalNetwork, data.withdrawalAddress))
            return;
        rows.push({ uid: doc.id, ...data });
    });
    return rows;
}
async function findSharedWithdrawalWalletAccounts(targetUid, network, address) {
    const targetKey = buildWithdrawalWalletKey(network, address);
    if (!targetKey)
        return [];
    const users = await loadUsersWithWithdrawalWallets();
    return users
        .filter((user) => user.uid !== targetUid &&
        buildWithdrawalWalletKey(user.withdrawalNetwork, user.withdrawalAddress) === targetKey)
        .map(toSharedAccount)
        .sort((a, b) => a.createdAt - b.createdAt);
}
async function findDuplicateWithdrawalWalletGroups() {
    const users = await loadUsersWithWithdrawalWallets();
    const groups = new Map();
    for (const user of users) {
        const key = buildWithdrawalWalletKey(user.withdrawalNetwork, user.withdrawalAddress);
        if (!key)
            continue;
        const network = String(user.withdrawalNetwork);
        const address = String(user.withdrawalAddress).trim();
        const existing = groups.get(key);
        const account = toSharedAccount(user);
        if (existing) {
            existing.accounts.push(account);
        }
        else {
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
//# sourceMappingURL=withdrawalWalletDuplicates.js.map