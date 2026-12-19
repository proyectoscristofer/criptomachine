import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { cloudFunctionsService } from '../services/cloudFunctionsService';
import { useToast } from '../context/ToastContext';
import { translateServerMessage } from '../utils/translateServerMessage';
import { isLocalSession } from '../config/devMode';
import {
  getMcmTransferEligibility,
  MCM_TRANSFER_MAX_AMOUNT,
  MCM_TRANSFER_MIN_ACCOUNT_AGE_DAYS,
  MCM_TRANSFER_MIN_AMOUNT,
} from '../config/mcmTransfer';
import { isValidTransferRecipient } from '../config/machineTransfer';
import type { User } from '../types';

const inputClass =
  'w-full rounded-xl bg-slate-900/45 backdrop-blur-sm border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/40';

interface SendMcmPanelProps {
  userData: User | null;
}

function parseAmount(raw: string): number | null {
  const amount = parseFloat(raw.replace(',', '.').trim());
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return amount;
}

export const SendMcmPanel: React.FC<SendMcmPanelProps> = ({ userData }) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [sending, setSending] = useState(false);

  const balance = userData?.balance ?? 0;
  const eligibility = useMemo(() => {
    if (isLocalSession()) {
      return { allowed: true, unlockAt: userData?.createdAt ?? null, daysRemaining: 0 };
    }
    return getMcmTransferEligibility(userData?.createdAt, {
      bypassAgeLock: userData?.mcmTransferBypassAgeLock === true,
    });
  }, [userData?.createdAt, userData?.mcmTransferBypassAgeLock]);

  const unlockDate =
    eligibility.unlockAt != null
      ? new Date(eligibility.unlockAt).toLocaleDateString(undefined, {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '—';

  const parsedAmount = parseAmount(amount);
  const validRecipient = isValidTransferRecipient(recipient);
  const canSend =
    eligibility.allowed &&
    validRecipient &&
    parsedAmount != null &&
    parsedAmount >= MCM_TRANSFER_MIN_AMOUNT &&
    parsedAmount <= MCM_TRANSFER_MAX_AMOUNT &&
    parsedAmount <= balance &&
    !userData?.blocked;

  const handleSend = async () => {
    if (!canSend || parsedAmount == null) return;
    if (
      !window.confirm(
        t('bank.sendMcm.confirm', {
          amount: parsedAmount.toFixed(2),
          recipient: recipient.trim(),
        })
      )
    ) {
      return;
    }

    setSending(true);
    try {
      const result = await cloudFunctionsService.sendMcm(recipient.trim(), parsedAmount);
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
      if (result.success) {
        setRecipient('');
        setAmount('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="border-b border-white/5 pb-6 space-y-4">
      <div>
        <h3 className="font-display text-lg text-cyan-200">{t('bank.sendMcm.title')}</h3>
        <p className="text-xs text-slate-500 mt-1 leading-relaxed">{t('bank.sendMcm.subtitle', {
          days: MCM_TRANSFER_MIN_ACCOUNT_AGE_DAYS,
          min: MCM_TRANSFER_MIN_AMOUNT,
          max: MCM_TRANSFER_MAX_AMOUNT.toLocaleString(),
        })}</p>
      </div>

      {!eligibility.allowed && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 px-4 py-3 text-sm text-amber-200/90">
          <p className="font-medium">{t('bank.sendMcm.lockedTitle')}</p>
          <p className="text-xs mt-1 text-amber-100/80">
            {t('bank.sendMcm.lockedBody', {
              days: eligibility.daysRemaining,
              date: unlockDate,
            })}
          </p>
        </div>
      )}

      {userData?.blocked && (
        <div className="rounded-xl border border-rose-500/25 bg-rose-950/20 px-4 py-3 text-sm text-rose-200/90">
          {t('bank.sendMcm.blockedBody')}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <div className="space-y-1">
          <label className="text-xs text-slate-500">{t('bank.sendMcm.recipient')}</label>
          <input
            type="text"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder={t('bank.sendMcm.recipientPlaceholder')}
            className={inputClass}
            disabled={!eligibility.allowed || userData?.blocked === true}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-500">{t('bank.sendMcm.amount')}</label>
          <input
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={t('bank.sendMcm.amountPlaceholder', { min: MCM_TRANSFER_MIN_AMOUNT })}
            className={inputClass}
            disabled={!eligibility.allowed || userData?.blocked === true}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-slate-500">
          {t('bank.sendMcm.balanceHint', { balance: balance.toFixed(2) })}
        </p>
        <Button
          variant="primary"
          size="sm"
          loading={sending}
          disabled={!canSend || sending}
          onClick={() => void handleSend()}
        >
          {t('bank.sendMcm.submit')}
        </Button>
      </div>
    </section>
  );
};
