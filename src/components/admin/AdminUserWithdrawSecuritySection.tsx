import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { WITHDRAWAL_NETWORKS, validateWithdrawalAddress } from '../../config/withdrawalPayout';
import type { WithdrawalNetworkId } from '../../config/withdrawalPayout';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import type { AdminUserDetailData } from '../../types/admin';
import type { AdminSharedWithdrawalWalletAccount } from '../../types/adminWithdrawalDuplicates';

function formatDate(ts: number | null | undefined): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

type AdminUserDetailUser = AdminUserDetailData['user'];

interface AdminUserWithdrawSecuritySectionProps {
  user: AdminUserDetailUser;
  recentWithdrawals: AdminUserDetailData['recentWithdrawals'];
  sharedAccounts: AdminSharedWithdrawalWalletAccount[];
  onUserUpdated: (patch: Partial<AdminUserDetailUser>) => void;
  onOpenUser?: (uid: string) => void;
}

export function AdminUserWithdrawSecuritySection({
  user,
  recentWithdrawals,
  sharedAccounts,
  onUserUpdated,
  onOpenUser,
}: AdminUserWithdrawSecuritySectionProps) {
  const { t } = useTranslation();
  const [network, setNetwork] = useState<WithdrawalNetworkId>(
    (user.withdrawalNetwork as WithdrawalNetworkId) ?? 'BEP20'
  );
  const [address, setAddress] = useState(user.withdrawalAddress ?? '');
  const [newPin, setNewPin] = useState('');
  const [acting, setActing] = useState<'wallet' | 'pin' | 'reset' | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setNetwork((user.withdrawalNetwork as WithdrawalNetworkId) ?? 'BEP20');
    setAddress(user.withdrawalAddress ?? '');
    setNewPin('');
    setMessage(null);
  }, [user.uid, user.withdrawalNetwork, user.withdrawalAddress, user.hasWithdrawPin]);

  const saveWallet = async () => {
    const trimmed = address.trim();
    if (!validateWithdrawalAddress(network, trimmed)) {
      setMessage({ type: 'error', text: t('admin.withdrawSecurity.errors.invalidWallet') });
      return;
    }
    if (!window.confirm(t('admin.withdrawSecurity.confirmWallet', { email: user.email }))) return;

    setActing('wallet');
    setMessage(null);
    const res = await cloudFunctionsService.adminSetUserWithdrawalPayout(user.uid, network, trimmed);
    setActing(null);
    if (!res.success) {
      setMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.withdrawSecurity.errors.setWalletFailed'),
      });
      return;
    }
    onUserUpdated({ withdrawalNetwork: network, withdrawalAddress: trimmed });
    setMessage({ type: 'success', text: t('admin.withdrawSecurity.walletSaved') });
  };

  const savePin = async () => {
    if (!/^\d{6}$/.test(newPin)) {
      setMessage({ type: 'error', text: t('admin.withdrawSecurity.errors.invalidPin') });
      return;
    }
    if (!window.confirm(t('admin.withdrawSecurity.confirmPin', { email: user.email }))) return;

    setActing('pin');
    setMessage(null);
    const res = await cloudFunctionsService.adminSetUserWithdrawPin(user.uid, newPin);
    setActing(null);
    if (!res.success) {
      setMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.withdrawSecurity.errors.setPinFailed'),
      });
      return;
    }
    const setAt = res.data?.withdrawPinSetAt ?? Date.now();
    onUserUpdated({ hasWithdrawPin: true, withdrawPinSetAt: setAt });
    setNewPin('');
    setMessage({ type: 'success', text: t('admin.withdrawSecurity.pinSaved') });
  };

  const resetPin = async () => {
    if (!window.confirm(t('admin.withdrawSecurity.confirmResetPin', { email: user.email }))) return;

    setActing('reset');
    setMessage(null);
    const res = await cloudFunctionsService.adminResetUserWithdrawPin(user.uid);
    setActing(null);
    if (!res.success) {
      setMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.withdrawSecurity.errors.resetPinFailed'),
      });
      return;
    }
    onUserUpdated({ hasWithdrawPin: false, withdrawPinSetAt: null });
    setMessage({ type: 'success', text: t('admin.withdrawSecurity.pinReset') });
  };

  return (
    <section className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-4 space-y-4">
      <div>
        <h3 className="font-display text-sm text-emerald-300">{t('admin.withdrawSecurity.title')}</h3>
        <p className="text-xs text-slate-500 leading-relaxed mt-1">
          {t('admin.withdrawSecurity.subtitle')}
        </p>
      </div>

      <div className="grid gap-2 text-sm">
        <DetailRow
          label={t('admin.withdrawSecurity.registeredNetwork')}
          value={user.withdrawalNetwork ?? t('admin.withdrawSecurity.notConfigured')}
        />
        <DetailRow
          label={t('admin.withdrawSecurity.registeredAddress')}
          value={user.withdrawalAddress ?? t('admin.withdrawSecurity.notConfigured')}
          mono={Boolean(user.withdrawalAddress)}
        />
        <DetailRow
          label={t('admin.withdrawSecurity.pinStatus')}
          value={
            user.hasWithdrawPin
              ? t('admin.withdrawSecurity.pinConfigured', {
                  date: formatDate(user.withdrawPinSetAt),
                })
              : t('admin.withdrawSecurity.pinNotConfigured')
          }
        />
      </div>

      <p className="text-[11px] text-amber-200/80">{t('admin.withdrawSecurity.pinHashedNotice')}</p>

      {sharedAccounts.length > 0 && (
        <div className="rounded-lg border border-rose-500/35 bg-rose-950/30 px-3 py-3 space-y-2">
          <p className="text-xs font-medium text-rose-200">
            {t('admin.withdrawSecurity.sharedWalletTitle', { count: sharedAccounts.length + 1 })}
          </p>
          <p className="text-[11px] text-rose-100/80">{t('admin.withdrawSecurity.sharedWalletHint')}</p>
          <div className="space-y-1">
            {sharedAccounts.map((account) => (
              <div
                key={account.uid}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-black/30 px-2 py-1.5 text-[11px]"
              >
                <div className="min-w-0">
                  <div className="text-slate-200 truncate">{account.email}</div>
                  <div className="text-slate-500 truncate">
                    {account.nickname ?? account.uid}
                    {account.blocked ? ` · ${t('admin.withdrawDuplicates.blocked')}` : ''}
                  </div>
                </div>
                {onOpenUser && (
                  <Button variant="ghost" size="sm" onClick={() => onOpenUser(account.uid)}>
                    {t('admin.withdrawDuplicates.openUser')}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {message && (
        <div
          className={`rounded-lg border px-3 py-2 text-xs ${
            message.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-950/40 text-emerald-300'
              : 'border-red-500/30 bg-red-950/40 text-red-300'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="space-y-2 rounded-lg border border-white/10 bg-black/20 p-3">
        <p className="text-xs font-medium text-slate-300">{t('admin.withdrawSecurity.editWallet')}</p>
        <div className="flex flex-wrap gap-2">
          <select
            value={network}
            onChange={(e) => setNetwork(e.target.value as WithdrawalNetworkId)}
            className="rounded-lg bg-slate-900 border border-white/10 px-3 py-2 text-sm text-slate-200"
          >
            {WITHDRAWAL_NETWORKS.map((n) => (
              <option key={n.id} value={n.id}>
                {t(n.labelKey)}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t('bank.withdrawalAddressPlaceholder')}
            className="flex-1 min-w-[200px] rounded-lg bg-slate-900 border border-white/10 px-3 py-2 text-sm text-slate-200 font-mono"
          />
        </div>
        <Button variant="secondary" size="sm" loading={acting === 'wallet'} onClick={() => void saveWallet()}>
          {t('admin.withdrawSecurity.saveWallet')}
        </Button>
      </div>

      <div className="space-y-2 rounded-lg border border-white/10 bg-black/20 p-3">
        <p className="text-xs font-medium text-slate-300">{t('admin.withdrawSecurity.editPin')}</p>
        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={newPin}
          onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder={t('admin.withdrawSecurity.newPinPlaceholder')}
          className="w-full max-w-[12rem] rounded-lg bg-slate-900 border border-white/10 px-3 py-2 text-sm text-slate-200 font-mono tracking-widest"
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" loading={acting === 'pin'} onClick={() => void savePin()}>
            {t('admin.withdrawSecurity.savePin')}
          </Button>
          {user.hasWithdrawPin && (
            <Button variant="danger" size="sm" loading={acting === 'reset'} onClick={() => void resetPin()}>
              {t('admin.withdrawSecurity.resetPin')}
            </Button>
          )}
        </div>
      </div>

      {recentWithdrawals.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-400">{t('admin.withdrawSecurity.recentPayouts')}</p>
          <div className="rounded-lg border border-white/5 overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="text-slate-500 border-b border-white/5">
                  <th className="text-left p-2">{t('admin.liquidityWithdrawals.table.date')}</th>
                  <th className="text-left p-2">{t('admin.liquidityWithdrawals.table.net')}</th>
                  <th className="text-left p-2">{t('admin.liquidityWithdrawals.table.network')}</th>
                </tr>
              </thead>
              <tbody>
                {recentWithdrawals.slice(0, 5).map((w) => (
                  <tr key={w.id} className="border-b border-white/5 text-slate-300">
                    <td className="p-2 whitespace-nowrap">{formatDate(w.requestedAt)}</td>
                    <td className="p-2">{w.netMcm.toFixed(2)} MCM</td>
                    <td className="p-2 font-mono text-[10px] break-all">
                      {w.payoutNetwork ?? '—'}
                      {w.payoutAddress ? ` · ${w.payoutAddress}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

function DetailRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
      <span className="text-slate-500">{label}</span>
      <span className={`text-slate-200 break-all ${mono ? 'font-mono text-xs' : ''}`}>{value}</span>
    </div>
  );
}
