import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useAdminAccess } from '../hooks/useAdminAccess';
import { cloudFunctionsService } from '../services/cloudFunctionsService';
import { LoadingScreen } from '../components/LoadingScreen';
import { Button } from '../components/Button';
import { McmLogo } from '../components/branding/McmLogo';
import { isClientAdminCandidate } from '../config/admin';
import type {
  AdminAggregates,
  AdminCustodyAlert,
  AdminUserDetailData,
  AdminUserSummary,
} from '../types/admin';
import { SimPlayersPanel } from '../components/admin/SimPlayersPanel';

function formatDate(ts: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

function formatMcm(n: number): string {
  return `${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MCM`;
}

export const AdminDashboard: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser, logout } = useAuth();
  const { isAdmin, checking, error: accessError } = useAdminAccess();

  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [aggregates, setAggregates] = useState<AdminAggregates | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminUserDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [blockingUid, setBlockingUid] = useState<string | null>(null);
  const [rechargingUid, setRechargingUid] = useState<string | null>(null);
  const [rechargeTarget, setRechargeTarget] = useState<AdminUserSummary | null>(null);
  const [rechargeAmount, setRechargeAmount] = useState('');
  const [rechargeNote, setRechargeNote] = useState('');
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadDashboard = useCallback(
    async (targetPage: number, searchTerm: string, reset: boolean) => {
      setLoading(true);
      setLoadError(null);
      const res = await cloudFunctionsService.getAdminDashboard({
        page: targetPage,
        pageSize: 20,
        search: searchTerm || undefined,
        includeAggregates: targetPage === 1,
      });
      if (!res.success || !res.data) {
        setLoadError(res.error ?? res.message);
        setLoading(false);
        return;
      }
      const data = res.data;
      setUsers((prev) => (reset ? data.users : [...prev, ...data.users]));
      setHasMore(data.hasMore);
      setPage(data.page);
      if (data.aggregates) setAggregates(data.aggregates);
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    if (!isAdmin) return;
    void loadDashboard(1, search, true);
  }, [isAdmin, search, loadDashboard]);

  const openDetail = async (uid: string) => {
    setSelectedUid(uid);
    setDetail(null);
    setDetailLoading(true);
    const res = await cloudFunctionsService.getAdminUserDetail(uid);
    setDetailLoading(false);
    if (res.success && res.data) {
      setDetail(res.data);
    }
  };

  const closeDetail = () => {
    setSelectedUid(null);
    setDetail(null);
  };

  const patchUserBalance = (uid: string, newBalance: number) => {
    setUsers((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, balance: newBalance, hasRecharged: true } : u))
    );
    setDetail((prev) =>
      prev && prev.user.uid === uid
        ? {
            ...prev,
            user: {
              ...prev.user,
              balance: newBalance,
              hasRecharged: true,
            },
          }
        : prev
    );
  };

  const openRecharge = (user: AdminUserSummary, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setRechargeTarget(user);
    setRechargeAmount('');
    setRechargeNote('');
  };

  const closeRecharge = () => {
    setRechargeTarget(null);
    setRechargeAmount('');
    setRechargeNote('');
  };

  const submitRecharge = async () => {
    if (!rechargeTarget) return;
    const amount = Math.round(Number(rechargeAmount) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
      setActionMessage({ type: 'error', text: t('admin.recharge.invalidAmount') });
      return;
    }
    if (!window.confirm(t('admin.recharge.confirm', { amount, email: rechargeTarget.email }))) {
      return;
    }

    setRechargingUid(rechargeTarget.uid);
    const res = await cloudFunctionsService.adminRechargeMcm(
      rechargeTarget.uid,
      amount,
      rechargeNote.trim() || undefined
    );
    setRechargingUid(null);

    if (!res.success || !res.data) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.errors.rechargeFailed'),
      });
      return;
    }

    patchUserBalance(rechargeTarget.uid, res.data.newBalance);
    setAggregates((prev) =>
      prev
        ? {
            ...prev,
            totalMcmInCirculation: Math.round((prev.totalMcmInCirculation + amount) * 100) / 100,
          }
        : prev
    );
    setActionMessage({
      type: 'success',
      text: t('admin.recharge.success', { amount: amount.toFixed(2) }),
    });
    closeRecharge();
  };

  const patchUserBlocked = (uid: string, blocked: boolean) => {
    setUsers((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, blocked, blockedAt: blocked ? Date.now() : null } : u))
    );
    setDetail((prev) =>
      prev && prev.user.uid === uid
        ? {
            ...prev,
            user: {
              ...prev.user,
              blocked,
              blockedAt: blocked ? Date.now() : null,
            },
          }
        : prev
    );
  };

  const toggleUserAccess = async (user: AdminUserSummary, blocked: boolean) => {
    if (user.uid === currentUser?.uid) {
      setActionMessage({ type: 'error', text: t('admin.block.cannotBlockSelf') });
      return;
    }
    if (blocked && isClientAdminCandidate(user.uid, user.email)) {
      setActionMessage({ type: 'error', text: t('admin.block.cannotBlockAdmin') });
      return;
    }

    const confirmKey = blocked ? 'admin.block.confirmBlock' : 'admin.block.confirmUnblock';
    if (!window.confirm(t(confirmKey, { email: user.email }))) return;

    setBlockingUid(user.uid);
    setActionMessage(null);
    const res = await cloudFunctionsService.setUserAccessBlocked(user.uid, blocked);
    setBlockingUid(null);

    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.block.failed'),
      });
      return;
    }

    patchUserBlocked(user.uid, blocked);
    setActionMessage({
      type: 'success',
      text: blocked ? t('admin.block.successBlock') : t('admin.block.successUnblock'),
    });
  };

  if (checking) {
    return <LoadingScreen message={t('admin.loading')} />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-mcm-bg text-slate-200">
        <McmLogo className="h-10 mb-6 opacity-80" />
        <h1 className="font-display text-xl text-mcm-cyan mb-2">{t('admin.denied.title')}</h1>
        <p className="text-slate-400 text-center max-w-md mb-6">
          {accessError ?? t('admin.denied.body')}
        </p>
        <Button variant="secondary" onClick={() => { window.location.href = '/'; }}>
          {t('admin.backToGame')}
        </Button>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 flex flex-col bg-mcm-bg text-slate-200">
      <header className="shrink-0 border-b border-cyan-500/20 bg-mcm-surface/80 backdrop-blur z-20">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <McmLogo className="h-8" />
            <div>
              <h1 className="font-display text-lg text-mcm-cyan tracking-wide">
                {t('admin.title')}
              </h1>
              <p className="text-xs text-slate-500">{t('admin.subtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => { window.location.href = '/'; }}>
              {t('admin.backToGame')}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void logout()}>
              {t('admin.logout')}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <div className="flex flex-col gap-6 max-w-7xl w-full mx-auto px-4 py-6 min-h-full">
        {aggregates?.custody && (
          <div className="shrink-0">
            <CustodyAlertBanner custody={aggregates.custody} />
          </div>
        )}

        {aggregates && (
          <div className="shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label={t('admin.stats.totalUsers')} value={String(aggregates.totalUsers)} />
            <StatCard
              label={t('admin.stats.totalMcm')}
              value={formatMcm(aggregates.totalMcmInCirculation)}
            />
            <StatCard
              label={t('admin.stats.activeMachines')}
              value={String(aggregates.activeMachines)}
            />
          </div>
        )}

        <SimPlayersPanel />

        <div className="shrink-0 flex flex-wrap gap-3 items-center">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setPage(1);
                setSearch(searchInput.trim());
              }
            }}
            placeholder={t('admin.searchPlaceholder')}
            className="flex-1 min-w-[200px] px-4 py-2 rounded-xl bg-mcm-surface border border-cyan-500/20 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/50"
          />
          <Button
            size="sm"
            onClick={() => {
              setPage(1);
              setSearch(searchInput.trim());
            }}
          >
            {t('admin.search')}
          </Button>
          {search && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchInput('');
                setSearch('');
                setPage(1);
              }}
            >
              {t('admin.clearSearch')}
            </Button>
          )}
        </div>

        {loadError && (
          <div className="shrink-0 rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-red-300 text-sm">
            {loadError}
          </div>
        )}

        {actionMessage && (
          <div
            className={`shrink-0 rounded-xl border px-4 py-3 text-sm ${
              actionMessage.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300'
                : 'border-red-500/30 bg-red-950/30 text-red-300'
            }`}
          >
            {actionMessage.text}
          </div>
        )}

        <div className="flex flex-col rounded-2xl border border-cyan-500/15 bg-mcm-surface/60 overflow-hidden min-h-[14rem] max-h-[min(70vh,36rem)]">
          <div className="flex-1 min-h-0 overflow-auto overscroll-contain">
            <table className="w-full text-sm border-separate border-spacing-0">
              <thead>
                <tr className="border-b border-cyan-500/10 text-left text-slate-400">
                  <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium shadow-[0_1px_0_rgba(34,211,238,0.1)]">
                    {t('admin.table.email')}
                  </th>
                  <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium shadow-[0_1px_0_rgba(34,211,238,0.1)]">
                    {t('admin.table.nickname')}
                  </th>
                  <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium text-right shadow-[0_1px_0_rgba(34,211,238,0.1)]">
                    {t('admin.table.balance')}
                  </th>
                  <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium text-right shadow-[0_1px_0_rgba(34,211,238,0.1)]">
                    {t('admin.table.machines')}
                  </th>
                  <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium shadow-[0_1px_0_rgba(34,211,238,0.1)]">
                    {t('admin.table.metaBot')}
                  </th>
                  <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium shadow-[0_1px_0_rgba(34,211,238,0.1)]">
                    {t('admin.table.access')}
                  </th>
                  <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium shadow-[0_1px_0_rgba(34,211,238,0.1)]">
                    {t('admin.table.created')}
                  </th>
                  <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium text-right shadow-[0_1px_0_rgba(34,211,238,0.1)]">
                    {t('admin.table.actions')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr
                    key={u.uid}
                    onClick={() => void openDetail(u.uid)}
                    className="border-b border-white/5 hover:bg-cyan-500/5 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs text-slate-500 truncate max-w-[140px]">
                        {u.uid}
                      </div>
                      <div className="text-slate-200">{u.email}</div>
                    </td>
                    <td className="px-4 py-3">{u.nickname ?? '—'}</td>
                    <td className="px-4 py-3 text-right font-mono text-mcm-green">
                      {formatMcm(u.balance)}
                    </td>
                    <td className="px-4 py-3 text-right">{u.machineCount}</td>
                    <td className="px-4 py-3">
                      <MetaBotBadge running={u.metaBot.running} active={u.metaBot.active} t={t} />
                    </td>
                    <td className="px-4 py-3">
                      <AccessBadge blocked={u.blocked} t={t} />
                    </td>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={rechargingUid === u.uid}
                          disabled={rechargingUid === u.uid}
                          onClick={(e) => openRecharge(u, e)}
                        >
                          {t('admin.recharge.button')}
                        </Button>
                        <Button
                          variant={u.blocked ? 'secondary' : 'danger'}
                          size="sm"
                          loading={blockingUid === u.uid}
                          disabled={blockingUid === u.uid || u.uid === currentUser?.uid}
                          onClick={(e) => {
                            e.stopPropagation();
                            void toggleUserAccess(u, !u.blocked);
                          }}
                        >
                          {u.blocked ? t('admin.block.unblock') : t('admin.block.block')}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && users.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                      {t('admin.noUsers')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {loading && (
            <div className="shrink-0 px-4 py-6 text-center text-slate-500">{t('admin.loadingUsers')}</div>
          )}
          {hasMore && !loading && (
            <div className="shrink-0 px-4 py-4 border-t border-cyan-500/10 text-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void loadDashboard(page + 1, search, false)}
              >
                {t('admin.loadMore')}
              </Button>
            </div>
          )}
        </div>
        </div>
      </main>

      {selectedUid && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={closeDetail}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-cyan-500/20 bg-mcm-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between px-5 py-4 border-b border-cyan-500/15 bg-mcm-surface/95">
              <h2 className="font-display text-mcm-cyan">{t('admin.detail.title')}</h2>
              <button
                type="button"
                onClick={closeDetail}
                className="text-slate-400 hover:text-white text-xl leading-none"
                aria-label={t('admin.detail.close')}
              >
                ×
              </button>
            </div>

            {detailLoading && (
              <div className="p-8 text-center text-slate-500">{t('admin.detail.loading')}</div>
            )}

            {detail && !detailLoading && (
              <div className="p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <AccessBadge blocked={detail.user.blocked} t={t} large />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={rechargingUid === detail.user.uid}
                      disabled={rechargingUid === detail.user.uid}
                      onClick={() => openRecharge(detail.user)}
                    >
                      {t('admin.recharge.button')}
                    </Button>
                    <Button
                      variant={detail.user.blocked ? 'secondary' : 'danger'}
                      size="sm"
                      loading={blockingUid === detail.user.uid}
                      disabled={
                        blockingUid === detail.user.uid ||
                        detail.user.uid === currentUser?.uid
                      }
                      onClick={() => void toggleUserAccess(detail.user, !detail.user.blocked)}
                    >
                      {detail.user.blocked
                        ? t('admin.block.unblock')
                        : t('admin.block.block')}
                    </Button>
                  </div>
                </div>

                <section className="grid grid-cols-2 gap-3 text-sm">
                  <DetailRow label={t('admin.table.email')} value={detail.user.email} />
                  <DetailRow label="UID" value={detail.user.uid} mono />
                  <DetailRow
                    label={t('admin.table.nickname')}
                    value={detail.user.nickname ?? '—'}
                  />
                  <DetailRow label={t('admin.table.balance')} value={formatMcm(detail.user.balance)} />
                  <DetailRow
                    label={t('admin.detail.coupons')}
                    value={String(detail.user.coupons)}
                  />
                  <DetailRow
                    label={t('admin.detail.hasRecharged')}
                    value={detail.user.hasRecharged ? t('admin.yes') : t('admin.no')}
                  />
                  <DetailRow
                    label={t('admin.table.metaBot')}
                    value={
                      detail.user.metaBot.running
                        ? t('admin.metaBot.running')
                        : detail.user.metaBot.active
                          ? t('admin.metaBot.paused')
                          : t('admin.metaBot.inactive')
                    }
                  />
                  <DetailRow
                    label={t('admin.table.created')}
                    value={formatDate(detail.user.createdAt)}
                  />
                  <DetailRow
                    label={t('admin.detail.accessStatus')}
                    value={
                      detail.user.blocked
                        ? t('admin.access.blocked')
                        : t('admin.access.active')
                    }
                  />
                  {detail.user.blocked && detail.user.blockedAt != null && (
                    <DetailRow
                      label={t('admin.detail.blockedAt')}
                      value={formatDate(detail.user.blockedAt)}
                    />
                  )}
                </section>

                {detail.farm && (
                  <section>
                    <h3 className="font-display text-sm text-mcm-purple mb-3">
                      {t('admin.detail.farm')}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                      <MiniStat label={t('admin.detail.totalMachines')} value={detail.farm.stats.machineCount} />
                      <MiniStat label={t('admin.detail.active')} value={detail.farm.stats.active} />
                      <MiniStat label={t('admin.detail.offline')} value={detail.farm.stats.offline} />
                      <MiniStat label={t('admin.detail.broken')} value={detail.farm.stats.broken} />
                    </div>
                    <div className="grid grid-cols-2 gap-2 mb-4 text-sm">
                      <DetailRow
                        label={t('admin.detail.production')}
                        value={formatMcm(detail.farm.totalProduction) + '/d'}
                      />
                      <DetailRow
                        label={t('admin.detail.energy')}
                        value={formatMcm(detail.farm.totalEnergyCost) + '/d'}
                      />
                    </div>
                    {Object.keys(detail.farm.stats.asicsByType).length > 0 && (
                      <div className="rounded-xl bg-black/20 p-3 text-xs font-mono space-y-1">
                        {Object.entries(detail.farm.stats.asicsByType).map(([type, count]) => (
                          <div key={type} className="flex justify-between text-slate-400">
                            <span>{type}</span>
                            <span className="text-mcm-cyan">×{count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                <section className="grid grid-cols-3 gap-2 text-center text-sm">
                  <MiniStat
                    label={t('admin.detail.deposits')}
                    value={detail.recentDeposits.length}
                  />
                  <MiniStat
                    label={t('admin.detail.withdrawals')}
                    value={detail.recentWithdrawals.length}
                  />
                  <MiniStat
                    label={t('admin.detail.listings')}
                    value={detail.marketplaceListings}
                  />
                </section>
              </div>
            )}
          </div>
        </div>
      )}

      {rechargeTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={closeRecharge}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-cyan-500/25 bg-mcm-surface p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg text-mcm-cyan mb-1">{t('admin.recharge.title')}</h2>
            <p className="text-sm text-slate-400 mb-4 truncate">{rechargeTarget.email}</p>
            <p className="text-xs text-slate-500 mb-4">
              {t('admin.recharge.currentBalance', {
                balance: formatMcm(rechargeTarget.balance),
              })}
            </p>
            <label className="block text-xs text-slate-400 mb-1">{t('admin.recharge.amount')}</label>
            <input
              type="number"
              min={0.01}
              max={1000000}
              step={0.01}
              value={rechargeAmount}
              onChange={(e) => setRechargeAmount(e.target.value)}
              className="w-full rounded-lg border border-cyan-500/20 bg-black/40 px-3 py-2 text-mcm-green font-mono mb-3 focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
              autoFocus
            />
            <label className="block text-xs text-slate-400 mb-1">{t('admin.recharge.note')}</label>
            <input
              type="text"
              maxLength={200}
              value={rechargeNote}
              onChange={(e) => setRechargeNote(e.target.value)}
              className="w-full rounded-lg border border-cyan-500/20 bg-black/40 px-3 py-2 text-slate-200 mb-4 focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
            />
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={closeRecharge}>
                {t('admin.recharge.cancel')}
              </Button>
              <Button
                size="sm"
                loading={rechargingUid === rechargeTarget.uid}
                disabled={rechargingUid === rechargeTarget.uid}
                onClick={() => void submitRecharge()}
              >
                {t('admin.recharge.submit')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const CUSTODY_DISMISS_STORAGE_KEY = 'mcm-admin-custody-dismissed';

function readDismissedCustodyAlerts(): Set<string> {
  try {
    const raw = sessionStorage.getItem(CUSTODY_DISMISS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? new Set(parsed.filter((id) => typeof id === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function persistDismissedCustodyAlerts(ids: Set<string>): void {
  try {
    sessionStorage.setItem(CUSTODY_DISMISS_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    /* ignore quota / private mode */
  }
}

function custodyAlertId(custody: AdminCustodyAlert): string {
  if (custody.error) {
    return `error:${custody.errorKey ?? 'generic'}:${custody.rejectedIp ?? ''}:${custody.error}`;
  }
  return `status:${custody.lowLiquidity ? 'low' : 'ok'}:${Math.round(custody.coverageRatio * 100)}:${custody.openWithdrawalsUsd}`;
}

function CustodyAlertDismissButton({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onDismiss}
      className="w-8 h-8 shrink-0 rounded-lg border border-white/10 bg-black/20 text-slate-400 hover:text-white hover:border-white/25 transition-colors text-xl leading-none"
      aria-label={t('admin.detail.close')}
    >
      ×
    </button>
  );
}

function CustodyAlertBanner({
  custody,
}: {
  custody: AdminCustodyAlert;
}) {
  const { t } = useTranslation();
  const alertId = useMemo(() => custodyAlertId(custody), [custody]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(readDismissedCustodyAlerts);

  const dismiss = useCallback(() => {
    setDismissedIds((prev) => {
      const next = new Set(prev);
      next.add(alertId);
      persistDismissedCustodyAlerts(next);
      return next;
    });
  }, [alertId]);

  if (dismissedIds.has(alertId)) {
    return null;
  }

  const isInvalidIp =
    custody.errorKey === 'invalid_ip' ||
    (custody.error?.toLowerCase().includes('invalid ip') ?? false);

  if (custody.error) {
    return (
      <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="font-display text-amber-200 min-w-0">
            {isInvalidIp ? t('admin.custody.invalidIpTitle') : t('admin.custody.title')}
          </div>
          <CustodyAlertDismissButton onDismiss={dismiss} />
        </div>
        {isInvalidIp ? (
          <div className="text-sm text-amber-100/80 mt-2 space-y-2 max-w-3xl">
            <p>{t('admin.custody.invalidIpBody')}</p>
            {custody.rejectedIp && (
              <p className="font-mono text-xs text-amber-200/90">
                {t('admin.custody.invalidIpRejected', { ip: custody.rejectedIp })}
              </p>
            )}
            <ol className="list-decimal list-inside space-y-1 text-amber-100/70">
              <li>{t('admin.custody.invalidIpStep1')}</li>
              <li>{t('admin.custody.invalidIpStep2')}</li>
              <li>{t('admin.custody.invalidIpStep3')}</li>
            </ol>
          </div>
        ) : (
          <p className="text-sm text-amber-100/80 mt-1">{custody.error}</p>
        )}
      </div>
    );
  }

  const coveragePct = Math.round(custody.coverageRatio * 100);
  const isLow = custody.lowLiquidity;

  return (
    <div
      className={`rounded-2xl border px-5 py-4 ${
        isLow
          ? 'border-rose-500/50 bg-rose-500/10'
          : 'border-emerald-500/30 bg-emerald-500/5'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div
            className={`font-display text-lg ${
              isLow ? 'text-rose-200' : 'text-emerald-200'
            }`}
          >
            {isLow ? t('admin.custody.lowTitle') : t('admin.custody.okTitle')}
          </div>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            {isLow ? t('admin.custody.lowBody') : t('admin.custody.okBody')}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs uppercase tracking-wider text-slate-500 border border-slate-600/40 rounded-md px-2 py-1">
            {custody.mode === 'sandbox' ? t('admin.custody.sandbox') : t('admin.custody.live')}
          </span>
          <CustodyAlertDismissButton onDismiss={dismiss} />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
        <MiniStat
          label={t('admin.custody.available')}
          value={custody.availableUsd}
          suffix=" USD"
        />
        <MiniStat
          label={t('admin.custody.pending')}
          value={custody.pendingUsd}
          suffix=" USD"
        />
        <MiniStat
          label={t('admin.custody.openWithdrawals')}
          value={custody.openWithdrawalsUsd}
          suffix=" USD"
        />
        <MiniStat
          label={t('admin.custody.coverage')}
          value={coveragePct}
          suffix="%"
        />
      </div>

      {custody.lines.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {custody.lines.map((line) => (
            <span
              key={line.currency}
              className="text-xs font-mono text-slate-400 bg-black/25 rounded-md px-2 py-1"
            >
              {line.currency.toUpperCase()}: {line.amount.toFixed(6)}
              {line.usdEstimate > 0 ? ` (~$${line.usdEstimate.toFixed(2)})` : ''}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-cyan-500/15 bg-mcm-surface/60 px-5 py-4">
      <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">{label}</div>
      <div className="font-display text-xl text-mcm-cyan">{value}</div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  suffix = '',
}: {
  label: string;
  value: number;
  suffix?: string;
}) {
  const display =
    suffix === ' USD'
      ? `${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`
      : `${value}${suffix}`;
  return (
    <div className="rounded-xl bg-black/25 px-3 py-2">
      <div className="text-[10px] text-slate-500 uppercase">{label}</div>
      <div className="font-mono text-mcm-green">{display}</div>
    </div>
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
    <div>
      <div className="text-[10px] text-slate-500 uppercase mb-0.5">{label}</div>
      <div className={mono ? 'font-mono text-xs break-all' : ''}>{value}</div>
    </div>
  );
}

function AccessBadge({
  blocked,
  t,
  large,
}: {
  blocked: boolean;
  t: (key: string) => string;
  large?: boolean;
}) {
  const label = blocked ? t('admin.access.blocked') : t('admin.access.active');
  const color = blocked
    ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
  return (
    <span
      className={`inline-block rounded-md border ${color} ${
        large ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-xs'
      }`}
    >
      {label}
    </span>
  );
}

function MetaBotBadge({
  running,
  active,
  t,
}: {
  running: boolean;
  active: boolean;
  t: (key: string) => string;
}) {
  const label = running
    ? t('admin.metaBot.running')
    : active
      ? t('admin.metaBot.paused')
      : t('admin.metaBot.inactive');
  const color = running
    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
    : active
      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
      : 'bg-slate-500/20 text-slate-400 border-slate-500/30';
  return (
    <span className={`inline-block px-2 py-0.5 rounded-md text-xs border ${color}`}>
      {label}
    </span>
  );
}
