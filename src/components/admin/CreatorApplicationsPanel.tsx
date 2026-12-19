import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import type {
  CreatorApplicationRecord,
  CreatorApplicationStatus,
} from '../../types/creatorApplications';

function formatDate(ts: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

const STATUS_KEYS: CreatorApplicationStatus[] = ['pending', 'reviewed', 'accepted', 'rejected'];

function statusClass(status: CreatorApplicationStatus): string {
  switch (status) {
    case 'pending':
      return 'border-amber-500/35 bg-amber-500/10 text-amber-200';
    case 'reviewed':
      return 'border-cyan-500/35 bg-cyan-500/10 text-cyan-200';
    case 'accepted':
      return 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200';
    case 'rejected':
      return 'border-red-500/35 bg-red-500/10 text-red-200';
    default:
      return 'border-white/15 bg-white/5 text-slate-300';
  }
}

export function CreatorApplicationsPanel() {
  const { t } = useTranslation();
  const [applications, setApplications] = useState<CreatorApplicationRecord[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    const res = await cloudFunctionsService.getCreatorApplicationsAdmin();
    setLoading(false);
    if (!res.success || !res.data) {
      return;
    }
    setApplications(res.data.applications);
    setPendingCount(res.data.pendingCount);
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const total = applications.length;

  const handleStatusChange = async (applicationId: string, status: CreatorApplicationStatus) => {
    setUpdatingId(applicationId);
    setActionMessage(null);
    const res = await cloudFunctionsService.updateCreatorApplicationStatus(applicationId, status);
    setUpdatingId(null);
    if (!res.success || !res.data) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.creatorApplications.errors.updateFailed'),
      });
      return;
    }
    setApplications((prev) =>
      prev.map((item) => (item.id === applicationId ? res.data! : item))
    );
    setPendingCount((prev) => {
      const current = applications.find((item) => item.id === applicationId);
      let next = prev;
      if (current?.status === 'pending' && status !== 'pending') next -= 1;
      if (current?.status !== 'pending' && status === 'pending') next += 1;
      return Math.max(0, next);
    });
    setActionMessage({
      type: 'success',
      text: t('admin.creatorApplications.statusUpdated'),
    });
  };

  const summary = useMemo(
    () => t('admin.creatorApplications.summary', { total, pending: pendingCount }),
    [t, total, pendingCount]
  );

  return (
    <section className="shrink-0 flex flex-col gap-4 rounded-2xl border border-purple-500/20 bg-mcm-surface/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-purple-300">{t('admin.creatorApplications.title')}</h2>
          <p className="text-xs text-slate-500 mt-1">{t('admin.creatorApplications.subtitle')}</p>
          {!loading && <p className="text-[11px] text-slate-400 mt-2">{summary}</p>}
        </div>
        <Button variant="ghost" size="sm" loading={loading} onClick={() => void loadApplications()}>
          {t('admin.creatorApplications.refresh')}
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
        <table className="w-full min-w-[920px] text-sm border-separate border-spacing-0">
          <thead>
            <tr className="text-left text-slate-400 text-xs uppercase tracking-wide bg-black/20">
              <th className="px-3 py-2">{t('admin.creatorApplications.table.date')}</th>
              <th className="px-3 py-2">{t('admin.creatorApplications.table.email')}</th>
              <th className="px-3 py-2">{t('admin.creatorApplications.table.telegram')}</th>
              <th className="px-3 py-2">{t('admin.creatorApplications.table.youtube')}</th>
              <th className="px-3 py-2">{t('admin.creatorApplications.table.tiktok')}</th>
              <th className="px-3 py-2">{t('admin.creatorApplications.table.status')}</th>
              <th className="px-3 py-2">{t('admin.creatorApplications.table.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                  {t('admin.creatorApplications.loading')}
                </td>
              </tr>
            ) : applications.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                  {t('admin.creatorApplications.empty')}
                </td>
              </tr>
            ) : (
              applications.map((item) => {
                const expanded = expandedId === item.id;
                return (
                  <Fragment key={item.id}>
                    <tr
                      key={item.id}
                      className="border-t border-white/5 hover:bg-white/[0.02]"
                    >
                      <td className="px-3 py-2.5 text-slate-300 whitespace-nowrap">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="px-3 py-2.5 text-slate-200">{item.email}</td>
                      <td className="px-3 py-2.5 text-slate-300">{item.telegram}</td>
                      <td className="px-3 py-2.5 text-slate-400 max-w-[10rem] truncate">
                        {item.youtubeChannel || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-400 max-w-[10rem] truncate">
                        {item.tiktokChannel || '—'}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusClass(item.status)}`}
                        >
                          {t(`admin.creatorApplications.status.${item.status}`)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="!py-1 !px-2 !text-[11px]"
                            onClick={() => setExpandedId(expanded ? null : item.id)}
                          >
                            {expanded
                              ? t('admin.creatorApplications.hideDetails')
                              : t('admin.creatorApplications.viewDetails')}
                          </Button>
                          <select
                            value={item.status}
                            disabled={updatingId === item.id}
                            onChange={(e) =>
                              void handleStatusChange(
                                item.id,
                                e.target.value as CreatorApplicationStatus
                              )
                            }
                            className="rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-[11px] text-slate-200"
                            aria-label={t('admin.creatorApplications.changeStatus')}
                          >
                            {STATUS_KEYS.map((status) => (
                              <option key={status} value={status}>
                                {t(`admin.creatorApplications.status.${status}`)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                    {expanded && (
                      <tr key={`${item.id}-details`} className="border-t border-white/5 bg-black/20">
                        <td colSpan={7} className="px-3 py-3">
                          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3">
                            <div>
                              <p className="text-[11px] uppercase tracking-wide text-slate-500 mb-1">
                                {t('admin.creatorApplications.table.pitch')}
                              </p>
                              <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                                {item.pitch}
                              </p>
                            </div>
                            <div className="text-xs text-slate-500 space-y-1 lg:text-right">
                              <p>
                                {t('admin.creatorApplications.table.locale')}: {item.locale.toUpperCase()}
                              </p>
                              <p>
                                {t('admin.creatorApplications.table.updated')}: {formatDate(item.updatedAt)}
                              </p>
                              <p className="font-mono text-[10px] text-slate-600 break-all">{item.id}</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
