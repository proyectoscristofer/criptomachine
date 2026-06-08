import React, { useMemo, useState } from 'react';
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
  calcWithdrawFee,
  calcWithdrawNet,
  formatProcessingDelay,
} from '../config/withdrawals';
import { translateServerMessage } from '../utils/translateServerMessage';
import type { Withdrawal } from '../types';

const WITHDRAW_PRESETS = [20, 50, 100, 500] as const;

const inputClass =
  'flex-1 rounded-xl bg-slate-900/80 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-rose-500/40';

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

interface WithdrawPanelProps {
  balance: number;
  withdrawalHistory: Withdrawal[];
  devMode?: boolean;
}

export const WithdrawPanel: React.FC<WithdrawPanelProps> = ({
  balance,
  withdrawalHistory,
  devMode = false,
}) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [customWithdraw, setCustomWithdraw] = useState('');
  const { showToast } = useToast();
  const { play } = useSound();

  const statusLabel = (entry: Withdrawal): string => {
    if (entry.status === 'completed') return t('withdraw.statusCompleted');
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

  const handleWithdraw = async (amount: number) => {
    if (amount < MIN_WITHDRAW_MCM) {
      showToast(t('withdraw.minWithdraw', { min: MIN_WITHDRAW_MCM }), 'error');
      return;
    }
    if (balance < amount) {
      showToast(t('withdraw.insufficientBalance'), 'error');
      return;
    }

    setLoading(true);
    try {
      const result = devMode
        ? await cloudFunctionsService.withdrawDevMcm(amount)
        : await cloudFunctionsService.requestWithdrawal(amount);
      if (result.success) void play('click');
      const msg = result.success ? result.message : result.error || result.message;
      showToast(translateServerMessage(msg), result.success ? 'success' : 'error');
      if (result.success) {
        setCustomWithdraw('');
        if (!devMode) void cloudFunctionsService.syncWithdrawals();
      }
    } finally {
      setLoading(false);
    }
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
            {t('withdraw.body', {
              min: MIN_WITHDRAW_MCM,
              fee: WITHDRAW_FEE_RATE * 100,
              delay: processingLabel,
            })}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            inputMode="decimal"
            placeholder={t('withdraw.amountPlaceholder', { min: MIN_WITHDRAW_MCM })}
            value={customWithdraw}
            onChange={(e) => setCustomWithdraw(e.target.value)}
            className={inputClass}
          />
          <Button
            variant="secondary"
            size="sm"
            loading={loading}
            disabled={balance < MIN_WITHDRAW_MCM}
            onClick={() => {
              const amount = parseAmount(customWithdraw);
              if (amount == null) {
                showToast(t('withdraw.invalidAmount'), 'error');
                return;
              }
              void handleWithdraw(amount);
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
              disabled={balance < amount}
              onClick={() => handleWithdraw(amount)}
            >
              −{amount} MCM
            </Button>
          ))}
        </div>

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
              {withdrawalHistory.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900/50 border border-white/5 px-3 py-2.5 text-sm"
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
                        entry.status === 'completed' ? 'text-emerald-500/80' : 'text-amber-500/80'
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
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
};
