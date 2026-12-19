import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { cloudFunctionsService } from '../services/cloudFunctionsService';
import { useToast } from '../context/ToastContext';
import { useSound } from '../context/SoundContext';
import { translateServerMessage } from '../utils/translateServerMessage';
import { REFERRAL_PRODUCTION_SHARE_RATE } from '../config/referrals';
import { isLocalSession } from '../config/devMode';
import { subscribeDevGame } from '../dev/devGameStore';
import type { ReferralMemberSummary } from '../types';

const formatMcm = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

function useDaysRemaining(expiresAt: number): number {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 60_000);
    return () => window.clearInterval(id);
  }, [expiresAt]);
  const now = Date.now();
  if (now >= expiresAt) return 0;
  return Math.ceil((expiresAt - now) / (24 * 60 * 60 * 1000));
}

function ReferralCountdown({ expiresAt }: { expiresAt: number }) {
  const { t } = useTranslation();
  const days = useDaysRemaining(expiresAt);
  if (days <= 0) return null;
  return (
    <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-mono text-amber-200 tabular-nums">
      {t('shop.myReferralsDaysRemaining', { days })}
    </span>
  );
}

interface MyReferralsSectionProps {
  compact?: boolean;
  visible?: boolean;
  onVisitFarm?: (nickname: string) => void;
}

export const MyReferralsSection: React.FC<MyReferralsSectionProps> = ({
  compact = false,
  visible = true,
  onVisitFarm,
}) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { play } = useSound();
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [referrals, setReferrals] = useState<ReferralMemberSummary[]>([]);
  const [totalPendingMcm, setTotalPendingMcm] = useState(0);
  const [totalDailyShare, setTotalDailyShare] = useState(0);
  const devMode = isLocalSession();

  const loadReferrals = useCallback(async () => {
    setLoading(true);
    try {
      const result = await cloudFunctionsService.getMyReferrals();
      if (result.success && result.data) {
        setReferrals(result.data.referrals ?? []);
        setTotalPendingMcm(result.data.totalPendingMcm ?? 0);
        setTotalDailyShare(result.data.totalDailyShareEstimate ?? 0);
      } else if (!result.success) {
        showToast(translateServerMessage(result.error || result.message), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (visible) {
      void loadReferrals();
    }
  }, [visible, loadReferrals]);

  useEffect(() => {
    if (!devMode || !visible) return;
    const unsub = subscribeDevGame(() => {
      void loadReferrals();
    });
    return () => {
      unsub();
    };
  }, [devMode, visible, loadReferrals]);

  const handleClaim = async () => {
    setClaiming(true);
    try {
      const result = await cloudFunctionsService.claimReferralProductionEarnings();
      if (result.success) {
        void play('claim');
        await loadReferrals();
      }
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setClaiming(false);
    }
  };

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      const result = await cloudFunctionsService.simulateDevReferral();
      if (result.success && result.data) {
        setReferrals(result.data.referrals ?? []);
        setTotalPendingMcm(result.data.totalPendingMcm ?? 0);
        setTotalDailyShare(
          (result.data.referrals ?? []).reduce(
            (sum: number, r: ReferralMemberSummary) => sum + r.dailyShareEstimate,
            0
          )
        );
        void play('claim');
      }
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setSimulating(false);
    }
  };

  const sharePercent = Math.round(REFERRAL_PRODUCTION_SHARE_RATE * 100);
  const canClaimReward = totalPendingMcm > 0;

  return (
    <div
      className={`w-full border-t border-white/10 ${
        compact ? 'pt-3 mt-3 space-y-2' : 'pt-4 mt-4 space-y-3'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-display font-bold text-white">
            {t('shop.myReferralsTitle')}
          </p>
          {!compact && (
            <p className="text-xs text-slate-400 mt-0.5">{t('shop.myReferralsBody', { percent: sharePercent })}</p>
          )}
        </div>
        {referrals.length > 0 && (
          <Badge variant="neutral" className="shrink-0 text-[9px] sm:text-xs">
            {referrals.length}
            <span className="hidden sm:inline"> {t('shop.myReferralsCount')}</span>
          </Badge>
        )}
      </div>

      {compact && (
        <p className="text-[10px] sm:text-xs text-slate-500 leading-snug">
          {t('shop.myReferralsBody', { percent: sharePercent })}
        </p>
      )}

      {referrals.length > 0 && (
        <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-2.5 sm:p-4">
          <div className="flex flex-col gap-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-cyan-400/80 font-display font-bold">
                {t('shop.myReferralsRewardTitle')}
              </p>
              <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5 leading-snug">
                {t('shop.myReferralsRewardHint', { percent: sharePercent })}
              </p>
              <p className="text-lg sm:text-2xl font-mono font-bold text-cyan-300 tabular-nums mt-1.5">
                {formatMcm(totalPendingMcm)} <span className="text-xs sm:text-sm text-cyan-400/70">MCM</span>
              </p>
              {totalDailyShare > 0 && (
                <p className="text-[10px] text-slate-500 mt-1 break-words">
                  {t('shop.myReferralsTotalDaily', { amount: formatMcm(totalDailyShare) })}
                </p>
              )}
            </div>
            <Button
              variant="primary"
              size="sm"
              className="shrink-0 !py-2 !px-4 !text-xs sm:!text-sm w-full"
              loading={claiming}
              disabled={!canClaimReward || loading}
              onClick={handleClaim}
            >
              {t('shop.myReferralsClaimReward')}
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-[10px] sm:text-xs text-slate-500">{t('shop.myReferralsLoading')}</p>
      ) : referrals.length === 0 ? (
        <p className="text-[10px] sm:text-xs text-slate-500">{t('shop.myReferralsEmpty')}</p>
      ) : (
        <div className="mcm-referral-list-scroll">
          <ul className="mcm-referral-list space-y-2">
            {referrals.map((member) => (
              <li
                key={member.referredUid}
                className="mcm-referral-row flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between rounded-lg border border-white/5 bg-black/25 px-2.5 py-2 min-w-0 touch-pan-y"
              >
                <div className="min-w-0 flex-1 touch-pan-y">
                  {onVisitFarm && member.nickname && member.nickname !== '—' ? (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={() => onVisitFarm(member.nickname)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onVisitFarm(member.nickname);
                        }
                      }}
                      className="mcm-referral-row__link inline-block max-w-full text-xs font-display font-bold text-cyan-300 hover:text-cyan-200 truncate text-left underline-offset-2 hover:underline focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60 rounded touch-pan-y cursor-pointer"
                      title={t('shop.myReferralsVisitFarm', { nickname: member.nickname })}
                    >
                      {member.nickname}
                    </span>
                  ) : (
                    <p className="text-xs font-display font-bold text-white truncate">{member.nickname}</p>
                  )}
                  <p className="text-[10px] text-slate-500">
                    {member.pendingMcm > 0
                      ? t('shop.myReferralsPaused')
                      : member.active
                        ? t('shop.myReferralsDailyShare', {
                            amount: formatMcm(member.dailyShareEstimate),
                          })
                        : t('shop.myReferralsExpired')}
                  </p>
                  {member.active && member.expiresAt > Date.now() && (
                    <div className="mt-1">
                      <ReferralCountdown expiresAt={member.expiresAt} />
                    </div>
                  )}
                </div>
                <div className="flex items-baseline justify-between gap-2 sm:block sm:text-right shrink-0 w-full sm:w-auto">
                  <p className="text-xs font-mono text-cyan-300/90">
                    {formatMcm(member.pendingMcm)} MCM
                  </p>
                  {member.pendingMcm > 0 && (
                    <p className="text-[10px] text-slate-500">{t('shop.myReferralsPending')}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="!py-1.5 !text-xs w-full sm:w-auto"
          loading={loading}
          onClick={() => void loadReferrals()}
        >
          {t('shop.myReferralsRefresh')}
        </Button>
        {devMode && (
          <Button
            variant="ghost"
            size="sm"
            className="!py-1.5 !text-xs w-full sm:w-auto border border-amber-500/30 text-amber-300/90"
            loading={simulating}
            onClick={handleSimulate}
          >
            {t('shop.simulateReferral')}
          </Button>
        )}
      </div>
    </div>
  );
};
