import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import type { ASIC } from '../types';
import {
  getMachineDisplayName,
  getMachineImage,
  getMachineLine,
  getMachineTierIndex,
} from '../config/machineLines';
import { MachineCrossfadeImage } from './MachineCrossfadeImage';
import { getCardTheme } from '../config/machineCardThemes';
import { MachineHeroBackground } from './MachineHeroBackground';
import {
  getMachineCatalogPrice,
  getMachineTransferFee,
  isValidTransferRecipient,
  TRANSFER_FEE_RATE,
} from '../config/machineTransfer';
import { DEV_DEMO_RECIPIENT_EMAIL } from '../dev/devAccountRegistry';
import { ModalPortal } from './ui/ModalPortal';

interface TransferMachineModalProps {
  machine: ASIC | null;
  senderBalance: number;
  open: boolean;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (recipientEmail: string) => void;
}

export const TransferMachineModal: React.FC<TransferMachineModalProps> = ({
  machine,
  senderBalance,
  open,
  loading = false,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');

  React.useEffect(() => {
    if (open) setEmail('');
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!machine) return null;

  const catalogPrice = getMachineCatalogPrice(machine.type);
  const fee = getMachineTransferFee(machine.type);
  const canAfford = senderBalance >= fee;
  const validRecipient = isValidTransferRecipient(email);
  const line = getMachineLine(machine.type) ?? 'andromeda';
  const tier = getMachineTierIndex(machine.type);
  const theme = getCardTheme(tier, machine.status, line);
  const hasSprite = Boolean(getMachineImage(machine.type, { dirty: false }));
  const displayName = getMachineDisplayName(machine.type);

  return (
    <ModalPortal>
      <AnimatePresence>
        {open && (
          <div className="mcm-modal-shell mcm-transfer-modal-shell items-center justify-center p-0 sm:p-4">
            <motion.button
              type="button"
              aria-label={t('ui.aria.close')}
              className="mcm-modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.div
              role="dialog"
              aria-labelledby="transfer-modal-title"
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className="mcm-modal-panel mcm-transfer-modal-panel flex flex-col min-h-0 h-full w-full sm:max-w-lg sm:h-auto mcm-glass rounded-none sm:rounded-2xl border border-cyan-500/30 shadow-[0_0_40px_rgba(34,211,238,0.12)]"
              style={{ '--card-glow': theme.glowRgb } as React.CSSProperties}
            >
              <div className="mcm-transfer-modal-layout flex flex-col flex-1 min-h-0 h-full overflow-hidden">
                <div className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-6 pb-2">
                  <h2
                    id="transfer-modal-title"
                    className="font-display text-base sm:text-lg font-bold text-white mb-0.5"
                  >
                    {t('modals.transfer.title')}
                  </h2>
                  <p className="text-slate-500 text-xs sm:text-sm line-clamp-2">
                    {t('modals.transfer.subtitle', { fee: (TRANSFER_FEE_RATE * 100).toFixed(0) })}
                  </p>
                </div>

                <div className="mcm-transfer-modal-body flex flex-1 min-h-0 gap-3 sm:gap-4 px-4 sm:px-6 py-2 sm:py-3 overflow-hidden">
                  <aside className="mcm-transfer-modal-aside shrink-0 flex flex-col items-center w-[7.75rem] sm:w-36">
                    <div
                      className={`mcm-transfer-modal-hero mcm-modal-hero relative w-full h-[9.5rem] sm:h-44 rounded-xl border border-white/10 overflow-hidden ${theme.hero}`}
                    >
                      <MachineHeroBackground line={line} theme={theme} />
                      <div
                        className={`absolute inset-0 mcm-card-grid tier-${tier} opacity-[0.08]`}
                        aria-hidden
                      />
                      {hasSprite ? (
                        <div className="absolute inset-0 z-[1] flex items-center justify-center p-1.5 sm:p-2">
                          <MachineCrossfadeImage
                            machine={machine}
                            className="mcm-transfer-modal-machine h-full w-full"
                            imgClassName="h-full w-full object-contain object-center drop-shadow-[0_8px_24px_rgba(var(--card-glow),0.5)]"
                          />
                        </div>
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-5xl sm:text-6xl">
                          ⛏️
                        </div>
                      )}
                    </div>
                    <p
                      className={`mt-2 font-display font-bold text-[11px] sm:text-xs text-center leading-tight line-clamp-2 w-full ${theme.title}`}
                    >
                      {displayName}
                    </p>
                  </aside>

                  <div className="mcm-transfer-modal-form space-y-3">
                    <div className="inline-flex flex-col rounded-lg bg-cyan-500/10 border border-cyan-500/25 px-3 py-1.5 w-full">
                      <span className="text-cyan-400 font-mono text-lg font-bold tabular-nums">
                        {fee} MCM
                      </span>
                      <span className="text-[9px] text-slate-500 uppercase tracking-wider">
                        {t('modals.transfer.transferFee')}
                      </span>
                    </div>

                    <div className="rounded-xl bg-white/[0.03] border border-white/5 p-3 text-xs space-y-1.5">
                      <Row label={t('modals.transfer.catalogPrice')} value={`${catalogPrice} MCM`} />
                      <Row
                        label={t('modals.transfer.feePercent', { percent: (TRANSFER_FEE_RATE * 100).toFixed(0) })}
                        value={`${fee} MCM`}
                        accent
                      />
                      <Row label={t('modals.transfer.yourBalance')} value={`${senderBalance.toFixed(2)} MCM`} />
                    </div>

                    <label className="block">
                      <span className="text-xs text-slate-500 uppercase tracking-wider">
                        {t('modals.transfer.recipientEmail')}
                      </span>
                      <input
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t('modals.transfer.recipientPlaceholder')}
                        className="mt-1 w-full rounded-xl bg-slate-900/80 border border-white/10 px-4 py-2.5 text-white text-sm focus:border-cyan-500/50 focus:outline-none"
                      />
                    </label>
                    <p className="text-[10px] text-slate-600">
                      {t('modals.transfer.localHint', { email: DEV_DEMO_RECIPIENT_EMAIL })}
                    </p>

                    {!canAfford && (
                      <p className="text-rose-400/90 text-xs">
                        {t('modals.transfer.insufficientFee')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mcm-transfer-modal-footer shrink-0 px-4 sm:px-6 pt-3 pb-4 sm:pb-6">
                  <div className="flex gap-2">
                    <Button variant="ghost" fullWidth onClick={onClose} disabled={loading}>
                      {t('ui.common.cancel')}
                    </Button>
                    <Button
                      fullWidth
                      variant="primary"
                      loading={loading}
                      disabled={!validRecipient || !canAfford}
                      onClick={() => validRecipient && canAfford && onConfirm(email.trim())}
                    >
                      {t('modals.transfer.send', { fee })}
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ModalPortal>
  );
};

function Row({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-slate-500">{label}</span>
      <span className={`font-mono ${accent ? 'text-cyan-400 font-bold' : 'text-slate-300'}`}>
        {value}
      </span>
    </div>
  );
}
