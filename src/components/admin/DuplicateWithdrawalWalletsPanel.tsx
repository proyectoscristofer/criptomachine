import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import type {
  AdminDuplicateWithdrawalWalletGroup,
  AdminSharedWithdrawalWalletAccount,
} from '../../types/adminWithdrawalDuplicates';

function formatDate(ts: number): string {
  return new Date(ts).toLocaleString();
}

function shortAddress(address: string): string {
  if (address.length <= 20) return address;
  return `${address.slice(0, 10)}…${address.slice(-8)}`;
}

interface DuplicateWithdrawalWalletsPanelProps {
  onOpenUser?: (uid: string) => void;
}

export function DuplicateWithdrawalWalletsPanel({ onOpenUser }: DuplicateWithdrawalWalletsPanelProps) {
  const { t } = useTranslation();
  const [groups, setGroups] = useState<AdminDuplicateWithdrawalWalletGroup[]>([]);
  const [duplicateAccountCount, setDuplicateAccountCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const loadGroups = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    const res = await cloudFunctionsService.getDuplicateWithdrawalWalletsAdmin();
    setLoading(false);
    if (!res.success || !res.data) {
      setMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.withdrawDuplicates.errors.loadFailed'),
      });
      return;
    }
    setGroups(res.data.groups);
    setDuplicateAccountCount(res.data.duplicateAccountCount);
  }, [t]);

  useEffect(() => {
    void loadGroups();
  }, [loadGroups]);

  const summary = useMemo(() => {
    if (!groups.length) return t('admin.withdrawDuplicates.empty');
    return t('admin.withdrawDuplicates.summary', {
      groups: groups.length,
      accounts: duplicateAccountCount,
    });
  }, [groups.length, duplicateAccountCount, t]);

  return (
    <section className="shrink-0 flex flex-col gap-4 rounded-2xl border border-rose-500/25 bg-mcm-surface/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-rose-300">{t('admin.withdrawDuplicates.title')}</h2>
          <p className="text-xs text-slate-500 mt-1">{t('admin.withdrawDuplicates.subtitle')}</p>
          {!loading && <p className="text-[11px] text-rose-200/90 mt-2">{summary}</p>}
        </div>
        <Button variant="ghost" size="sm" loading={loading} onClick={() => void loadGroups()}>
          {t('admin.withdrawDuplicates.refresh')}
        </Button>
      </div>

      {message && (
        <div className="rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-sm text-red-300">
          {message.text}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">{t('admin.withdrawDuplicates.loading')}</p>
      ) : groups.length === 0 ? (
        <p className="text-sm text-slate-500">{t('admin.withdrawDuplicates.noneFound')}</p>
      ) : (
        <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
          {groups.map((group) => (
            <div
              key={group.walletKey}
              className="rounded-xl border border-rose-500/20 bg-black/25 p-3 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-mono text-slate-300 break-all">
                  <span className="text-rose-300">{group.network}</span>
                  <span className="text-slate-500"> · </span>
                  {shortAddress(group.address)}
                </div>
                <span className="text-[11px] rounded-full border border-rose-500/30 px-2 py-0.5 text-rose-200">
                  {t('admin.withdrawDuplicates.accountCount', { count: group.accountCount })}
                </span>
              </div>
              <div className="space-y-1">
                {group.accounts.map((account) => (
                  <AccountRow key={account.uid} account={account} onOpenUser={onOpenUser} t={t} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function AccountRow({
  account,
  onOpenUser,
  t,
}: {
  account: AdminSharedWithdrawalWalletAccount;
  onOpenUser?: (uid: string) => void;
  t: (key: string, options?: Record<string, unknown>) => string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900/50 px-2 py-1.5 text-[11px]">
      <div className="min-w-0">
        <div className="text-slate-200 truncate">{account.email}</div>
        <div className="text-slate-500 truncate">
          {account.nickname ?? account.uid}
          {account.blocked ? ` · ${t('admin.withdrawDuplicates.blocked')}` : ''}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-slate-500">{formatDate(account.createdAt)}</span>
        {onOpenUser && (
          <Button variant="ghost" size="sm" onClick={() => onOpenUser(account.uid)}>
            {t('admin.withdrawDuplicates.openUser')}
          </Button>
        )}
      </div>
    </div>
  );
}
