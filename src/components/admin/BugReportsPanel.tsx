import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import type { BugReportRecord, BugReportStatus } from '../../types/bugReports';

function formatDate(ts: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

const STATUS_KEYS: BugReportStatus[] = ['pending', 'reviewed', 'resolved', 'dismissed'];

function statusClass(status: BugReportStatus): string {
  switch (status) {
    case 'pending':
      return 'border-amber-500/35 bg-amber-500/10 text-amber-200';
    case 'reviewed':
      return 'border-cyan-500/35 bg-cyan-500/10 text-cyan-200';
    case 'resolved':
      return 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200';
    case 'dismissed':
      return 'border-slate-500/35 bg-slate-500/10 text-slate-300';
    default:
      return 'border-white/15 bg-white/5 text-slate-300';
  }
}

export function BugReportsPanel() {
  const { t } = useTranslation();
  const [reports, setReports] = useState<BugReportRecord[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    const res = await cloudFunctionsService.getBugReportsAdmin();
    setLoading(false);
    if (!res.success || !res.data) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.bugs.errors.loadFailed'),
      });
      return;
    }
    setReports(res.data.reports);
    setPendingCount(res.data.pendingCount);
  }, [t]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleStatusChange = async (reportId: string, status: BugReportStatus) => {
    setUpdatingId(reportId);
    setActionMessage(null);
    const res = await cloudFunctionsService.updateBugReportStatus(reportId, status);
    setUpdatingId(null);
    if (!res.success || !res.data) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.bugs.errors.updateFailed'),
      });
      return;
    }
    setReports((prev) => prev.map((item) => (item.id === reportId ? res.data! : item)));
    setPendingCount((prev) => {
      const current = reports.find((item) => item.id === reportId);
      let next = prev;
      if (current?.status === 'pending' && status !== 'pending') next -= 1;
      if (current?.status !== 'pending' && status === 'pending') next += 1;
      return Math.max(0, next);
    });
    setActionMessage({
      type: 'success',
      text: t('admin.bugs.statusUpdated'),
    });
  };

  const summary = useMemo(
    () => t('admin.bugs.summary', { total: reports.length, pending: pendingCount }),
    [t, reports.length, pendingCount]
  );

  return (
    <section className="shrink-0 flex flex-col gap-4 rounded-2xl border border-amber-500/20 bg-mcm-surface/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-amber-300">{t('admin.bugs.title')}</h2>
          <p className="text-xs text-slate-500 mt-1">{t('admin.bugs.subtitle')}</p>
          {!loading && <p className="text-[11px] text-slate-400 mt-2">{summary}</p>}
        </div>
        <Button variant="ghost" size="sm" loading={loading} onClick={() => void loadReports()}>
          {t('admin.bugs.refresh')}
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
        <table className="w-full min-w-[720px] text-sm border-separate border-spacing-0">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-3 py-2 font-semibold">{t('admin.bugs.table.date')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.bugs.table.description')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.bugs.table.telegram')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.bugs.table.page')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.bugs.table.status')}</th>
              <th className="px-3 py-2 font-semibold">{t('admin.bugs.table.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => {
              const expanded = expandedId === report.id;
              return (
                <tr key={report.id} className="border-t border-white/5 align-top">
                  <td className="px-3 py-3 text-slate-400 text-xs whitespace-nowrap">
                    {formatDate(report.createdAt)}
                  </td>
                  <td className="px-3 py-3 text-slate-200 max-w-xs">
                    <p className={`text-xs leading-relaxed ${expanded ? '' : 'line-clamp-2'}`}>
                      {report.description}
                    </p>
                    <button
                      type="button"
                      className="mt-1 text-[10px] text-cyan-400/90 hover:text-cyan-300"
                      onClick={() => setExpandedId(expanded ? null : report.id)}
                    >
                      {expanded ? t('admin.bugs.hideDetails') : t('admin.bugs.viewDetails')}
                    </button>
                    {expanded && report.userAgent && (
                      <p className="mt-2 text-[10px] text-slate-500 break-all">{report.userAgent}</p>
                    )}
                  </td>
                  <td className="px-3 py-3 text-slate-400 text-xs">{report.telegram || '—'}</td>
                  <td className="px-3 py-3 text-slate-400 text-xs">{report.page}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusClass(report.status)}`}
                    >
                      {t(`admin.bugs.status.${report.status}`)}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <select
                      value={report.status}
                      disabled={updatingId === report.id}
                      onChange={(e) =>
                        void handleStatusChange(report.id, e.target.value as BugReportStatus)
                      }
                      className="rounded-lg bg-slate-900/80 border border-white/10 px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500/40"
                      aria-label={t('admin.bugs.changeStatus')}
                    >
                      {STATUS_KEYS.map((status) => (
                        <option key={status} value={status}>
                          {t(`admin.bugs.status.${status}`)}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
            {!loading && reports.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  {t('admin.bugs.empty')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {loading && (
        <p className="text-center text-slate-500 text-sm py-2">{t('admin.bugs.loading')}</p>
      )}
    </section>
  );
}
