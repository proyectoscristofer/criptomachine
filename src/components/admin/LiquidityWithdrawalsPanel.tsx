import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useAuth } from '../../context/AuthContext';
import { isClientAdminCandidate } from '../../config/admin';
import { USER_BLOCK_REASONS } from '../../config/userBlockReasons';
import type { AdminLiquidityWithdrawalRow } from '../../types/adminLiquidityWithdrawals';

function formatDate(ts: number | null): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

function formatMcm(n: number): string {
  return `${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MCM`;
}

function shortAddress(address: string | null): string {
  if (!address) return '—';
  if (address.length <= 16) return address;
  return `${address.slice(0, 8)}…${address.slice(-6)}`;
}

function AccessBadge({
  blocked,
  blockedReason,
  t,
}: {
  blocked: boolean;
  blockedReason: string | null;
  t: (key: string, options?: { defaultValue?: string }) => string;
}) {
  if (!blocked) return null;

  const label =
    blockedReason === USER_BLOCK_REASONS.MULTIACCOUNTS
      ? t('admin.access.blockedMultiaccounts')
      : t('admin.access.blocked');

  return (
    <span className="inline-block mt-1 rounded-md border border-rose-500/30 bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-300">
      {label}
    </span>
  );
}

function SystemPauseBadge({
  paused,
  t,
}: {
  paused: boolean;
  t: (key: string, options?: { defaultValue?: string }) => string;
}) {
  if (!paused) return null;

  return (
    <span className="inline-block mt-1 rounded-md border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
      {t('admin.liquidityWithdrawals.systemPausedBadge')}
    </span>
  );
}

function UserPauseBadge({
  paused,
  t,
}: {
  paused: boolean;
  t: (key: string, options?: { defaultValue?: string }) => string;
}) {
  if (!paused) return null;

  return (
    <span className="inline-block mt-1 rounded-md border border-orange-500/30 bg-orange-500/15 px-1.5 py-0.5 text-[10px] text-orange-300">
      {t('admin.liquidityWithdrawals.userPausedBadge')}
    </span>
  );
}

export function LiquidityWithdrawalsPanel({
  onOpenUser,
}: {
  onOpenUser?: (uid: string) => void;
}) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [withdrawals, setWithdrawals] = useState<AdminLiquidityWithdrawalRow[]>([]);
  const [totalNetMcm, setTotalNetMcm] = useState(0);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [pausingId, setPausingId] = useState<string | null>(null);
  const [userPayoutPolicyUid, setUserPayoutPolicyUid] = useState<string | null>(null);
  const [blockingUid, setBlockingUid] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadWithdrawals = useCallback(async () => {
    setLoading(true);
    const res = await cloudFunctionsService.getLiquidityDeferredWithdrawalsAdmin();
    setLoading(false);
    if (!res.success || !res.data) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.liquidityWithdrawals.errors.loadFailed'),
      });
      return;
    }
    setWithdrawals(res.data.withdrawals);
    setTotalNetMcm(res.data.totalNetMcm);
  }, [t]);

  useEffect(() => {
    void loadWithdrawals();
  }, [loadWithdrawals]);

  const summary = useMemo(
    () =>
      t('admin.liquidityWithdrawals.summary', {
        count: withdrawals.length,
        total: formatMcm(totalNetMcm),
      }),
    [t, withdrawals.length, totalNetMcm]
  );

  const patchUserBlocked = (uid: string, blocked: boolean, blockedReason: string | null = null) => {
    setWithdrawals((prev) =>
      prev.map((row) =>
        row.uid === uid ? { ...row, blocked, blockedReason: blocked ? blockedReason : null } : row
      )
    );
  };

  const toggleUserAccess = async (
    row: AdminLiquidityWithdrawalRow,
    blocked: boolean,
    reason?: string
  ) => {
    if (!row.uid) {
      setActionMessage({ type: 'error', text: t('admin.detail.invalidUid') });
      return;
    }
    if (row.uid === currentUser?.uid) {
      setActionMessage({ type: 'error', text: t('admin.block.cannotBlockSelf') });
      return;
    }
    if (blocked && isClientAdminCandidate(row.uid, row.email)) {
      setActionMessage({ type: 'error', text: t('admin.block.cannotBlockAdmin') });
      return;
    }

    const isMultiaccounts = reason === USER_BLOCK_REASONS.MULTIACCOUNTS;
    const confirmKey = blocked
      ? isMultiaccounts
        ? 'admin.block.confirmBlockMultiaccounts'
        : 'admin.block.confirmBlock'
      : 'admin.block.confirmUnblock';
    if (!window.confirm(t(confirmKey, { email: row.email }))) return;

    setBlockingUid(row.uid);
    setActionMessage(null);
    const res = await cloudFunctionsService.setUserAccessBlocked(row.uid, blocked, reason);
    setBlockingUid(null);

    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.block.failed'),
      });
      return;
    }

    patchUserBlocked(row.uid, blocked, blocked && reason ? reason : null);
    const successKey = blocked
      ? isMultiaccounts
        ? 'admin.block.successBlockMultiaccounts'
        : 'admin.block.successBlock'
      : 'admin.block.successUnblock';
    setActionMessage({ type: 'success', text: t(successKey) });
  };

  const patchUserPayoutPaused = (uid: string, userPaused: boolean) => {
    setWithdrawals((prev) =>
      prev.map((row) => (row.uid === uid ? { ...row, userPaused } : row))
    );
  };

  const toggleUserPayoutPause = async (row: AdminLiquidityWithdrawalRow, paused: boolean) => {
    const label = row.nickname ?? row.email;
    const confirmKey = paused
      ? 'admin.liquidityWithdrawals.confirmPauseUser'
      : 'admin.liquidityWithdrawals.confirmResumeUser';
    if (!window.confirm(t(confirmKey, { user: label }))) return;

    setUserPayoutPolicyUid(row.uid);
    setActionMessage(null);
    const res = await cloudFunctionsService.setUserWithdrawalAccess(row.uid, {
      withdrawalsPayoutPaused: paused,
    });
    setUserPayoutPolicyUid(null);

    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.errors.withdrawAccessFailed'),
      });
      return;
    }

    patchUserPayoutPaused(row.uid, paused);
    setActionMessage({
      type: 'success',
      text: t(
        paused
          ? 'admin.liquidityWithdrawals.pauseUserSuccess'
          : 'admin.liquidityWithdrawals.resumeUserSuccess',
        { user: label }
      ),
    });
  };

  const handleCancel = async (row: AdminLiquidityWithdrawalRow) => {
    const label = row.nickname ?? row.email;
    if (
      !window.confirm(
        t('admin.liquidityWithdrawals.confirmCancel', {
          amount: formatMcm(row.amountMcm),
          user: label,
        })
      )
    ) {
      return;
    }

    setCancellingId(row.id);
    setActionMessage(null);
    const res = await cloudFunctionsService.cancelLiquidityDeferredWithdrawalAdmin(row.id);
    setCancellingId(null);

    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.liquidityWithdrawals.errors.cancelFailed'),
      });
      return;
    }

    setWithdrawals((prev) => prev.filter((item) => item.id !== row.id));
    setTotalNetMcm((prev) => Math.max(0, Math.round((prev - row.netMcm) * 100) / 100));
    setActionMessage({
      type: 'success',
      text: t('admin.liquidityWithdrawals.cancelSuccess', {
        amount: formatMcm(row.amountMcm),
        user: label,
      }),
    });
  };

  const handleSystemPause = async (row: AdminLiquidityWithdrawalRow, paused: boolean) => {
    const label = row.nickname ?? row.email;
    const confirmKey = paused
      ? 'admin.liquidityWithdrawals.confirmPause'
      : 'admin.liquidityWithdrawals.confirmResume';
    if (
      !window.confirm(
        t(confirmKey, {
          amount: formatMcm(row.amountMcm),
          user: label,
        })
      )
    ) {
      return;
    }

    setPausingId(row.id);
    setActionMessage(null);
    const res = await cloudFunctionsService.setLiquidityWithdrawalSystemPauseAdmin(row.id, paused);
    setPausingId(null);

    if (!res.success) {
      setActionMessage({
        type: 'error',
        text:
          res.error ??
          res.message ??
          t(
            paused
              ? 'admin.liquidityWithdrawals.errors.pauseFailed'
              : 'admin.liquidityWithdrawals.errors.resumeFailed'
          ),
      });
      return;
    }

    setWithdrawals((prev) =>
      prev.map((item) =>
        item.id === row.id
          ? {
              ...item,
              systemPaused: paused,
              payoutRetryAt: paused ? null : Date.now(),
            }
          : item
      )
    );
    setActionMessage({
      type: 'success',
      text: t(
        paused
          ? 'admin.liquidityWithdrawals.pauseSuccess'
          : 'admin.liquidityWithdrawals.resumeSuccess'
      ),
    });
  };

  return (
    <section className="shrink-0 flex flex-col gap-4 rounded-2xl border border-violet-500/25 bg-mcm-surface/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-violet-300">
            {t('admin.liquidityWithdrawals.title')}
          </h2>
          <p className="text-xs text-slate-500 mt-1">{t('admin.liquidityWithdrawals.subtitle')}</p>
          {!loading && <p className="text-[11px] text-slate-400 mt-2">{summary}</p>}
        </div>
        <Button variant="ghost" size="sm" loading={loading} onClick={() => void loadWithdrawals()}>
          {t('admin.liquidityWithdrawals.refresh')}
        </Button>
      </div>

      {actionMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            actionMessage.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300'
              : 'border-red-500/30 bg-red-950/30 text-red-300'
          }`}
        >
          {actionMessage.text}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full min-w-[1040px] text-sm border-separate border-spacing-0">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-3 py-2 font-semibold">{t('admin.liquidityWithdrawals.table.date')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.liquidityWithdrawals.table.user')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.liquidityWithdrawals.table.amount')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.liquidityWithdrawals.table.net')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.liquidityWithdrawals.table.network')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.liquidityWithdrawals.table.retry')}</th>
              <th className="px-3 py-2 font-semibold text-right">
                {t('admin.liquidityWithdrawals.table.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                  {t('admin.liquidityWithdrawals.loading')}
                </td>
              </tr>
            )}
            {!loading &&
              withdrawals.map((row) => (
                <tr key={row.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                  <td className="px-3 py-2 whitespace-nowrap text-slate-300">
                    {formatDate(row.requestedAt)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-200">{row.nickname ?? '—'}</div>
                    <div className="text-[11px] text-slate-500">{row.email}</div>
                    <AccessBadge blocked={row.blocked} blockedReason={row.blockedReason} t={t} />
                    <SystemPauseBadge paused={row.systemPaused} t={t} />
                    <UserPauseBadge paused={row.userPaused} t={t} />
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">{formatMcm(row.amountMcm)}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-violet-200">
                    {formatMcm(row.netMcm)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="text-xs uppercase text-slate-400">{row.payoutNetwork ?? '—'}</div>
                    <div className="font-mono text-[10px] text-slate-500">
                      {shortAddress(row.payoutAddress)}
                    </div>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-slate-400 text-xs">
                    {row.userPaused ? (
                      <span className="text-orange-300">
                        {t('admin.liquidityWithdrawals.retryUserPaused')}
                      </span>
                    ) : row.systemPaused ? (
                      <span className="text-amber-300">{t('admin.liquidityWithdrawals.retryPaused')}</span>
                    ) : row.payoutRetryAt ? (
                      formatDate(row.payoutRetryAt)
                    ) : (
                      '—'
                    )}
                    {!row.systemPaused && !row.userPaused && row.payoutRetryCount > 0 && (
                      <span className="block text-[10px] text-slate-500">
                        {t('admin.liquidityWithdrawals.retryCount', {
                          count: row.payoutRetryCount,
                        })}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {onOpenUser && row.uid && (
                        <Button variant="ghost" size="sm" onClick={() => onOpenUser(row.uid)}>
                          {t('admin.liquidityWithdrawals.openUser')}
                        </Button>
                      )}
                      {row.blocked ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={blockingUid === row.uid}
                          disabled={blockingUid === row.uid || row.uid === currentUser?.uid}
                          onClick={() => void toggleUserAccess(row, false)}
                        >
                          {t('admin.block.unblock')}
                        </Button>
                      ) : (
                        <>
                          <Button
                            variant="danger"
                            size="sm"
                            loading={blockingUid === row.uid}
                            disabled={blockingUid === row.uid || row.uid === currentUser?.uid}
                            onClick={() =>
                              void toggleUserAccess(row, true, USER_BLOCK_REASONS.MULTIACCOUNTS)
                            }
                          >
                            {t('admin.block.blockMultiaccounts')}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={blockingUid === row.uid}
                            disabled={blockingUid === row.uid || row.uid === currentUser?.uid}
                            onClick={() => void toggleUserAccess(row, true)}
                          >
                            {t('admin.block.block')}
                          </Button>
                        </>
                      )}
                      {row.userPaused ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={userPayoutPolicyUid === row.uid}
                          disabled={
                            userPayoutPolicyUid === row.uid ||
                            pausingId === row.id ||
                            cancellingId === row.id
                          }
                          onClick={() => void toggleUserPayoutPause(row, false)}
                        >
                          {t('admin.liquidityWithdrawals.resumeUser')}
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={userPayoutPolicyUid === row.uid}
                          disabled={
                            userPayoutPolicyUid === row.uid ||
                            pausingId === row.id ||
                            cancellingId === row.id
                          }
                          onClick={() => void toggleUserPayoutPause(row, true)}
                        >
                          {t('admin.liquidityWithdrawals.pauseUser')}
                        </Button>
                      )}
                      {row.systemPaused ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={pausingId === row.id}
                          disabled={pausingId === row.id || cancellingId === row.id}
                          onClick={() => void handleSystemPause(row, false)}
                        >
                          {t('admin.liquidityWithdrawals.resume')}
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={pausingId === row.id}
                          disabled={pausingId === row.id || cancellingId === row.id}
                          onClick={() => void handleSystemPause(row, true)}
                        >
                          {t('admin.liquidityWithdrawals.pause')}
                        </Button>
                      )}
                      <Button
                        variant="danger"
                        size="sm"
                        loading={cancellingId === row.id}
                        disabled={cancellingId === row.id || pausingId === row.id}
                        onClick={() => void handleCancel(row)}
                      >
                        {t('admin.liquidityWithdrawals.cancel')}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            {!loading && withdrawals.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                  {t('admin.liquidityWithdrawals.empty')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
