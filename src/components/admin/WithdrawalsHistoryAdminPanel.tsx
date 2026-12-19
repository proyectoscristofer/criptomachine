import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import type { AdminWithdrawalHistoryRow } from '../../types/adminWithdrawalsHistory';
import type { WithdrawalStatus } from '../../types';

function formatMcm(n: number): string {
  return `${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MCM`;
}

function toDatetimeLocalValue(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function parseDatetimeLocalValue(value: string): number | null {
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function statusClass(status: WithdrawalStatus): string {
  switch (status) {
    case 'completed':
      return 'text-emerald-400';
    case 'failed':
      return 'text-rose-400';
    case 'processing':
      return 'text-amber-300';
    default:
      return 'text-slate-400';
  }
}

interface EditDraft {
  amountMcm: string;
  requestedAt: string;
}

interface WithdrawalsHistoryAdminPanelProps {
  onOpenUser?: (uid: string) => void;
}

export function WithdrawalsHistoryAdminPanel({ onOpenUser }: WithdrawalsHistoryAdminPanelProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawalHistoryRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, EditDraft>>({});
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const loadWithdrawals = useCallback(async () => {
    setLoading(true);
    setActionMessage(null);
    const res = await cloudFunctionsService.getWithdrawalsHistoryAdmin();
    setLoading(false);
    if (!res.success || !res.data) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.withdrawalsHistory.errors.loadFailed'),
      });
      return;
    }
    const rows = (res.data as { withdrawals?: AdminWithdrawalHistoryRow[] }).withdrawals ?? [];
    setWithdrawals(rows);
    const nextDrafts: Record<string, EditDraft> = {};
    for (const row of rows) {
      nextDrafts[row.id] = {
        amountMcm: row.amountMcm.toFixed(2),
        requestedAt: toDatetimeLocalValue(row.requestedAt),
      };
    }
    setDrafts(nextDrafts);
  }, [t]);

  useEffect(() => {
    void loadWithdrawals();
  }, [loadWithdrawals]);

  const summary = useMemo(() => {
    if (withdrawals.length === 0) return t('admin.withdrawalsHistory.empty');
    return t('admin.withdrawalsHistory.summary', { count: withdrawals.length });
  }, [withdrawals.length, t]);

  const statusLabel = (status: WithdrawalStatus, refundedAt: number | null): string => {
    if (status === 'failed' && refundedAt) return t('admin.withdrawalsHistory.statusFailedRefunded');
    if (status === 'completed') return t('admin.withdrawalsHistory.statusCompleted');
    if (status === 'failed') return t('admin.withdrawalsHistory.statusFailed');
    if (status === 'processing') return t('admin.withdrawalsHistory.statusProcessing');
    return t('admin.withdrawalsHistory.statusPending');
  };

  const saveRow = async (row: AdminWithdrawalHistoryRow) => {
    const draft = drafts[row.id];
    if (!draft) return;

    const amountMcm = Number.parseFloat(draft.amountMcm.replace(',', '.'));
    const requestedAt = parseDatetimeLocalValue(draft.requestedAt);
    if (!Number.isFinite(amountMcm) || amountMcm <= 0) {
      setActionMessage({ type: 'error', text: t('admin.withdrawalsHistory.errors.invalidAmount') });
      return;
    }
    if (requestedAt == null) {
      setActionMessage({ type: 'error', text: t('admin.withdrawalsHistory.errors.invalidDate') });
      return;
    }

    setSavingId(row.id);
    setActionMessage(null);
    const res = await cloudFunctionsService.updateWithdrawalAdmin(row.id, amountMcm, requestedAt);
    setSavingId(null);

    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.withdrawalsHistory.errors.saveFailed'),
      });
      return;
    }

    setActionMessage({
      type: 'success',
      text: t('admin.withdrawalsHistory.saveSuccess', {
        user: row.nickname ?? row.email,
      }),
    });
    await loadWithdrawals();
  };

  const inputClass =
    'w-full rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1.5 text-xs text-white focus:outline-none focus:border-rose-500/40';

  return (
    <section className="shrink-0 flex flex-col gap-4 rounded-2xl border border-rose-500/25 bg-mcm-surface/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-rose-300">{t('admin.withdrawalsHistory.title')}</h2>
          <p className="text-xs text-slate-500 mt-1">{t('admin.withdrawalsHistory.subtitle')}</p>
          {!loading && <p className="text-[11px] text-slate-400 mt-2">{summary}</p>}
        </div>
        <Button variant="ghost" size="sm" loading={loading} onClick={() => void loadWithdrawals()}>
          {t('admin.withdrawalsHistory.refresh')}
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

      <div className="overflow-x-auto rounded-xl border border-white/10 max-h-[520px] overflow-y-auto">
        <table className="w-full min-w-[980px] text-sm border-separate border-spacing-0">
          <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm">
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-3 py-2 font-semibold">{t('admin.withdrawalsHistory.table.user')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.withdrawalsHistory.table.amount')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.withdrawalsHistory.table.net')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.withdrawalsHistory.table.date')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.withdrawalsHistory.table.status')}</th>
              <th className="px-3 py-2 font-semibold text-right">
                {t('admin.withdrawalsHistory.table.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                  {t('admin.withdrawalsHistory.loading')}
                </td>
              </tr>
            )}
            {!loading && withdrawals.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                  {t('admin.withdrawalsHistory.empty')}
                </td>
              </tr>
            )}
            {!loading &&
              withdrawals.map((row) => {
                const draft = drafts[row.id];
                const dirty =
                  draft &&
                  (draft.amountMcm !== row.amountMcm.toFixed(2) ||
                    draft.requestedAt !== toDatetimeLocalValue(row.requestedAt));
                return (
                  <tr key={row.id} className="border-t border-white/5 hover:bg-white/[0.02] align-top">
                    <td className="px-3 py-2">
                      <div className="font-medium text-slate-200">{row.nickname ?? '—'}</div>
                      <div className="text-[11px] text-slate-500">{row.email}</div>
                      {onOpenUser && (
                        <button
                          type="button"
                          className="mt-1 text-[10px] text-rose-300/90 hover:text-rose-200"
                          onClick={() => onOpenUser(row.uid)}
                        >
                          {t('admin.withdrawalsHistory.openUser')}
                        </button>
                      )}
                    </td>
                    <td className="px-3 py-2 min-w-[120px]">
                      <input
                        type="text"
                        inputMode="decimal"
                        className={inputClass}
                        value={draft?.amountMcm ?? row.amountMcm.toFixed(2)}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [row.id]: {
                              amountMcm: e.target.value,
                              requestedAt:
                                prev[row.id]?.requestedAt ?? toDatetimeLocalValue(row.requestedAt),
                            },
                          }))
                        }
                      />
                      <p className="text-[10px] text-slate-500 mt-1">
                        {t('admin.withdrawalsHistory.feeBalance', {
                          fee: row.feeMcm.toFixed(2),
                          balance: row.balanceAfter.toFixed(2),
                        })}
                      </p>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-emerald-300/90">
                      {formatMcm(row.netMcm)}
                    </td>
                    <td className="px-3 py-2 min-w-[190px]">
                      <input
                        type="datetime-local"
                        className={inputClass}
                        value={draft?.requestedAt ?? toDatetimeLocalValue(row.requestedAt)}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [row.id]: {
                              amountMcm: prev[row.id]?.amountMcm ?? row.amountMcm.toFixed(2),
                              requestedAt: e.target.value,
                            },
                          }))
                        }
                      />
                    </td>
                    <td className="px-3 py-2">
                      <span className={`text-[10px] uppercase tracking-wide ${statusClass(row.status)}`}>
                        {statusLabel(row.status, row.refundedAt)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={savingId === row.id}
                        disabled={!dirty || savingId != null}
                        onClick={() => void saveRow(row)}
                      >
                        {t('admin.withdrawalsHistory.save')}
                      </Button>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
