import React, { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { ModalPortal } from './ui/ModalPortal';
import { useMobileModal } from '../hooks/useMobileModal';
import type { EnergyPaymentEstimate } from '../utils/energyPaymentEstimate';

interface PayEnergyModalProps {
  open: boolean;
  estimate: EnergyPaymentEstimate | null;
  couponsOwned: number;
  balance: number;
  loading?: boolean;
  onClose: () => void;
  onPayWithCoupons: () => void;
  onPayWithMcm: () => void;
}

function formatMcm(n: number): string {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const PayEnergyModal: React.FC<PayEnergyModalProps> = ({
  open,
  estimate,
  couponsOwned,
  balance,
  loading = false,
  onClose,
  onPayWithCoupons,
  onPayWithMcm,
}) => {
  const { t } = useTranslation();
  const isMobileModal = useMobileModal();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, loading, onClose]);

  const canPayWithCoupons = useMemo(() => {
    if (!estimate?.canUseCoupon) return false;
    return true;
  }, [estimate]);

  const canPayWithMcm = useMemo(() => {
    if (!estimate) return false;
    return balance >= estimate.mcmOnly;
  }, [estimate, balance]);

  if (!estimate) return null;

  return (
    <ModalPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={loading ? undefined : onClose}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pay-energy-modal-title"
              className={`w-full max-w-md rounded-2xl border border-cyan-500/25 bg-mcm-surface shadow-2xl ${
                isMobileModal ? 'mb-[env(safe-area-inset-bottom)]' : ''
              }`}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 space-y-4">
                <div>
                  <h2
                    id="pay-energy-modal-title"
                    className="font-display text-lg text-mcm-cyan tracking-wide"
                  >
                    {t('farm.payEnergyModal.title')}
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">
                    {t('farm.payEnergyModal.subtitle', { count: estimate.machineCount })}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-black/25 p-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3 text-slate-400">
                    <span>{t('farm.payEnergyModal.totalEnergy')}</span>
                    <span className="font-mono text-slate-200">{formatMcm(estimate.totalEnergy)} MCM</span>
                  </div>
                  <div className="flex justify-between gap-3 text-slate-400">
                    <span>{t('dashboard.coupons')}</span>
                    <span className="font-mono text-amber-300">{couponsOwned}</span>
                  </div>
                  <div className="flex justify-between gap-3 text-slate-400">
                    <span>{t('farm.payEnergyModal.balance')}</span>
                    <span className="font-mono text-mcm-green">{formatMcm(balance)} MCM</span>
                  </div>
                </div>

                <div className="grid gap-2">
                  <button
                    type="button"
                    disabled={loading || !canPayWithCoupons || !estimate.canUseCoupon}
                    onClick={onPayWithCoupons}
                    className="w-full rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/15 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-3 text-left transition-colors"
                  >
                    <span className="block font-display text-sm text-amber-200">
                      {t('farm.payEnergyModal.payWithCoupons')}
                    </span>
                    <span className="block text-xs text-slate-400 mt-1 font-mono">
                      {estimate.canUseCoupon
                        ? t('farm.payEnergyModal.couponCoversFarm')
                        : t('farm.payEnergyModal.couponFarmOnly')}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={loading || !canPayWithMcm}
                    onClick={onPayWithMcm}
                    className="w-full rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/15 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-3 text-left transition-colors"
                  >
                    <span className="block font-display text-sm text-cyan-200">
                      {t('farm.payEnergyModal.payWithMcm')}
                    </span>
                    <span className="block text-xs text-slate-400 mt-1 font-mono">
                      {t('farm.payEnergyModal.mcmOnlyCost', { mcm: formatMcm(estimate.mcmOnly) })}
                    </span>
                  </button>
                </div>

                {!canPayWithCoupons && !canPayWithMcm && (
                  <p className="text-xs text-rose-300/90 text-center">
                    {t('farm.payEnergyModal.insufficientBalance')}
                  </p>
                )}

                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" disabled={loading} onClick={onClose}>
                    {t('farm.payEnergyModal.cancel')}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ModalPortal>
  );
};
