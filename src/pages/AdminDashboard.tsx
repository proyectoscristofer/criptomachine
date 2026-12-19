import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useAdminAccess } from '../hooks/useAdminAccess';
import { cloudFunctionsService } from '../services/cloudFunctionsService';
import { SimpleLoadingScreen } from '../components/SimpleLoadingScreen';
import { Button } from '../components/Button';
import { McmLogo } from '../components/branding/McmLogo';
import { isClientAdminCandidate } from '../config/admin';
import { USER_BLOCK_REASONS } from '../config/userBlockReasons';
import type {
  AdminAggregates,
  AdminCustodyAlert,
  AdminUserDetailData,
  AdminUserSummary,
  AdminUserSortDirection,
  AdminUserSortKey,
} from '../types/admin';
import { SimPlayersPanel } from '../components/admin/SimPlayersPanel';
import { CreatorApplicationsPanel } from '../components/admin/CreatorApplicationsPanel';
import { ReferralFirstPurchasePromoPanel } from '../components/admin/ReferralFirstPurchasePromoPanel';
import { BugReportsPanel } from '../components/admin/BugReportsPanel';
import { LiquidityWithdrawalsPanel } from '../components/admin/LiquidityWithdrawalsPanel';
import { WithdrawalsHistoryAdminPanel } from '../components/admin/WithdrawalsHistoryAdminPanel';
import { NaturalDisastersAdminPanel } from '../components/admin/NaturalDisastersAdminPanel';
import { DuplicateWithdrawalWalletsPanel } from '../components/admin/DuplicateWithdrawalWalletsPanel';
import { AdminUserWithdrawSecuritySection } from '../components/admin/AdminUserWithdrawSecuritySection';
import { MachineTransferRequestsPanel } from '../components/admin/MachineTransferRequestsPanel';
import { sortAdminUsers } from '../utils/adminUserSort';

function formatDate(ts: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

function formatMcm(n: number): string {
  return `${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MCM`;
}

function formatNetDailyPerDay(n: number): string {
  return `${formatMcm(n)}/d`;
}

function netDailyBreakdown(production: number, energy: number, net: number): string {
  return `${formatMcm(production)} − ${formatMcm(energy)} = ${formatMcm(net)}/d`;
}

function SortableTh({
  columnKey,
  activeSortKey,
  sortDirection,
  onSort,
  disabled = false,
  align = 'left',
  className = '',
  children,
}: {
  columnKey: AdminUserSortKey;
  activeSortKey: AdminUserSortKey | null;
  sortDirection: AdminUserSortDirection;
  onSort: (key: AdminUserSortKey) => void;
  disabled?: boolean;
  align?: 'left' | 'right';
  className?: string;
  children: React.ReactNode;
}) {
  const active = activeSortKey === columnKey;
  return (
    <th
      className={`sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium shadow-[0_1px_0_rgba(34,211,238,0.1)] ${className}`}
    >
      <button
        type="button"
        onClick={() => onSort(columnKey)}
        disabled={disabled}
        className={`group flex w-full items-start gap-1 transition-colors hover:text-mcm-cyan disabled:opacity-50 disabled:cursor-wait ${
          align === 'right' ? 'flex-row-reverse text-right' : 'text-left'
        } ${active ? 'text-mcm-cyan' : ''}`}
      >
        <span className={`min-w-0 flex-1 ${align === 'right' ? 'text-right' : 'text-left'}`}>
          {children}
        </span>
        {active && (
          <span className="shrink-0 text-[10px] text-mcm-cyan/80 pt-0.5" aria-hidden>
            {sortDirection === 'desc' ? '↓' : '↑'}
          </span>
        )}
      </button>
    </th>
  );
}

function AdminDataDownloadBar({
  visible,
  progress,
  label,
}: {
  visible: boolean;
  progress: number;
  label: string;
}) {
  const { t } = useTranslation();
  if (!visible) return null;

  const pct = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      className="shrink-0 border-b border-cyan-500/20 bg-mcm-surface/95 backdrop-blur-sm px-3 sm:px-4 py-3"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
          <span className="text-slate-300 truncate">{label}</span>
          <span className="shrink-0 font-mono text-mcm-cyan tabular-nums">{pct}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-800/90 overflow-hidden ring-1 ring-cyan-500/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 transition-[width] duration-300 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-[10px] sm:text-xs text-slate-500">{t('admin.download.hint')}</p>
      </div>
    </div>
  );
}

/** Monta paneles secundarios al hacer scroll (no bloquean la carga inicial). */
function AdminDeferredPanels({
  ready,
  children,
}: {
  ready: boolean;
  children: React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ready) {
      setVisible(false);
      return;
    }

    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [ready]);

  return (
    <>
      <div ref={sentinelRef} className="h-px w-full shrink-0" aria-hidden />
      {visible ? children : null}
    </>
  );
}

export const AdminDashboard: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser, logout } = useAuth();
  const { isAdmin, checking, error: accessError } = useAdminAccess();

  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [aggregates, setAggregates] = useState<AdminAggregates | null>(null);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminUserDetailData | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [blockingUid, setBlockingUid] = useState<string | null>(null);
  const [withdrawPolicyUid, setWithdrawPolicyUid] = useState<string | null>(null);
  const [mcmTransferPolicyUid, setMcmTransferPolicyUid] = useState<string | null>(null);
  const [rechargingUid, setRechargingUid] = useState<string | null>(null);
  const [telegramSimUid, setTelegramSimUid] = useState<string | null>(null);
  const [rechargeTarget, setRechargeTarget] = useState<AdminUserSummary | null>(null);
  const [balanceEditMode, setBalanceEditMode] = useState<'add' | 'set'>('add');
  const [rechargeAmount, setRechargeAmount] = useState('');
  const [rechargeNote, setRechargeNote] = useState('');
  const [couponTarget, setCouponTarget] = useState<AdminUserSummary | null>(null);
  const [couponEditMode, setCouponEditMode] = useState<'add' | 'set'>('add');
  const [couponAmount, setCouponAmount] = useState('');
  const [couponNote, setCouponNote] = useState('');
  const [adjustingCouponsUid, setAdjustingCouponsUid] = useState<string | null>(null);
  const [custodyRefreshing, setCustodyRefreshing] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [sortKey, setSortKey] = useState<AdminUserSortKey | null>(null);
  const [sortDirection, setSortDirection] = useState<AdminUserSortDirection>('desc');
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadLabel, setDownloadLabel] = useState('');
  const [searching, setSearching] = useState(false);
  const downloadAbortRef = useRef(0);
  const searchAbortRef = useRef(0);
  const aggregatesLoadedRef = useRef(false);

  const loadCustodySnapshot = useCallback(async (mcmInCirculation: number) => {
    setCustodyRefreshing(true);
    const res = await cloudFunctionsService.getAdminCustodySnapshot(mcmInCirculation);
    setCustodyRefreshing(false);
    if (!res.success || !res.data?.custody) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.errors.custodyFailed'),
      });
      return;
    }
    setAggregates((prev) => (prev ? { ...prev, custody: res.data!.custody } : prev));
  }, [t]);

  const loadAggregates = useCallback(async () => {
    const aggRes = await cloudFunctionsService.getAdminDashboard({
      aggregatesOnly: true,
      includeAggregates: true,
      includeActiveMachines: true,
    });
    if (aggRes.success && aggRes.data?.aggregates) {
      setAggregates(aggRes.data.aggregates);
      const mcm = aggRes.data.aggregates.totalMcmInCirculation;
      if (mcm != null) void loadCustodySnapshot(mcm);
    }
  }, [loadCustodySnapshot]);

  const loadAllUsers = useCallback(async () => {
    const loadId = ++downloadAbortRef.current;
    setDownloading(true);
    setLoading(true);
    setDownloadProgress(0);
    setDownloadLabel(t('admin.download.preparing'));
    setLoadError(null);
    setUsers([]);

    try {
      setDownloadProgress(6);
      setDownloadLabel(t('admin.download.stats'));

      let totalUsers = aggregates?.totalUsers ?? 0;
      if (totalUsers <= 0) {
        const countRes = await cloudFunctionsService.getAdminDashboard({
          aggregatesOnly: true,
          includeAggregates: true,
          includeActiveMachines: false,
        });
        if (loadId !== downloadAbortRef.current) return;
        if (countRes.success && countRes.data?.aggregates) {
          totalUsers = countRes.data.aggregates.totalUsers;
          setAggregates((prev) => countRes.data!.aggregates ?? prev);
        }
      }

      let allUsers: AdminUserSummary[] = [];
      let cursor: string | null = null;
      setDownloadProgress(10);

      while (true) {
        if (loadId !== downloadAbortRef.current) return;

        const res = await cloudFunctionsService.getAdminDashboard({
          pageSize: 100,
          cursorDocId: cursor ?? undefined,
        });

        if (!res.success || !res.data) {
          setLoadError(res.error ?? res.message ?? t('admin.errors.loadFailed'));
          break;
        }

        allUsers = [...allUsers, ...res.data.users];

        const hasMore = res.data.hasMore;
        const progressTotal = Math.max(totalUsers, allUsers.length);
        const ratio = progressTotal > 0 ? allUsers.length / progressTotal : 1;
        setDownloadProgress(Math.min(94, 10 + ratio * 84));
        setDownloadLabel(
          t('admin.download.users', { loaded: allUsers.length, total: totalUsers || allUsers.length })
        );

        if (!hasMore) break;
        cursor = res.data.nextCursorDocId ?? null;
      }

      if (loadId !== downloadAbortRef.current) return;

      setUsers(allUsers);
      setSortKey(null);
      setSortDirection('desc');
      setDownloadProgress(100);
      setDownloadLabel(t('admin.download.complete', { count: allUsers.length }));
    } finally {
      if (loadId === downloadAbortRef.current) {
        setDownloading(false);
        setLoading(false);
      }
    }
  }, [t, aggregates?.totalUsers]);

  const searchUsers = useCallback(
    async (searchTerm: string) => {
      const trimmed = searchTerm.trim();
      if (!trimmed) {
        void loadAllUsers();
        return;
      }

      const searchId = ++searchAbortRef.current;
      setSearching(true);
      setLoading(true);
      setLoadError(null);

      try {
        const res = await cloudFunctionsService.getAdminDashboard({
          search: trimmed,
          pageSize: 20,
        });
        if (searchId !== searchAbortRef.current) return;

        if (!res.success || !res.data) {
          setLoadError(res.error ?? res.message ?? t('admin.errors.loadFailed'));
          setUsers([]);
          return;
        }

        setUsers(res.data.users);
        setSortKey(null);
        setSortDirection('desc');
      } finally {
        if (searchId === searchAbortRef.current) {
          setSearching(false);
          setLoading(false);
        }
      }
    },
    [t, loadAllUsers]
  );

  const displayedUsers = useMemo(() => {
    if (!sortKey) return users;
    return sortAdminUsers(users, sortKey, sortDirection);
  }, [users, sortKey, sortDirection]);

  const handleSort = useCallback((key: AdminUserSortKey) => {
    setSortKey((prev) => {
      if (prev === key) {
        setSortDirection((dir) => (dir === 'desc' ? 'asc' : 'desc'));
        return key;
      }
      setSortDirection('desc');
      return key;
    });
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    if (aggregatesLoadedRef.current) return;
    aggregatesLoadedRef.current = true;
    void loadAggregates();
  }, [isAdmin, loadAggregates]);

  useEffect(() => {
    if (!isAdmin) return;
    if (search) {
      void searchUsers(search);
    } else {
      void loadAllUsers();
    }
  }, [isAdmin, search, searchUsers, loadAllUsers]);

  const openDetail = async (uid: string) => {
    const trimmedUid = uid.trim();
    if (!trimmedUid) {
      setActionMessage({ type: 'error', text: t('admin.detail.invalidUid') });
      return;
    }
    setSelectedUid(trimmedUid);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    const res = await cloudFunctionsService.getAdminUserDetail(trimmedUid);
    setDetailLoading(false);
    if (res.success && res.data) {
      setDetail(res.data);
      return;
    }
    setDetailError(res.error ?? res.message ?? t('admin.errors.detailFailed'));
  };

  const closeDetail = () => {
    setSelectedUid(null);
    setDetail(null);
    setDetailError(null);
  };

  const patchUserBalance = (uid: string, newBalance: number) => {
    const hasRecharged = newBalance > 0;
    setUsers((prev) =>
      prev.map((u) =>
        u.uid === uid ? { ...u, balance: newBalance, hasRecharged: hasRecharged || u.hasRecharged } : u
      )
    );
    setDetail((prev) =>
      prev && prev.user.uid === uid
        ? {
            ...prev,
            user: {
              ...prev.user,
              balance: newBalance,
              hasRecharged: hasRecharged || prev.user.hasRecharged,
            },
          }
        : prev
    );
  };

  const patchUserCoupons = (uid: string, newCoupons: number) => {
    setUsers((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, coupons: newCoupons } : u))
    );
    setDetail((prev) =>
      prev && prev.user.uid === uid
        ? {
            ...prev,
            user: {
              ...prev.user,
              coupons: newCoupons,
            },
          }
        : prev
    );
  };

  const openRecharge = (user: AdminUserSummary, e?: React.MouseEvent, mode: 'add' | 'set' = 'add') => {
    e?.stopPropagation();
    setRechargeTarget(user);
    setBalanceEditMode(mode);
    setRechargeAmount(mode === 'set' ? String(user.balance) : '');
    setRechargeNote('');
  };

  const closeRecharge = () => {
    setRechargeTarget(null);
    setBalanceEditMode('add');
    setRechargeAmount('');
    setRechargeNote('');
  };

  const submitBalanceEdit = async () => {
    if (!rechargeTarget) return;
    const value = Math.round(Number(rechargeAmount) * 100) / 100;

    if (balanceEditMode === 'add') {
      if (!Number.isFinite(value) || value <= 0 || value > 1_000_000) {
        setActionMessage({ type: 'error', text: t('admin.recharge.invalidAmount') });
        return;
      }
      if (
        !window.confirm(
          t('admin.recharge.confirm', {
            amount: value,
            email: rechargeTarget.email,
            nickname: rechargeTarget.nickname ?? '—',
          })
        )
      ) {
        return;
      }

      setRechargingUid(rechargeTarget.uid);
      const res = await cloudFunctionsService.adminRechargeMcm(
        rechargeTarget.uid,
        value,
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
              totalMcmInCirculation: Math.round((prev.totalMcmInCirculation + value) * 100) / 100,
            }
          : prev
      );
      setActionMessage({
        type: 'success',
        text: t('admin.recharge.success', { amount: value.toFixed(2) }),
      });
      closeRecharge();
      return;
    }

    if (!Number.isFinite(value) || value < 0 || value > 10_000_000) {
      setActionMessage({ type: 'error', text: t('admin.recharge.invalidBalance') });
      return;
    }
    if (
      !window.confirm(
        t('admin.recharge.confirmSet', {
          amount: value.toFixed(2),
          current: formatMcm(rechargeTarget.balance),
          email: rechargeTarget.email,
          nickname: rechargeTarget.nickname ?? '—',
        })
      )
    ) {
      return;
    }

    setRechargingUid(rechargeTarget.uid);
    const res = await cloudFunctionsService.adminSetUserBalance(
      rechargeTarget.uid,
      value,
      rechargeNote.trim() || undefined
    );
    setRechargingUid(null);

    if (!res.success || !res.data) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.errors.setBalanceFailed'),
      });
      return;
    }

    patchUserBalance(rechargeTarget.uid, res.data.newBalance);
    setAggregates((prev) =>
      prev
        ? {
            ...prev,
            totalMcmInCirculation:
              Math.round((prev.totalMcmInCirculation + res.data!.delta) * 100) / 100,
          }
        : prev
    );
    setActionMessage({
      type: 'success',
      text: t('admin.recharge.successSet', { amount: res.data.newBalance.toFixed(2) }),
    });
    closeRecharge();
  };

  const openCouponsModal = (user: AdminUserSummary, e?: React.MouseEvent, mode: 'add' | 'set' = 'add') => {
    e?.stopPropagation();
    setCouponTarget(user);
    setCouponEditMode(mode);
    setCouponAmount(mode === 'set' ? String(user.coupons ?? 0) : '');
    setCouponNote('');
  };

  const closeCouponsModal = () => {
    setCouponTarget(null);
    setCouponEditMode('add');
    setCouponAmount('');
    setCouponNote('');
  };

  const submitCouponEdit = async () => {
    if (!couponTarget) return;
    const value = Number(couponAmount);

    if (couponEditMode === 'add') {
      if (!Number.isInteger(value) || value <= 0 || value > 1_000) {
        setActionMessage({ type: 'error', text: t('admin.coupons.invalidAmount') });
        return;
      }
      if (
        !window.confirm(
          t('admin.coupons.confirm', {
            amount: value,
            email: couponTarget.email,
            nickname: couponTarget.nickname ?? '—',
          })
        )
      ) {
        return;
      }

      setAdjustingCouponsUid(couponTarget.uid);
      const res = await cloudFunctionsService.adminAdjustUserCoupons(
        couponTarget.uid,
        'add',
        value,
        couponNote.trim() || undefined
      );
      setAdjustingCouponsUid(null);

      if (!res.success || !res.data) {
        setActionMessage({
          type: 'error',
          text: res.error ?? res.message ?? t('admin.errors.adjustCouponsFailed'),
        });
        return;
      }

      patchUserCoupons(couponTarget.uid, res.data.newCoupons);
      setActionMessage({
        type: 'success',
        text: t('admin.coupons.success', { amount: value }),
      });
      closeCouponsModal();
      return;
    }

    if (!Number.isInteger(value) || value < 0 || value > 10_000) {
      setActionMessage({ type: 'error', text: t('admin.coupons.invalidBalance') });
      return;
    }
    if (
      !window.confirm(
        t('admin.coupons.confirmSet', {
          amount: value,
          current: couponTarget.coupons ?? 0,
          email: couponTarget.email,
          nickname: couponTarget.nickname ?? '—',
        })
      )
    ) {
      return;
    }

    setAdjustingCouponsUid(couponTarget.uid);
    const res = await cloudFunctionsService.adminAdjustUserCoupons(
      couponTarget.uid,
      'set',
      value,
      couponNote.trim() || undefined
    );
    setAdjustingCouponsUid(null);

    if (!res.success || !res.data) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.errors.adjustCouponsFailed'),
      });
      return;
    }

    patchUserCoupons(couponTarget.uid, res.data.newCoupons);
    setActionMessage({
      type: 'success',
      text: t('admin.coupons.successSet', { amount: res.data.newCoupons }),
    });
    closeCouponsModal();
  };

  const refreshCustody = async () => {
    if (aggregates?.totalMcmInCirculation == null) return;
    await loadCustodySnapshot(aggregates.totalMcmInCirculation);
  };

  const simulateTelegramDeposit = async (user: AdminUserSummary) => {
    setTelegramSimUid(user.uid);
    const res = await cloudFunctionsService.adminSimulateTelegramDeposit(user.uid, 50);
    setTelegramSimUid(null);
    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.telegramSim.failed'),
      });
      return;
    }
    setActionMessage({
      type: 'success',
      text: t('admin.telegramSim.depositSent', { nickname: user.nickname ?? user.email }),
    });
  };

  const simulateTelegramWithdrawal = async (user: AdminUserSummary) => {
    setTelegramSimUid(user.uid);
    const res = await cloudFunctionsService.adminSimulateTelegramWithdrawal(user.uid, 50);
    setTelegramSimUid(null);
    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.telegramSim.failed'),
      });
      return;
    }
    setActionMessage({
      type: 'success',
      text: t('admin.telegramSim.withdrawSent', { nickname: user.nickname ?? user.email }),
    });
  };

  const patchUserBlocked = (
    uid: string,
    blocked: boolean,
    blockedReason: string | null = null
  ) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.uid === uid
          ? {
              ...u,
              blocked,
              blockedAt: blocked ? Date.now() : null,
              blockedReason: blocked ? blockedReason : null,
            }
          : u
      )
    );
    setDetail((prev) =>
      prev && prev.user.uid === uid
        ? {
            ...prev,
            user: {
              ...prev.user,
              blocked,
              blockedAt: blocked ? Date.now() : null,
              blockedReason: blocked ? blockedReason : null,
            },
          }
        : prev
    );
  };

  const toggleUserAccess = async (
    user: AdminUserSummary,
    blocked: boolean,
    reason?: string
  ) => {
    if (user.uid === currentUser?.uid) {
      setActionMessage({ type: 'error', text: t('admin.block.cannotBlockSelf') });
      return;
    }
    if (blocked && isClientAdminCandidate(user.uid, user.email)) {
      setActionMessage({ type: 'error', text: t('admin.block.cannotBlockAdmin') });
      return;
    }

    const isMultiaccounts = reason === USER_BLOCK_REASONS.MULTIACCOUNTS;
    const confirmKey = blocked
      ? isMultiaccounts
        ? 'admin.block.confirmBlockMultiaccounts'
        : 'admin.block.confirmBlock'
      : 'admin.block.confirmUnblock';
    if (!window.confirm(t(confirmKey, { email: user.email }))) return;

    setBlockingUid(user.uid);
    setActionMessage(null);
    const res = await cloudFunctionsService.setUserAccessBlocked(user.uid, blocked, reason);
    setBlockingUid(null);

    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.block.failed'),
      });
      return;
    }

    patchUserBlocked(user.uid, blocked, blocked && reason ? reason : null);
    const successKey = blocked
      ? isMultiaccounts
        ? 'admin.block.successBlockMultiaccounts'
        : 'admin.block.successBlock'
      : 'admin.block.successUnblock';
    setActionMessage({
      type: 'success',
      text: t(successKey),
    });
  };

  const patchUserWithdrawalAccess = (
    uid: string,
    patch: {
      withdrawalsBlocked?: boolean;
      bypassNewAccountLock?: boolean;
      withdrawalsPayoutPaused?: boolean;
    }
  ) => {
    const now = Date.now();
    setUsers((prev) =>
      prev.map((u) =>
        u.uid === uid
          ? {
              ...u,
              ...(typeof patch.withdrawalsBlocked === 'boolean'
                ? {
                    withdrawalsBlocked: patch.withdrawalsBlocked,
                    withdrawalsBlockedAt: patch.withdrawalsBlocked ? now : null,
                  }
                : {}),
              ...(typeof patch.withdrawalsPayoutPaused === 'boolean'
                ? {
                    withdrawalsPayoutPaused: patch.withdrawalsPayoutPaused,
                    withdrawalsPayoutPausedAt: patch.withdrawalsPayoutPaused ? now : null,
                  }
                : {}),
              ...(typeof patch.bypassNewAccountLock === 'boolean'
                ? {
                    withdrawBypassNewAccountLock: patch.bypassNewAccountLock,
                    withdrawBypassNewAccountLockAt: patch.bypassNewAccountLock ? now : null,
                  }
                : {}),
            }
          : u
      )
    );
    setDetail((prev) =>
      prev && prev.user.uid === uid
        ? {
            ...prev,
            user: {
              ...prev.user,
              ...(typeof patch.withdrawalsBlocked === 'boolean'
                ? {
                    withdrawalsBlocked: patch.withdrawalsBlocked,
                    withdrawalsBlockedAt: patch.withdrawalsBlocked ? now : null,
                  }
                : {}),
              ...(typeof patch.withdrawalsPayoutPaused === 'boolean'
                ? {
                    withdrawalsPayoutPaused: patch.withdrawalsPayoutPaused,
                    withdrawalsPayoutPausedAt: patch.withdrawalsPayoutPaused ? now : null,
                  }
                : {}),
              ...(typeof patch.bypassNewAccountLock === 'boolean'
                ? {
                    withdrawBypassNewAccountLock: patch.bypassNewAccountLock,
                    withdrawBypassNewAccountLockAt: patch.bypassNewAccountLock ? now : null,
                  }
                : {}),
            },
          }
        : prev
    );
  };

  const updateWithdrawalAccess = async (
    user: AdminUserSummary,
    patch: {
      withdrawalsBlocked?: boolean;
      bypassNewAccountLock?: boolean;
      withdrawalsPayoutPaused?: boolean;
    }
  ) => {
    let confirmKey: string | null = null;
    if (patch.withdrawalsBlocked === true) confirmKey = 'admin.withdrawals.confirmBlock';
    if (patch.withdrawalsBlocked === false) confirmKey = 'admin.withdrawals.confirmUnblock';
    if (patch.withdrawalsPayoutPaused === true) confirmKey = 'admin.withdrawals.confirmPausePayout';
    if (patch.withdrawalsPayoutPaused === false) confirmKey = 'admin.withdrawals.confirmResumePayout';
    if (patch.bypassNewAccountLock === true) confirmKey = 'admin.withdrawals.confirmBypassOn';
    if (patch.bypassNewAccountLock === false) confirmKey = 'admin.withdrawals.confirmBypassOff';
    if (confirmKey && !window.confirm(t(confirmKey, { email: user.email }))) return;

    setWithdrawPolicyUid(user.uid);
    setActionMessage(null);
    const res = await cloudFunctionsService.setUserWithdrawalAccess(user.uid, patch);
    setWithdrawPolicyUid(null);

    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.errors.withdrawAccessFailed'),
      });
      return;
    }

    patchUserWithdrawalAccess(user.uid, patch);

    let successText = t('admin.withdrawals.successUpdated');
    if (patch.withdrawalsBlocked === true) successText = t('admin.withdrawals.successBlock');
    if (patch.withdrawalsBlocked === false) successText = t('admin.withdrawals.successUnblock');
    if (patch.withdrawalsPayoutPaused === true) successText = t('admin.withdrawals.successPausePayout');
    if (patch.withdrawalsPayoutPaused === false) successText = t('admin.withdrawals.successResumePayout');
    if (patch.bypassNewAccountLock === true) successText = t('admin.withdrawals.successBypassOn');
    if (patch.bypassNewAccountLock === false) successText = t('admin.withdrawals.successBypassOff');

    setActionMessage({ type: 'success', text: successText });
  };

  const patchUserMcmTransferAccess = (uid: string, bypassAgeLock: boolean) => {
    const now = Date.now();
    setUsers((prev) =>
      prev.map((u) =>
        u.uid === uid
          ? {
              ...u,
              mcmTransferBypassAgeLock: bypassAgeLock,
              mcmTransferBypassAgeLockAt: bypassAgeLock ? now : null,
            }
          : u
      )
    );
    setDetail((prev) =>
      prev && prev.user.uid === uid
        ? {
            ...prev,
            user: {
              ...prev.user,
              mcmTransferBypassAgeLock: bypassAgeLock,
              mcmTransferBypassAgeLockAt: bypassAgeLock ? now : null,
            },
          }
        : prev
    );
  };

  const updateMcmTransferAccess = async (user: AdminUserSummary, bypassAgeLock: boolean) => {
    const confirmKey = bypassAgeLock
      ? 'admin.mcmTransfer.confirmBypassOn'
      : 'admin.mcmTransfer.confirmBypassOff';
    if (!window.confirm(t(confirmKey, { email: user.email }))) return;

    setMcmTransferPolicyUid(user.uid);
    setActionMessage(null);
    const res = await cloudFunctionsService.setUserMcmTransferAccess(user.uid, bypassAgeLock);
    setMcmTransferPolicyUid(null);

    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.mcmTransfer.errors.updateFailed'),
      });
      return;
    }

    patchUserMcmTransferAccess(user.uid, bypassAgeLock);
    setActionMessage({
      type: 'success',
      text: bypassAgeLock
        ? t('admin.mcmTransfer.successBypassOn')
        : t('admin.mcmTransfer.successBypassOff'),
    });
  };

  if (checking) {
    return <SimpleLoadingScreen message={t('admin.loading')} />;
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
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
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

      <AdminDataDownloadBar
        visible={downloading}
        progress={downloadProgress}
        label={downloadLabel}
      />

      <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <div className="flex flex-col gap-4 sm:gap-6 max-w-7xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-6 min-h-full">
        {aggregates?.custody && (
          <div className="shrink-0">
            <CustodyAlertBanner
              custody={aggregates.custody}
              onRefresh={() => void refreshCustody()}
              refreshing={custodyRefreshing}
            />
          </div>
        )}

        {aggregates?.payoutAutomation && !aggregates.payoutAutomation.configured && (
          <div className="shrink-0">
            <PayoutAutomationBanner diagnostics={aggregates.payoutAutomation} t={t} />
          </div>
        )}

        {aggregates && (
          <div className="shrink-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard label={t('admin.stats.totalUsers')} value={String(aggregates.totalUsers)} />
            <StatCard
              label={t('admin.stats.totalMcm')}
              value={formatMcm(aggregates.totalMcmInCirculation)}
            />
            <StatCard
              label={t('admin.stats.totalDeposited')}
              value={formatMcm(aggregates.totalDepositedMcm ?? 0)}
            />
            <StatCard
              label={t('admin.stats.activeMachines')}
              value={String(aggregates.activeMachines)}
            />
            <StatCard
              label={t('admin.stats.totalNetDaily')}
              value={formatNetDailyPerDay(aggregates.totalNetDailyProduction)}
              hint={netDailyBreakdown(
                aggregates.totalDailyProduction,
                aggregates.totalDailyEnergyCost,
                aggregates.totalNetDailyProduction
              )}
            />
          </div>
        )}
        {downloading && !aggregates && (
          <div className="shrink-0 text-xs text-slate-500">{t('admin.loadingStats')}</div>
        )}

        <div className="shrink-0 flex flex-wrap gap-3 items-center">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setSearch(searchInput.trim());
              }
            }}
            placeholder={t('admin.searchPlaceholder')}
            className="flex-1 min-w-[200px] px-4 py-2 rounded-xl bg-mcm-surface border border-cyan-500/20 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/50"
          />
          <Button
            size="sm"
            loading={searching}
            disabled={downloading || searching}
            onClick={() => {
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

        <div className="md:hidden flex flex-col gap-3">
          {loading && users.length === 0 && (
            <p className="text-sm text-slate-500 text-center py-6">
              {searching ? t('admin.searchingUsers') : t('admin.loadingUsers')}
            </p>
          )}
          {!loading &&
            displayedUsers.map((u) => (
              <button
                key={u.uid}
                type="button"
                onClick={() => void openDetail(u.uid)}
                className="w-full text-left rounded-xl border border-cyan-500/15 bg-mcm-surface/60 p-4 space-y-2 active:bg-cyan-500/5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-100 truncate">{u.nickname ?? u.email}</p>
                    <p className="text-xs text-slate-500 truncate">{u.email}</p>
                  </div>
                  <AccessBadge blocked={u.blocked} blockedReason={u.blockedReason} t={t} />
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  <span className="text-slate-500">{t('admin.table.balance')}</span>
                  <span className="text-right font-mono text-mcm-green">{formatMcm(u.balance)}</span>
                  <span className="text-slate-500">{t('admin.table.totalDeposited')}</span>
                  <span className="text-right font-mono text-amber-300/90">
                    {formatMcm(u.totalDepositedMcm)}
                  </span>
                  <span className="text-slate-500">{t('admin.table.netDaily')}</span>
                  <span className="text-right font-mono text-emerald-300">
                    {formatNetDailyPerDay(u.netDailyProduction)}
                  </span>
                  <span className="text-slate-500">{t('admin.table.referralCount')}</span>
                  <span className="text-right font-mono">{u.referralCount ?? 0}</span>
                </div>
              </button>
            ))}
          {!loading && displayedUsers.length === 0 && (
            <p className="text-sm text-slate-500 text-center py-6">{t('admin.noUsers')}</p>
          )}
        </div>

        <div className="hidden md:flex flex-col rounded-2xl border border-cyan-500/15 bg-mcm-surface/60 overflow-hidden min-h-[14rem] max-h-[min(70vh,36rem)]">
          <div className="flex-1 min-h-0 overflow-auto overscroll-contain -mx-px">
            <table className="w-full min-w-[1100px] text-sm border-separate border-spacing-0">
              <thead>
                <tr className="border-b border-cyan-500/10 text-left text-slate-400">
                  <SortableTh
                    columnKey="email"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    disabled={downloading}
                  >
                    {t('admin.table.email')}
                  </SortableTh>
                  <th className="sticky top-0 z-10 bg-mcm-surface px-4 py-3 font-medium shadow-[0_1px_0_rgba(34,211,238,0.1)]">
                    {t('admin.table.nickname')}
                  </th>
                  <SortableTh
                    columnKey="balance"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    disabled={downloading}
                    align="right"
                    className="text-right"
                  >
                    {t('admin.table.balance')}
                  </SortableTh>
                  <SortableTh
                    columnKey="totalDepositedMcm"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    disabled={downloading}
                    align="right"
                    className="text-right"
                  >
                    {t('admin.table.totalDeposited')}
                  </SortableTh>
                  <SortableTh
                    columnKey="dailyProduction"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    disabled={downloading}
                    align="right"
                    className="text-right"
                  >
                    {t('admin.table.grossDaily')}
                    <span className="block text-[10px] font-normal text-slate-500 normal-case">
                      {t('admin.table.grossDailyHint')}
                    </span>
                  </SortableTh>
                  <SortableTh
                    columnKey="netDailyProduction"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    disabled={downloading}
                    align="right"
                    className="text-right"
                  >
                    {t('admin.table.netDaily')}
                    <span className="block text-[10px] font-normal text-slate-500 normal-case">
                      {t('admin.table.netDailyHint')}
                    </span>
                  </SortableTh>
                  <SortableTh
                    columnKey="machineCount"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    disabled={downloading}
                    align="right"
                    className="text-right"
                  >
                    {t('admin.table.machines')}
                  </SortableTh>
                  <SortableTh
                    columnKey="referralCount"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    disabled={downloading}
                    align="right"
                    className="text-right"
                  >
                    {t('admin.table.referralCount')}
                  </SortableTh>
                  <SortableTh
                    columnKey="referralProductionMcm"
                    activeSortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    disabled={downloading}
                    align="right"
                    className="text-right"
                  >
                    {t('admin.table.referralProduction')}
                    <span className="block text-[10px] font-normal text-slate-500 normal-case">
                      {t('admin.table.referralProductionHint')}
                    </span>
                  </SortableTh>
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
                {displayedUsers.map((u) => (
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
                    <td className="px-4 py-3 text-right font-mono text-amber-300/90">
                      {formatMcm(u.totalDepositedMcm)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-cyan-300/90">
                      {formatNetDailyPerDay(u.dailyProduction)}
                    </td>
                    <td
                      className="px-4 py-3 text-right"
                      title={netDailyBreakdown(
                        u.dailyProduction,
                        u.dailyEnergyCost,
                        u.netDailyProduction
                      )}
                    >
                      <div
                        className={`font-mono ${
                          u.netDailyProduction >= 0 ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {formatNetDailyPerDay(u.netDailyProduction)}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        − {formatMcm(u.dailyEnergyCost)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">{u.machineCount}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-200">
                      {u.referralCount ?? 0}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-violet-300/90">
                      {formatMcm(u.referralProductionMcm ?? 0)}
                    </td>
                    <td className="px-4 py-3">
                      <MetaBotBadge running={u.metaBot.running} active={u.metaBot.active} t={t} />
                    </td>
                    <td className="px-4 py-3">
                      <AccessBadge
                        blocked={u.blocked}
                        blockedReason={u.blockedReason}
                        t={t}
                      />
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
                          variant="secondary"
                          size="sm"
                          loading={adjustingCouponsUid === u.uid}
                          disabled={adjustingCouponsUid === u.uid}
                          onClick={(e) => openCouponsModal(u, e)}
                        >
                          {t('admin.coupons.button')}
                        </Button>
                        {u.blocked ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={blockingUid === u.uid}
                            disabled={blockingUid === u.uid || u.uid === currentUser?.uid}
                            onClick={(e) => {
                              e?.stopPropagation();
                              void toggleUserAccess(u, false);
                            }}
                          >
                            {t('admin.block.unblock')}
                          </Button>
                        ) : (
                          <>
                            <Button
                              variant="danger"
                              size="sm"
                              loading={blockingUid === u.uid}
                              disabled={blockingUid === u.uid || u.uid === currentUser?.uid}
                              onClick={(e) => {
                                e?.stopPropagation();
                                void toggleUserAccess(u, true, USER_BLOCK_REASONS.MULTIACCOUNTS);
                              }}
                            >
                              {t('admin.block.blockMultiaccounts')}
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              loading={blockingUid === u.uid}
                              disabled={blockingUid === u.uid || u.uid === currentUser?.uid}
                              onClick={(e) => {
                                e?.stopPropagation();
                                void toggleUserAccess(u, true);
                              }}
                            >
                              {t('admin.block.block')}
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && displayedUsers.length === 0 && (
                  <tr>
                    <td colSpan={13} className="px-4 py-8 text-center text-slate-500">
                      {t('admin.noUsers')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {loading && (
            <div className="shrink-0 px-4 py-6 text-center text-slate-500">
              {searching ? t('admin.searchingUsers') : t('admin.loadingUsers')}
            </div>
          )}
        </div>

        <AdminDeferredPanels ready={!downloading && !loading}>
          <WithdrawalsHistoryAdminPanel onOpenUser={(uid) => void openDetail(uid)} />

          <LiquidityWithdrawalsPanel onOpenUser={(uid) => void openDetail(uid)} />

          <MachineTransferRequestsPanel onOpenUser={(uid) => void openDetail(uid)} />

          <NaturalDisastersAdminPanel />

          <DuplicateWithdrawalWalletsPanel onOpenUser={(uid) => void openDetail(uid)} />

          <SimPlayersPanel />

          <CreatorApplicationsPanel />

          <ReferralFirstPurchasePromoPanel />

          <BugReportsPanel />
        </AdminDeferredPanels>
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

            {detailError && !detailLoading && (
              <div className="p-8 text-center space-y-3">
                <p className="text-red-300 text-sm">{detailError}</p>
                <p className="font-mono text-xs text-slate-500 break-all">{selectedUid}</p>
              </div>
            )}

            {detail && !detailLoading && (
              <div className="p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <AccessBadge
                    blocked={detail.user.blocked}
                    blockedReason={detail.user.blockedReason}
                    t={t}
                    large
                  />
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
                      variant="secondary"
                      size="sm"
                      loading={adjustingCouponsUid === detail.user.uid}
                      disabled={adjustingCouponsUid === detail.user.uid}
                      onClick={() => openCouponsModal(detail.user)}
                    >
                      {t('admin.coupons.button')}
                    </Button>
                    {detail.user.blocked ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={blockingUid === detail.user.uid}
                        disabled={
                          blockingUid === detail.user.uid ||
                          detail.user.uid === currentUser?.uid
                        }
                        onClick={() => void toggleUserAccess(detail.user, false)}
                      >
                        {t('admin.block.unblock')}
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={blockingUid === detail.user.uid}
                          disabled={
                            blockingUid === detail.user.uid ||
                            detail.user.uid === currentUser?.uid
                          }
                          onClick={() =>
                            void toggleUserAccess(
                              detail.user,
                              true,
                              USER_BLOCK_REASONS.MULTIACCOUNTS
                            )
                          }
                        >
                          {t('admin.block.blockMultiaccounts')}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={blockingUid === detail.user.uid}
                          disabled={
                            blockingUid === detail.user.uid ||
                            detail.user.uid === currentUser?.uid
                          }
                          onClick={() => void toggleUserAccess(detail.user, true)}
                        >
                          {t('admin.block.block')}
                        </Button>
                      </>
                    )}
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
                    label={t('admin.detail.totalDeposited')}
                    value={formatMcm(detail.user.totalDepositedMcm)}
                  />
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
                  {detail.user.blocked && detail.user.blockedReason && (
                    <DetailRow
                      label={t('admin.detail.blockedReason')}
                      value={t(`admin.block.reason.${detail.user.blockedReason}`, {
                        defaultValue: detail.user.blockedReason,
                      })}
                    />
                  )}
                </section>

                <section className="rounded-xl border border-white/10 bg-slate-900/40 p-4 space-y-3">
                  <h3 className="font-display text-sm text-mcm-cyan">
                    {t('admin.referralMetrics.title')}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {t('admin.referralMetrics.subtitle')}
                  </p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <DetailRow
                      label={t('admin.referralMetrics.referralCount')}
                      value={String(
                        detail.referralMetrics?.referralCount ?? detail.user.referralCount ?? 0
                      )}
                    />
                    <DetailRow
                      label={t('admin.referralMetrics.qualifiedCount')}
                      value={String(detail.referralMetrics?.qualifiedReferralCount ?? 0)}
                      hint={t('admin.referralMetrics.qualifiedCountHint')}
                    />
                    <DetailRow
                      label={t('admin.referralMetrics.referredDepositTotal')}
                      value={formatMcm(detail.referralMetrics?.referredDepositTotalMcm ?? 0)}
                      hint={t('admin.referralMetrics.referredDepositTotalHint')}
                    />
                    <DetailRow
                      label={t('admin.referralMetrics.referralProduction')}
                      value={formatMcm(
                        detail.referralMetrics?.referralProductionMcm ??
                          detail.user.referralProductionMcm ??
                          0
                      )}
                      hint={t('admin.referralMetrics.referralProductionHint')}
                    />
                  </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-slate-900/40 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-display text-sm text-mcm-cyan">
                      {t('admin.withdrawals.title')}
                    </h3>
                    <WithdrawAccessBadge user={detail.user} t={t} />
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {t('admin.withdrawals.subtitle')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={detail.user.withdrawalsBlocked ? 'secondary' : 'danger'}
                      size="sm"
                      loading={withdrawPolicyUid === detail.user.uid}
                      disabled={withdrawPolicyUid === detail.user.uid}
                      onClick={() =>
                        void updateWithdrawalAccess(detail.user, {
                          withdrawalsBlocked: !detail.user.withdrawalsBlocked,
                        })
                      }
                    >
                      {detail.user.withdrawalsBlocked
                        ? t('admin.withdrawals.unblock')
                        : t('admin.withdrawals.block')}
                    </Button>
                    <Button
                      variant={detail.user.withdrawalsPayoutPaused ? 'secondary' : 'ghost'}
                      size="sm"
                      loading={withdrawPolicyUid === detail.user.uid}
                      disabled={withdrawPolicyUid === detail.user.uid}
                      onClick={() =>
                        void updateWithdrawalAccess(detail.user, {
                          withdrawalsPayoutPaused: !detail.user.withdrawalsPayoutPaused,
                        })
                      }
                    >
                      {detail.user.withdrawalsPayoutPaused
                        ? t('admin.withdrawals.resumePayout')
                        : t('admin.withdrawals.pausePayout')}
                    </Button>
                    <Button
                      variant={detail.user.withdrawBypassNewAccountLock ? 'secondary' : 'primary'}
                      size="sm"
                      loading={withdrawPolicyUid === detail.user.uid}
                      disabled={withdrawPolicyUid === detail.user.uid}
                      onClick={() =>
                        void updateWithdrawalAccess(detail.user, {
                          bypassNewAccountLock: !detail.user.withdrawBypassNewAccountLock,
                        })
                      }
                    >
                      {detail.user.withdrawBypassNewAccountLock
                        ? t('admin.withdrawals.revokeBypass')
                        : t('admin.withdrawals.enableBypass')}
                    </Button>
                  </div>
                  {detail.user.withdrawBypassNewAccountLock &&
                    detail.user.withdrawBypassNewAccountLockAt != null && (
                      <p className="text-[11px] text-emerald-400/80">
                        {t('admin.withdrawals.bypassSince', {
                          date: formatDate(detail.user.withdrawBypassNewAccountLockAt),
                        })}
                      </p>
                    )}
                  {detail.user.withdrawalsBlocked && detail.user.withdrawalsBlockedAt != null && (
                    <p className="text-[11px] text-rose-400/80">
                      {t('admin.withdrawals.blockedSince', {
                        date: formatDate(detail.user.withdrawalsBlockedAt),
                      })}
                    </p>
                  )}
                  {detail.user.withdrawalsPayoutPaused &&
                    detail.user.withdrawalsPayoutPausedAt != null && (
                      <p className="text-[11px] text-amber-400/80">
                        {t('admin.withdrawals.payoutPausedSince', {
                          date: formatDate(detail.user.withdrawalsPayoutPausedAt),
                        })}
                      </p>
                    )}
                </section>

                <AdminUserWithdrawSecuritySection
                  user={detail.user}
                  recentWithdrawals={detail.recentWithdrawals}
                  sharedAccounts={detail.sharedWithdrawalWalletAccounts ?? []}
                  onUserUpdated={(patch) => {
                    setDetail((prev) =>
                      prev && prev.user.uid === detail.user.uid
                        ? { ...prev, user: { ...prev.user, ...patch } }
                        : prev
                    );
                  }}
                  onOpenUser={(uid) => void openDetail(uid)}
                />

                <section className="rounded-xl border border-orange-500/20 bg-orange-950/20 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-display text-sm text-orange-300">
                      {t('admin.mcmTransfer.title')}
                    </h3>
                    {detail.user.mcmTransferBypassAgeLock ? (
                      <span className="text-[11px] rounded-full border border-orange-500/30 px-2 py-0.5 text-orange-200">
                        {t('admin.mcmTransfer.statusBypass')}
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500">
                        {t('admin.mcmTransfer.statusLocked')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {t('admin.mcmTransfer.subtitle')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={detail.user.mcmTransferBypassAgeLock ? 'secondary' : 'primary'}
                      size="sm"
                      loading={mcmTransferPolicyUid === detail.user.uid}
                      disabled={mcmTransferPolicyUid === detail.user.uid}
                      onClick={() =>
                        void updateMcmTransferAccess(detail.user, !detail.user.mcmTransferBypassAgeLock)
                      }
                    >
                      {detail.user.mcmTransferBypassAgeLock
                        ? t('admin.mcmTransfer.revokeBypass')
                        : t('admin.mcmTransfer.enableBypass')}
                    </Button>
                  </div>
                  {detail.user.mcmTransferBypassAgeLock &&
                    detail.user.mcmTransferBypassAgeLockAt != null && (
                      <p className="text-[11px] text-orange-200/80">
                        {t('admin.mcmTransfer.bypassSince', {
                          date: formatDate(detail.user.mcmTransferBypassAgeLockAt),
                        })}
                      </p>
                    )}
                </section>

                <section className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4 space-y-3">
                  <h3 className="font-display text-sm text-violet-300">
                    {t('admin.telegramSim.title')}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {t('admin.telegramSim.subtitle')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={telegramSimUid === detail.user.uid}
                      disabled={telegramSimUid === detail.user.uid}
                      onClick={() => void simulateTelegramDeposit(detail.user)}
                    >
                      {t('admin.telegramSim.deposit')}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={telegramSimUid === detail.user.uid}
                      disabled={telegramSimUid === detail.user.uid}
                      onClick={() => void simulateTelegramWithdrawal(detail.user)}
                    >
                      {t('admin.telegramSim.withdraw')}
                    </Button>
                  </div>
                </section>

                {detail.farm && (
                  <section>
                    <h3 className="font-display text-sm text-mcm-purple mb-3">
                      {t('admin.detail.farm')}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
                      <MiniStat label={t('admin.detail.totalMachines')} value={detail.farm.stats.machineCount} />
                      <MiniStat label={t('admin.detail.mining')} value={detail.farm.stats.mining} />
                      <MiniStat label={t('admin.detail.active')} value={detail.farm.stats.active} />
                      <MiniStat label={t('admin.detail.offline')} value={detail.farm.stats.offline} />
                      <MiniStat label={t('admin.detail.broken')} value={detail.farm.stats.broken} />
                    </div>
                    <div className="grid grid-cols-2 gap-2 mb-4 text-sm">
                      <DetailRow
                        label={t('admin.detail.production')}
                        value={formatNetDailyPerDay(detail.farm.totalProduction)}
                      />
                      <DetailRow
                        label={t('admin.detail.energy')}
                        value={formatNetDailyPerDay(detail.farm.totalEnergyCost)}
                      />
                      <DetailRow
                        label={t('admin.detail.netDaily')}
                        value={formatNetDailyPerDay(detail.farm.netDailyProduction)}
                      />
                      <DetailRow
                        label={t('admin.detail.netDailyFormula')}
                        value={`${formatMcm(detail.farm.totalProduction)} − ${formatMcm(detail.farm.totalEnergyCost)}`}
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
            <div className="flex gap-1 mb-4 p-1 rounded-lg bg-black/40 border border-cyan-500/15">
              <button
                type="button"
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  balanceEditMode === 'add'
                    ? 'bg-cyan-500/20 text-mcm-cyan'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                onClick={() => {
                  setBalanceEditMode('add');
                  setRechargeAmount('');
                }}
              >
                {t('admin.recharge.modeAdd')}
              </button>
              <button
                type="button"
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  balanceEditMode === 'set'
                    ? 'bg-cyan-500/20 text-mcm-cyan'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                onClick={() => {
                  setBalanceEditMode('set');
                  setRechargeAmount(String(rechargeTarget.balance));
                }}
              >
                {t('admin.recharge.modeSet')}
              </button>
            </div>
            <label className="block text-xs text-slate-400 mb-1">
              {balanceEditMode === 'add' ? t('admin.recharge.amount') : t('admin.recharge.amountSet')}
            </label>
            <input
              type="number"
              min={balanceEditMode === 'add' ? 0.01 : 0}
              max={balanceEditMode === 'add' ? 1000000 : 10000000}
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
                onClick={() => void submitBalanceEdit()}
              >
                {balanceEditMode === 'add' ? t('admin.recharge.submit') : t('admin.recharge.submitSet')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {couponTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={closeCouponsModal}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-cyan-500/25 bg-mcm-surface p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg text-mcm-cyan mb-1">{t('admin.coupons.title')}</h2>
            <p className="text-sm text-slate-400 mb-4 truncate">{couponTarget.email}</p>
            <p className="text-xs text-slate-500 mb-4">
              {t('admin.coupons.currentCoupons', {
                count: couponTarget.coupons ?? 0,
              })}
            </p>
            <div className="flex gap-1 mb-4 p-1 rounded-lg bg-black/40 border border-cyan-500/15">
              <button
                type="button"
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  couponEditMode === 'add'
                    ? 'bg-cyan-500/20 text-mcm-cyan'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                onClick={() => {
                  setCouponEditMode('add');
                  setCouponAmount('');
                }}
              >
                {t('admin.coupons.modeAdd')}
              </button>
              <button
                type="button"
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  couponEditMode === 'set'
                    ? 'bg-cyan-500/20 text-mcm-cyan'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                onClick={() => {
                  setCouponEditMode('set');
                  setCouponAmount(String(couponTarget.coupons ?? 0));
                }}
              >
                {t('admin.coupons.modeSet')}
              </button>
            </div>
            <label className="block text-xs text-slate-400 mb-1">
              {couponEditMode === 'add' ? t('admin.coupons.amount') : t('admin.coupons.amountSet')}
            </label>
            <input
              type="number"
              min={couponEditMode === 'add' ? 1 : 0}
              max={couponEditMode === 'add' ? 1000 : 10000}
              step={1}
              value={couponAmount}
              onChange={(e) => setCouponAmount(e.target.value)}
              className="w-full rounded-lg border border-cyan-500/20 bg-black/40 px-3 py-2 text-amber-300 font-mono mb-3 focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
              autoFocus
            />
            <label className="block text-xs text-slate-400 mb-1">{t('admin.coupons.note')}</label>
            <input
              type="text"
              maxLength={200}
              value={couponNote}
              onChange={(e) => setCouponNote(e.target.value)}
              className="w-full rounded-lg border border-cyan-500/20 bg-black/40 px-3 py-2 text-slate-200 mb-4 focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
            />
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={closeCouponsModal}>
                {t('admin.coupons.cancel')}
              </Button>
              <Button
                size="sm"
                loading={adjustingCouponsUid === couponTarget.uid}
                disabled={adjustingCouponsUid === couponTarget.uid}
                onClick={() => void submitCouponEdit()}
              >
                {couponEditMode === 'add' ? t('admin.coupons.submit') : t('admin.coupons.submitSet')}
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
    return `error:${custody.errorKey ?? 'generic'}:${custody.error}`;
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

function PayoutAutomationBanner({
  diagnostics,
  t,
}: {
  diagnostics: NonNullable<AdminAggregates['payoutAutomation']>;
  t: (key: string) => string;
}) {
  const missing: string[] = [];
  if (!diagnostics.secretKey) missing.push(t('admin.payoutAutomation.secretKey'));

  return (
    <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-5 py-4">
      <div className="font-display text-rose-200">{t('admin.payoutAutomation.title')}</div>
      <p className="text-sm text-rose-100/80 mt-2">{t('admin.payoutAutomation.body')}</p>
      {missing.length > 0 && (
        <ul className="list-disc list-inside text-sm text-rose-100/70 mt-2 space-y-1">
          {missing.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      <p className="text-xs text-rose-200/60 mt-3">{t('admin.payoutAutomation.hint')}</p>
    </div>
  );
}

function CustodyAlertBanner({
  custody,
  onRefresh,
  refreshing = false,
}: {
  custody: AdminCustodyAlert;
  onRefresh?: () => void;
  refreshing?: boolean;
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

  if (custody.error) {
    return (
      <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="font-display text-amber-200 min-w-0">{t('admin.custody.title')}</div>
          <div className="flex items-center gap-2 shrink-0">
            {onRefresh && (
              <Button variant="ghost" size="sm" loading={refreshing} onClick={onRefresh}>
                {t('admin.custody.refresh')}
              </Button>
            )}
            <CustodyAlertDismissButton onDismiss={dismiss} />
          </div>
        </div>
        <p className="text-sm text-amber-100/80 mt-1">{custody.error}</p>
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
            {t('admin.custody.provider')}
          </span>
          {onRefresh && (
            <Button variant="ghost" size="sm" loading={refreshing} onClick={onRefresh}>
              {t('admin.custody.refresh')}
            </Button>
          )}
          <CustodyAlertDismissButton onDismiss={dismiss} />
        </div>
      </div>

      <p className="text-[10px] text-slate-500 mt-2">
        {t('admin.custody.lastUpdated', { time: formatDate(custody.fetchedAt) })}
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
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

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div
      className="rounded-2xl border border-cyan-500/15 bg-mcm-surface/60 px-5 py-4"
      title={hint}
    >
      <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">{label}</div>
      <div className="font-display text-xl text-mcm-cyan">{value}</div>
      {hint && (
        <div className="text-[10px] text-slate-500 font-mono mt-1 truncate" title={hint}>
          {hint}
        </div>
      )}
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
  hint,
}: {
  label: string;
  value: string;
  mono?: boolean;
  hint?: string;
}) {
  return (
    <div>
      <div className="text-[10px] text-slate-500 uppercase mb-0.5">{label}</div>
      <div className={mono ? 'font-mono text-xs break-all' : ''}>{value}</div>
      {hint ? <div className="text-[10px] text-slate-600 mt-0.5">{hint}</div> : null}
    </div>
  );
}

function AccessBadge({
  blocked,
  blockedReason,
  t,
  large,
}: {
  blocked: boolean;
  blockedReason?: string | null;
  t: (key: string, options?: { defaultValue?: string }) => string;
  large?: boolean;
}) {
  const label = blocked
    ? blockedReason === USER_BLOCK_REASONS.MULTIACCOUNTS
      ? t('admin.access.blockedMultiaccounts')
      : t('admin.access.blocked')
    : t('admin.access.active');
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

function WithdrawAccessBadge({
  user,
  t,
}: {
  user: AdminUserSummary;
  t: (key: string, opts?: Record<string, unknown>) => string;
}) {
  let label = t('admin.withdrawals.statusAllowed');
  let color = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';

  if (user.withdrawalsBlocked) {
    label = t('admin.withdrawals.statusBlocked');
    color = 'bg-rose-500/20 text-rose-300 border-rose-500/30';
  } else if (user.withdrawalsPayoutPaused) {
    label = t('admin.withdrawals.statusPayoutPaused');
    color = 'bg-amber-500/20 text-amber-300 border-amber-500/30';
  } else if (user.withdrawBypassNewAccountLock) {
    label = t('admin.withdrawals.statusBypass');
    color = 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30';
  }

  return (
    <span className={`inline-block rounded-md border px-2 py-0.5 text-xs ${color}`}>{label}</span>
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
