import type { AdminUserSortDirection, AdminUserSortKey, AdminUserSummary } from '../types/admin';

export function sortAdminUsers(
  list: AdminUserSummary[],
  key: AdminUserSortKey,
  direction: AdminUserSortDirection
): AdminUserSummary[] {
  const factor = direction === 'desc' ? -1 : 1;
  return [...list].sort((a, b) => {
    let cmp = 0;
    switch (key) {
      case 'email':
        cmp = (a.email ?? '').localeCompare(b.email ?? '', undefined, { sensitivity: 'base' });
        break;
      case 'balance':
        cmp = a.balance - b.balance;
        break;
      case 'totalDepositedMcm':
        cmp = a.totalDepositedMcm - b.totalDepositedMcm;
        break;
      case 'dailyProduction':
        cmp = a.dailyProduction - b.dailyProduction;
        break;
      case 'netDailyProduction':
        cmp = a.netDailyProduction - b.netDailyProduction;
        break;
      case 'machineCount':
        cmp = a.machineCount - b.machineCount;
        break;
      case 'referralCount':
        cmp = (a.referralCount ?? 0) - (b.referralCount ?? 0);
        break;
      case 'referralProductionMcm':
        cmp = (a.referralProductionMcm ?? 0) - (b.referralProductionMcm ?? 0);
        break;
    }
    if (cmp === 0) cmp = a.uid.localeCompare(b.uid);
    return cmp * factor;
  });
}
