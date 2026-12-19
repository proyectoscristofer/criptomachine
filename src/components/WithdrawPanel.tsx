import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from './Card';
import { Button } from './Button';
import { cloudFunctionsService } from '../services/cloudFunctionsService';
import { useToast } from '../context/ToastContext';
import { useSound } from '../context/SoundContext';
import {
  MIN_WITHDRAW_MCM,
  WITHDRAW_FEE_RATE,
  WITHDRAW_PROCESSING_MS,
  WITHDRAW_MAX_PER_WINDOW,
  WITHDRAW_WINDOW_DAYS,
  calcWithdrawFee,
  calcWithdrawNet,
  formatProcessingDelay,
  getWithdrawLockStatus,
  getWithdrawRateLimitStatus,
  isWithdrawalActive,
  isWithdrawalSettled,
  resolveWithdrawEligibility,
} from '../config/withdrawals';
import { translateServerMessage } from '../utils/translateServerMessage';
import {
  isWithdrawalNetworkId,
  validateWithdrawalAddress,
} from '../config/withdrawalPayout';
import {
  WithdrawConfirmModal,
  type WithdrawConfirmDetails,
  type WithdrawConfirmPhase,
} from './WithdrawConfirmModal';
import type { Withdrawal } from '../types';

const WITHDRAW_PRESETS = [MIN_WITHDRAW_MCM, 50, 100, 500] as const;

const inputClass =
  'flex-1 rounded-xl bg-slate-900/45 backdrop-blur-sm border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-rose-500/40';

function parseAmount(raw: string): number | null {
  const amount = parseFloat(raw.replace(',', '.').trim());
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return amount;
}

function formatWithdrawDate(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatUnlockDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

interface WithdrawPanelProps {
  balance: number;
  withdrawalHistory: Withdrawal[];
  withdrawalNetwork?: string;
  withdrawalAddress?: string;
  accountCreatedAt?: number;
  withdrawalsBlocked?: boolean;
  withdrawBypassNewAccountLock?: boolean;
  hasWithdrawPin?: boolean;
  devMode?: boolean;
}

export const WithdrawPanel: React.FC<WithdrawPanelProps> = ({
  balance,
  withdrawalHistory,
  withdrawalNetwork,
  withdrawalAddress,
  accountCreatedAt,
  withdrawalsBlocked = false,
  withdrawBypassNewAccountLock = false,
  hasWithdrawPin = false,
  devMode = false,
}) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [customWithdraw, setCustomWithdraw] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmPhase, setConfirmPhase] = useState<WithdrawConfirmPhase>('review');
  const [confirmDetails, setConfirmDetails] = useState<WithdrawConfirmDetails | null>(null);
  const [pinServerError, setPinServerError] = useState<string | null>(null);
  const [pinReady, setPinReady] = useState(hasWithdrawPin);
  const { showToast } = useToast();
  const { play } = useSound();

  useEffect(() => {
    setPinReady(hasWithdrawPin);
  }, [hasWithdrawPin]);

  const withdrawEligibility = useMemo(() => {
    if (devMode) {
      return {
        allowed: true,
        lock: getWithdrawLockStatus(accountCreatedAt),
        bypassNewAccountLock: false,
        withdrawalsBlocked: false,
      };
    }
    return resolveWithdrawEligibility({
      createdAt: accountCreatedAt,
      withdrawalsBlocked,
      withdrawBypassNewAccountLock,
    });
  }, [accountCreatedAt, devMode, withdrawalsBlocked, withdrawBypassNewAccountLock]);

  const rateLimit = useMemo(
    () => getWithdrawRateLimitStatus(withdrawalHistory),
    [withdrawalHistory]
  );

  const withdrawDisabled =
    !withdrawEligibility.allowed || (!devMode && !rateLimit.allowed);
  const canWithdrawAmount = !withdrawDisabled && balance >= MIN_WITHDRAW_MCM;

  const statusLabel = (entry: Withdrawal): string => {
    if (isWithdrawalSettled(entry)) {
      return t('withdraw.statusCompleted');
    }
    if (entry.status === 'failed') return t('withdraw.statusFailed');
    if (entry.status === 'processing') {
      const remaining = entry.processAt - Date.now();
      if (remaining <= 0) return t('withdraw.statusSending');
      const mins = Math.ceil(remaining / 60_000);
      if (mins >= 60) return t('withdraw.statusScheduledHours', { hours: Math.ceil(mins / 60) });
      return t('withdraw.statusScheduledMins', { mins });
    }
    const remaining = entry.processAt - Date.now();
    if (remaining <= 0) return t('withdraw.statusProcessing');
    const mins = Math.ceil(remaining / 60_000);
    if (mins >= 60) return t('withdraw.statusPendingHours', { hours: Math.ceil(mins / 60) });
    return t('withdraw.statusPendingMins', { mins });
  };

  const previewAmount = useMemo(() => {
    const parsed = parseAmount(customWithdraw);
    if (parsed == null || parsed < MIN_WITHDRAW_MCM) return null;
    return {
      gross: parsed,
      fee: calcWithdrawFee(parsed),
      net: calcWithdrawNet(parsed),
    };
  }, [customWithdraw]);

  const hasActiveWithdrawals = useMemo(
    () => withdrawalHistory.some((entry) => isWithdrawalActive(entry)),
    [withdrawalHistory]
  );

  useEffect(() => {
    if (devMode || !hasActiveWithdrawals) return;
    const sync = () => {
      void cloudFunctionsService.syncWithdrawals();
    };
    sync();
    const timer = window.setInterval(sync, 30_000);
    return () => window.clearInterval(timer);
  }, [devMode, hasActiveWithdrawals]);

  const openWithdrawConfirm = (amount: number) => {
    if (withdrawDisabled) {
      if (withdrawEligibility.reason === 'withdrawals_blocked') {
        showToast(t('withdraw.withdrawalsBlockedToast'), 'error');
        return;
      }
      if (!devMode && !rateLimit.allowed) {
        showToast(
          t('withdraw.rateLimitToast', {
            limit: rateLimit.limit,
            days: rateLimit.windowDays,
            date: rateLimit.nextAvailableAt
              ? formatUnlockDate(rateLimit.nextAvailableAt)
              : '',
          }),
          'error'
        );
        return;
      }
      showToast(
        t('withdraw.newAccountLockToast', {
          days: withdrawEligibility.lock.daysRemaining,
          date: formatUnlockDate(withdrawEligibility.lock.unlockAt),
        }),
        'error'
      );
      return;
    }
    if (amount < MIN_WITHDRAW_MCM) {
      showToast(t('withdraw.minWithdraw', { min: MIN_WITHDRAW_MCM }), 'error');
      return;
    }
    if (balance < amount) {
      showToast(t('withdraw.insufficientBalance'), 'error');
      return;
    }

    const network = withdrawalNetwork?.trim();
    const address = withdrawalAddress?.trim();
    if (
      !network ||
      !address ||
      !isWithdrawalNetworkId(network) ||
      !validateWithdrawalAddress(network, address)
    ) {
      showToast(t('withdraw.noPayoutAddress'), 'error');
      return;
    }
    setConfirmDetails({
      amountMcm: amount,
      feeMcm: calcWithdrawFee(amount),
      netMcm: calcWithdrawNet(amount),
      network,
      address,
    });
    setPinServerError(null);
    setConfirmPhase('review');
    setConfirmOpen(true);
  };

  const executeWithdraw = async (
    amount: number,
    pin: string,
    opts?: { pinPhase: 'pinSetup' | 'pinEnter' }
  ) => {
    const pinPhase = opts?.pinPhase ?? (pinReady ? 'pinEnter' : 'pinSetup');
    setLoading(true);
    setPinServerError(null);
    try {
      const result = devMode
        ? await cloudFunctionsService.withdrawDevMcm(amount, pin)
        : await cloudFunctionsService.requestWithdrawal(amount, pin);
      if (result.success) {
        setPinReady(true);
        setConfirmPhase('processing');
        void play('claim');
        await new Promise((resolve) => window.setTimeout(resolve, 600));
        setConfirmPhase('success');
        setCustomWithdraw('');
        if (!devMode) void cloudFunctionsService.syncWithdrawals();
        window.setTimeout(() => {
          setConfirmOpen(false);
          setConfirmDetails(null);
          setConfirmPhase('review');
          setPinServerError(null);
        }, 4200);
      } else {
        setConfirmPhase(pinPhase);
        const msg = translateServerMessage(result.error || result.message);
        setPinServerError(msg);
        showToast(msg, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReview = () => {
    setPinServerError(null);
    setConfirmPhase(pinReady ? 'pinEnter' : 'pinSetup');
  };

  const handleSubmitPin = (pin: string) => {
    if (!confirmDetails) return;
    void executeWithdraw(confirmDetails.amountMcm, pin, { pinPhase: 'pinEnter' });
  };

  const handleSubmitPinSetup = (pin: string) => {
    if (!confirmDetails) return;
    void executeWithdraw(confirmDetails.amountMcm, pin, { pinPhase: 'pinSetup' });
  };

  const processingLabel = devMode
    ? t('withdraw.devDelay')
    : formatProcessingDelay(WITHDRAW_PROCESSING_MS);

  return (
    <Card glow="none" className={devMode ? 'border-rose-500/30 border-dashed' : 'border-rose-500/20'}>
      <div className="flex flex-col gap-4">
        <div>
          {devMode && (
            <p className="text-[10px] uppercase tracking-widest text-rose-500/80 font-display mb-1">
              {t('withdraw.devLabel')}
            </p>
          )}
          <h3 className="font-display font-bold text-white text-lg mb-1">{t('withdraw.title')}</h3>
          <p className="text-slate-500 text-sm leading-relaxed">
            {WITHDRAW_PROCESSING_MS > 0
              ? t('withdraw.body', {
                  min: MIN_WITHDRAW_MCM,
                  fee: WITHDRAW_FEE_RATE * 100,
                  delay: processingLabel,
                  limit: WITHDRAW_MAX_PER_WINDOW,
                  days: WITHDRAW_WINDOW_DAYS,
                })
              : t('withdraw.bodyImmediate', {
                  min: MIN_WITHDRAW_MCM,
                  fee: WITHDRAW_FEE_RATE * 100,
                  limit: WITHDRAW_MAX_PER_WINDOW,
                  days: WITHDRAW_WINDOW_DAYS,
                })}
          </p>
        </div>

        {withdrawDisabled && withdrawEligibility.reason === 'withdrawals_blocked' && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100/90">
            <p className="font-display font-semibold text-rose-200 mb-1">
              {t('withdraw.withdrawalsBlockedTitle')}
            </p>
            <p className="text-rose-100/80 leading-relaxed">{t('withdraw.withdrawalsBlockedBody')}</p>
          </div>
        )}

        {withdrawDisabled && withdrawEligibility.reason === 'new_account_lock' && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100/90">
            <p className="font-display font-semibold text-amber-200 mb-1">
              {t('withdraw.newAccountLockTitle')}
            </p>
            <p className="text-amber-100/80 leading-relaxed">
              {t('withdraw.newAccountLockBody', {
                days: withdrawEligibility.lock.daysRemaining,
                date: formatUnlockDate(withdrawEligibility.lock.unlockAt),
              })}
            </p>
          </div>
        )}

        {!devMode && withdrawEligibility.allowed && rateLimit.count >= rateLimit.limit && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100/90">
            <p className="font-display font-semibold text-amber-200 mb-1">
              {t('withdraw.rateLimitTitle')}
            </p>
            <p className="text-amber-100/80 leading-relaxed">
              {t('withdraw.rateLimitBody', {
                limit: rateLimit.limit,
                days: rateLimit.windowDays,
                date: rateLimit.nextAvailableAt
                  ? formatUnlockDate(rateLimit.nextAvailableAt)
                  : '',
              })}
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            inputMode="decimal"
            placeholder={t('withdraw.amountPlaceholder', { min: MIN_WITHDRAW_MCM })}
            value={customWithdraw}
            onChange={(e) => setCustomWithdraw(e.target.value)}
            disabled={withdrawDisabled}
            className={`${inputClass}${withdrawDisabled ? ' opacity-50 cursor-not-allowed' : ''}`}
          />
          <Button
            variant="secondary"
            size="sm"
            loading={loading}
            disabled={!canWithdrawAmount}
            onClick={() => {
              const amount = parseAmount(customWithdraw);
              if (amount == null) {
                showToast(t('withdraw.invalidAmount'), 'error');
                return;
              }
              openWithdrawConfirm(amount);
            }}
          >
            {t('withdraw.withdraw')}
          </Button>
        </div>

        {previewAmount && (
          <p className="text-xs text-slate-400 rounded-lg bg-slate-900/50 border border-white/5 px-3 py-2">
            {t('withdraw.preview', {
              net: previewAmount.net.toFixed(2),
              fee: previewAmount.fee.toFixed(2),
              gross: previewAmount.gross.toFixed(2),
            })}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {WITHDRAW_PRESETS.map((amount) => (
            <Button
              key={amount}
              variant="ghost"
              size="sm"
              loading={loading}
              disabled={!canWithdrawAmount || balance < amount}
              onClick={() => openWithdrawConfirm(amount)}
            >
              −{amount} MCM
            </Button>
          ))}
        </div>

        <WithdrawConfirmModal
          open={confirmOpen}
          details={confirmDetails}
          phase={confirmPhase}
          loading={loading}
          onClose={() => {
            if (loading || confirmPhase === 'processing' || confirmPhase === 'success') return;
            setConfirmOpen(false);
            setConfirmDetails(null);
            setConfirmPhase('review');
          }}
          onConfirmReview={handleConfirmReview}
          onSubmitPin={handleSubmitPin}
          onSubmitPinSetup={(pin) => void handleSubmitPinSetup(pin)}
          onBackFromPin={() => {
            setPinServerError(null);
            setConfirmPhase('review');
          }}
          pinServerError={pinServerError}
          onClearPinServerError={() => setPinServerError(null)}
        />

        <div className="border-t border-white/5 pt-4">
          <h4 className="font-display text-sm font-bold text-white mb-3 flex items-center gap-2">
            <span aria-hidden>📋</span> {t('withdraw.historyTitle')}
            {withdrawalHistory.length > 0 && (
              <span className="text-[10px] font-normal text-slate-500">
                ({withdrawalHistory.length})
              </span>
            )}
          </h4>
          {withdrawalHistory.length === 0 ? (
            <p className="text-slate-600 text-sm py-4 text-center rounded-xl bg-slate-900/40 border border-white/5">
              {t('withdraw.historyEmpty')}
            </p>
          ) : (
            <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {withdrawalHistory.map((entry) => {
                const active = isWithdrawalActive(entry);
                return (
                <li
                  key={entry.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm transition-colors duration-500 ${
                    active
                      ? 'border-rose-500/25 bg-slate-900/55'
                      : 'bg-slate-900/50 border-white/5'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono font-semibold text-rose-400">
                        −{entry.amountMcm.toFixed(2)} MCM
                      </span>
                      <span className="text-slate-600">→</span>
                      <span className="font-mono text-emerald-400/90 text-xs">
                        {entry.netMcm.toFixed(2)} {t('withdraw.net')}
                      </span>
                    </div>
                    <p className="text-slate-500 text-xs mt-0.5">
                      {t('withdraw.feeBalance', {
                        fee: entry.feeMcm.toFixed(2),
                        balance: entry.balanceAfter.toFixed(2),
                      })}
                    </p>
                    <p
                      className={`text-[10px] uppercase tracking-wide mt-1 ${
                        isWithdrawalSettled(entry)
                          ? 'text-emerald-500/80'
                          : entry.status === 'failed'
                            ? 'text-rose-500/80'
                            : active
                              ? 'text-rose-400/90 animate-pulse'
                              : 'text-amber-500/80'
                      }`}
                    >
                      {statusLabel(entry)}
                    </p>
                  </div>
                  <time
                    className="text-slate-500 text-xs font-mono shrink-0"
                    dateTime={new Date(entry.requestedAt).toISOString()}
                  >
                    {formatWithdrawDate(entry.requestedAt)}
                  </time>
                </li>
              );
              })}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
};
