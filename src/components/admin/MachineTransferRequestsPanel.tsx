import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { getMachineDisplayName } from '../../config/machineLines';
import type {
  MachineTransferRequestRecord,
  MachineTransferRequestStatus,
  MachineTransferReviewDecision,
} from '../../types/machineTransferRequests';

function formatDate(ts: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

function formatMcm(n: number): string {
  return `${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MCM`;
}

function statusClass(status: MachineTransferRequestStatus): string {
  switch (status) {
    case 'pending':
      return 'border-amber-500/35 bg-amber-500/10 text-amber-200';
    case 'approved':
      return 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200';
    case 'rejected':
      return 'border-red-500/35 bg-red-500/10 text-red-200';
    default:
      return 'border-white/15 bg-white/5 text-slate-300';
  }
}

export function MachineTransferRequestsPanel({
  onOpenUser,
}: {
  onOpenUser?: (uid: string) => void;
}) {
  const { t } = useTranslation();
  const [requests, setRequests] = useState<MachineTransferRequestRecord[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState<MachineTransferRequestStatus | 'all'>('pending');
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    const res = await cloudFunctionsService.getMachineTransferRequestsAdmin(statusFilter);
    setLoading(false);
    if (!res.success || !res.data) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.machineTransfers.errors.loadFailed'),
      });
      return;
    }
    setRequests(res.data.requests);
    setPendingCount(res.data.pendingCount);
  }, [statusFilter, t]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const summary = useMemo(
    () =>
      t('admin.machineTransfers.summary', {
        total: requests.length,
        pending: pendingCount,
      }),
    [t, requests.length, pendingCount]
  );

  const handleReview = async (
    request: MachineTransferRequestRecord,
    decision: MachineTransferReviewDecision
  ) => {
    const confirmKey =
      decision === 'approved'
        ? 'admin.machineTransfers.confirmApprove'
        : 'admin.machineTransfers.confirmReject';
    const machineName = getMachineDisplayName(request.asicType);
    if (
      !window.confirm(
        t(confirmKey, {
          machine: machineName,
          sender: request.senderEmail,
          recipient: request.recipientLabel,
        })
      )
    ) {
      return;
    }

    setReviewingId(request.id);
    setActionMessage(null);
    const res = await cloudFunctionsService.reviewMachineTransferAdmin(request.id, decision);
    setReviewingId(null);

    if (!res.success || !res.data) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.machineTransfers.errors.reviewFailed'),
      });
      return;
    }

    setRequests((prev) => prev.map((item) => (item.id === request.id ? res.data! : item)));
    if (statusFilter === 'pending') {
      setRequests((prev) => prev.filter((item) => item.id !== request.id));
    }
    setPendingCount((prev) => Math.max(0, prev - (request.status === 'pending' ? 1 : 0)));
    setActionMessage({
      type: 'success',
      text:
        decision === 'approved'
          ? t('admin.machineTransfers.approved')
          : t('admin.machineTransfers.rejected'),
    });
  };

  return (
    <section className="shrink-0 flex flex-col gap-4 rounded-2xl border border-orange-500/20 bg-mcm-surface/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-orange-300">
            {t('admin.machineTransfers.title')}
          </h2>
          <p className="text-xs text-slate-500 mt-1">{t('admin.machineTransfers.subtitle')}</p>
          {!loading && <p className="text-[11px] text-slate-400 mt-2">{summary}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as MachineTransferRequestStatus | 'all')
            }
            className="rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-slate-200"
          >
            <option value="pending">{t('admin.machineTransfers.filters.pending')}</option>
            <option value="approved">{t('admin.machineTransfers.filters.approved')}</option>
            <option value="rejected">{t('admin.machineTransfers.filters.rejected')}</option>
            <option value="all">{t('admin.machineTransfers.filters.all')}</option>
          </select>
          <Button variant="ghost" size="sm" loading={loading} onClick={() => void loadRequests()}>
            {t('admin.machineTransfers.refresh')}
          </Button>
        </div>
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
        <table className="w-full min-w-[980px] text-sm border-separate border-spacing-0">
          <thead>
            <tr className="text-left text-slate-400">
              <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium">
                {t('admin.machineTransfers.table.date')}
              </th>
              <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium">
                {t('admin.machineTransfers.table.machine')}
              </th>
              <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium">
                {t('admin.machineTransfers.table.sender')}
              </th>
              <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium">
                {t('admin.machineTransfers.table.recipient')}
              </th>
              <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium text-right">
                {t('admin.machineTransfers.table.fee')}
              </th>
              <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium">
                {t('admin.machineTransfers.table.status')}
              </th>
              <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium text-right">
                {t('admin.machineTransfers.table.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id} className="border-t border-white/5 hover:bg-orange-500/5">
                <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                  {formatDate(request.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <div className="text-slate-200">{getMachineDisplayName(request.asicType)}</div>
                  <div className="text-[10px] font-mono text-slate-500">
                    Lv.{request.asicLevel} · {request.asicStatus}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    className="text-left text-cyan-300 hover:underline"
                    onClick={() => onOpenUser?.(request.senderUid)}
                  >
                    {request.senderEmail}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    className="text-left text-cyan-300 hover:underline"
                    onClick={() => onOpenUser?.(request.recipientUid)}
                  >
                    {request.recipientLabel}
                  </button>
                </td>
                <td className="px-4 py-3 text-right font-mono text-orange-300">
                  {formatMcm(request.fee)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-md border px-2 py-0.5 text-xs ${statusClass(request.status)}`}
                  >
                    {t(`admin.machineTransfers.status.${request.status}`)}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {request.status === 'pending' ? (
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Button
                        size="sm"
                        loading={reviewingId === request.id}
                        disabled={reviewingId === request.id}
                        onClick={() => void handleReview(request, 'approved')}
                      >
                        {t('admin.machineTransfers.approve')}
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        loading={reviewingId === request.id}
                        disabled={reviewingId === request.id}
                        onClick={() => void handleReview(request, 'rejected')}
                      >
                        {t('admin.machineTransfers.reject')}
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">
                      {request.reviewedAt ? formatDate(request.reviewedAt) : '—'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {!loading && requests.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  {t('admin.machineTransfers.empty')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {loading && (
        <div className="text-center text-slate-500 text-sm py-2">
          {t('admin.machineTransfers.loading')}
        </div>
      )}
    </section>
  );
}
