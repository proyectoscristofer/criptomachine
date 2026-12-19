import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { ModalPortal } from './ui/ModalPortal';
import { useMobileModal } from '../hooks/useMobileModal';
import { CryptoNetworkIcon } from './icons/CryptoNetworkIcons';
import {
  WITHDRAWAL_NETWORKS,
  type WithdrawalNetworkId,
} from '../config/withdrawalPayout';
import { WithdrawProcessingStage, WithdrawSuccessStage } from './WithdrawAnimationStages';

export type WithdrawConfirmPhase =
  | 'review'
  | 'pinSetup'
  | 'pinEnter'
  | 'processing'
  | 'success';

export interface WithdrawConfirmDetails {
  amountMcm: number;
  feeMcm: number;
  netMcm: number;
  network: WithdrawalNetworkId;
  address: string;
}

interface WithdrawConfirmModalProps {
  open: boolean;
  details: WithdrawConfirmDetails | null;
  phase?: WithdrawConfirmPhase;
  loading?: boolean;
  onClose: () => void;
  onConfirmReview: () => void;
  onSubmitPin: (pin: string) => void;
  onSubmitPinSetup: (pin: string, confirmPin: string) => void;
  onBackFromPin: () => void;
  pinServerError?: string | null;
  onClearPinServerError?: () => void;
}

const pinInputClass =
  'w-full rounded-xl bg-slate-900/60 border border-white/10 px-4 py-3 text-center text-lg tracking-[0.45em] font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-rose-500/40';

function PinFields({
  mode,
  loading,
  serverError,
  onClearServerError,
  onSubmitPin,
  onSubmitPinSetup,
  onBack,
}: {
  mode: 'pinSetup' | 'pinEnter';
  loading: boolean;
  serverError?: string | null;
  onClearServerError?: () => void;
  onSubmitPin: (pin: string) => void;
  onSubmitPinSetup: (pin: string, confirmPin: string) => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setPin('');
    setConfirmPin('');
    setError('');
  }, [mode]);

  const handlePinChange = (value: string, setter: (v: string) => void) => {
    setter(value.replace(/\D/g, '').slice(0, 6));
    setError('');
    onClearServerError?.();
  };

  const displayError = error || serverError || null;

  const handleSubmit = () => {
    if (!/^\d{6}$/.test(pin)) {
      setError(t('withdraw.pinInvalid'));
      return;
    }
    if (mode === 'pinSetup') {
      if (!/^\d{6}$/.test(confirmPin)) {
        setError(t('withdraw.pinConfirmRequired'));
        return;
      }
      if (pin !== confirmPin) {
        setError(t('withdraw.pinMismatch'));
        return;
      }
      onSubmitPinSetup(pin, confirmPin);
      return;
    }
    onSubmitPin(pin);
  };

  const handleFormKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <>
      <div className="shrink-0 px-5 sm:px-6 pt-5 sm:pt-6 pb-2">
        <h2 className="font-display text-lg font-bold text-white mb-1">
          {mode === 'pinSetup' ? t('withdraw.pinSetupTitle') : t('withdraw.pinEnterTitle')}
        </h2>
        <p className="text-slate-400 text-sm">
          {mode === 'pinSetup' ? t('withdraw.pinSetupBody') : t('withdraw.pinEnterBody')}
        </p>
      </div>

      <div
        className="mcm-modal-panel-scroll flex-1 min-h-0 px-5 sm:px-6 py-2 space-y-3"
        onKeyDown={handleFormKeyDown}
      >
        <div>
          <label htmlFor="withdraw-pin" className="sr-only">
            {t('withdraw.pinLabel')}
          </label>
          <input
            id="withdraw-pin"
            type="password"
            inputMode="numeric"
            autoComplete={mode === 'pinSetup' ? 'new-password' : 'current-password'}
            maxLength={6}
            placeholder="••••••"
            value={pin}
            disabled={loading}
            onChange={(e) => handlePinChange(e.target.value, setPin)}
            className={pinInputClass}
          />
        </div>
        {mode === 'pinSetup' && (
          <div>
            <label htmlFor="withdraw-pin-confirm" className="sr-only">
              {t('withdraw.pinConfirmLabel')}
            </label>
            <input
              id="withdraw-pin-confirm"
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              maxLength={6}
              placeholder="••••••"
              value={confirmPin}
              disabled={loading}
              onChange={(e) => handlePinChange(e.target.value, setConfirmPin)}
              className={pinInputClass}
            />
          </div>
        )}
        <p className="text-[11px] text-slate-500 leading-relaxed">{t('withdraw.pinHint')}</p>
      </div>

      <div className="mcm-withdraw-confirm-footer shrink-0 px-5 sm:px-6 pt-3 pb-5 sm:pb-6 border-t border-white/5 bg-[#030712]/80">
        {displayError ? (
          <p className="text-sm text-rose-400/90 mb-3 text-center" role="alert">
            {displayError}
          </p>
        ) : null}
        <div className="flex flex-col-reverse sm:flex-row gap-2">
          <Button variant="ghost" size="sm" disabled={loading} onClick={onBack} className="flex-1">
            {t('withdraw.confirmCancel')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={loading}
            onClick={handleSubmit}
            className="flex-1"
          >
            {mode === 'pinSetup' ? t('withdraw.pinCreateSubmit') : t('withdraw.pinEnterSubmit')}
          </Button>
        </div>
      </div>
    </>
  );
}

export const WithdrawConfirmModal: React.FC<WithdrawConfirmModalProps> = ({
  open,
  details,
  phase = 'review',
  loading = false,
  onClose,
  onConfirmReview,
  onSubmitPin,
  onSubmitPinSetup,
  onBackFromPin,
  pinServerError,
  onClearPinServerError,
}) => {
  const { t } = useTranslation();
  const isMobileModal = useMobileModal();
  const locked = loading || phase === 'processing' || phase === 'success';

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !locked) onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, locked, onClose]);

  const networkMeta = details
    ? WITHDRAWAL_NETWORKS.find((n) => n.id === details.network)
    : null;

  return (
    <ModalPortal>
      <AnimatePresence>
        {open && details && (
          <div className="mcm-modal-shell mcm-withdraw-confirm-shell z-[240] items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.button
              type="button"
              aria-label={t('ui.aria.close')}
              className="mcm-modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={locked ? undefined : onClose}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="withdraw-confirm-title"
              initial={isMobileModal ? { y: 48, opacity: 1 } : { opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={isMobileModal ? { y: 32, opacity: 1 } : { opacity: 0, y: 16, scale: 0.98 }}
              className="mcm-modal-panel mcm-withdraw-confirm-panel relative flex flex-col w-full sm:max-w-md sm:h-auto mcm-glass rounded-t-2xl sm:rounded-2xl border border-rose-500/30 shadow-[0_0_40px_rgba(244,63,94,0.12)]"
            >
              <AnimatePresence mode="wait">
                {phase === 'processing' ? (
                  <div key="processing" className="p-4 sm:p-5">
                    <WithdrawProcessingStage />
                  </div>
                ) : phase === 'success' ? (
                  <div key="success" className="p-4 sm:p-5">
                    <WithdrawSuccessStage amountMcm={details.amountMcm} />
                  </div>
                ) : phase === 'pinSetup' || phase === 'pinEnter' ? (
                  <motion.div
                    key={phase}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="flex flex-col min-h-0 flex-1"
                  >
                    <PinFields
                      mode={phase}
                      loading={loading}
                      serverError={pinServerError}
                      onClearServerError={onClearPinServerError}
                      onSubmitPin={onSubmitPin}
                      onSubmitPinSetup={onSubmitPinSetup}
                      onBack={onBackFromPin}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="review"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="flex flex-col min-h-0 flex-1"
                  >
                    <div className="shrink-0 px-5 sm:px-6 pt-5 sm:pt-6 pb-2">
                      <h2
                        id="withdraw-confirm-title"
                        className="font-display text-lg font-bold text-white mb-1"
                      >
                        {t('withdraw.confirmTitle')}
                      </h2>
                      <p className="text-slate-400 text-sm">{t('withdraw.confirmSubtitle')}</p>
                    </div>

                    <div className="mcm-modal-panel-scroll flex-1 min-h-0 px-5 sm:px-6 py-2">
                      <div className="space-y-3 rounded-xl bg-slate-900/60 border border-white/5 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-[10px] uppercase tracking-widest text-slate-500 shrink-0 pt-0.5">
                            {t('withdraw.confirmNetwork')}
                          </span>
                          <div className="flex items-center gap-2 text-right min-w-0">
                            {networkMeta ? (
                              <CryptoNetworkIcon assetId={networkMeta.assetId} className="w-5 h-5 shrink-0" />
                            ) : null}
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white">
                                {networkMeta ? t(networkMeta.labelKey) : details.network}
                              </p>
                              {networkMeta ? (
                                <p className="text-xs text-slate-500">{t(networkMeta.subtitleKey)}</p>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div>
                          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">
                            {t('withdraw.confirmAddress')}
                          </p>
                          <code className="block text-xs text-cyan-300 break-all font-mono leading-relaxed">
                            {details.address}
                          </code>
                        </div>

                        <div className="border-t border-white/5 pt-3 space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-500">{t('withdraw.confirmGross')}</span>
                            <span className="font-mono text-rose-300">−{details.amountMcm.toFixed(2)} MCM</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-500">{t('withdraw.confirmFee')}</span>
                            <span className="font-mono text-slate-400">−{details.feeMcm.toFixed(2)} MCM</span>
                          </div>
                          <div className="flex justify-between text-sm font-semibold">
                            <span className="text-slate-300">{t('withdraw.confirmNet')}</span>
                            <span className="font-mono text-emerald-400">
                              {details.netMcm.toFixed(2)} USD
                            </span>
                          </div>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-500 mt-4 leading-relaxed">
                        {t('withdraw.confirmIrreversible')}
                      </p>
                    </div>

                    <div className="mcm-withdraw-confirm-footer shrink-0 px-5 sm:px-6 pt-3 pb-5 sm:pb-6 border-t border-white/5 bg-[#030712]/80">
                      <div className="flex flex-col-reverse sm:flex-row gap-2">
                        <Button variant="ghost" size="sm" disabled={loading} onClick={onClose} className="flex-1">
                          {t('withdraw.confirmCancel')}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={loading}
                          onClick={onConfirmReview}
                          className="flex-1"
                        >
                          {t('withdraw.confirmSubmit')}
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ModalPortal>
  );
};
