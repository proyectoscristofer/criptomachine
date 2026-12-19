import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import type { ASIC } from '../types';
import type { MarketplacePriceBreakdown } from '../utils/marketplacePricing';
import {
  canSellToSystemNow,
  formatCooldownRemaining,
  getSystemBuybackBreakdown,
  getSystemSellCooldownRemaining,
  SYSTEM_BUYBACK_DISCOUNT,
} from '../utils/systemBuybackPricing';
import {
  getMachineDisplayName,
  getMachineImage,
  getMachineLine,
  getMachineTierIndex,
} from '../config/machineLines';
import { MachineCrossfadeImage } from './MachineCrossfadeImage';
import { getCardTheme } from '../config/machineCardThemes';
import { MachineHeroBackground } from './MachineHeroBackground';
import { getMaxDurabilityWear } from '../utils/asicEconomy';
import { ModalPortal } from './ui/ModalPortal';

interface SellMachineModalProps {
  machine: ASIC | null;
  breakdown: MarketplacePriceBreakdown | null;
  open: boolean;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (askingPrice: number) => void;
  onSellToSystem?: () => void;
  systemSelling?: boolean;
}

export const SellMachineModal: React.FC<SellMachineModalProps> = ({
  machine,
  breakdown,
  open,
  loading = false,
  onClose,
  onConfirm,
  onSellToSystem,
  systemSelling = false,
}) => {
  const { t } = useTranslation();
  const [price, setPrice] = useState('');

  React.useEffect(() => {
    if (open && breakdown) {
      setPrice(breakdown.suggestedPrice.toFixed(2));
    }
  }, [open, breakdown]);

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

  if (!machine || !breakdown) {
    return null;
  }

  const parsed = parseFloat(price.replace(',', '.'));
  const valid = !Number.isNaN(parsed) && parsed > 0;
  const { maxDurability, maxWear, repairWearCount } = getMaxDurabilityWear(machine);
  const line = getMachineLine(machine.type) ?? 'andromeda';
  const tier = getMachineTierIndex(machine.type);
  const theme = getCardTheme(tier, machine.status, line);
  const hasSprite = Boolean(getMachineImage(machine.type, { dirty: false }));
  const displayName = getMachineDisplayName(machine.type);
  const systemBreakdown = getSystemBuybackBreakdown(machine.type);
  const systemBuybackPrice = systemBreakdown?.buybackPrice ?? 0;
  const cooldownRemaining = getSystemSellCooldownRemaining(machine);
  const canSellNow = canSellToSystemNow(machine);
  const canSystemSell = canSellNow && systemBuybackPrice > 0;
  const busy = loading || systemSelling;

  return (
    <ModalPortal>
      <AnimatePresence>
        {open && (
          <div className="mcm-modal-shell mcm-sell-modal-shell items-center justify-center p-0 sm:p-4">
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
              aria-labelledby="sell-modal-title"
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className="mcm-modal-panel mcm-sell-modal-panel flex flex-col min-h-0 h-full w-full sm:max-w-lg sm:h-auto mcm-glass rounded-none sm:rounded-2xl border border-amber-500/30 shadow-[0_0_40px_rgba(251,191,36,0.15)]"
              style={{ '--card-glow': theme.glowRgb } as React.CSSProperties}
            >
              <div className="mcm-sell-modal-layout flex flex-col flex-1 min-h-0 h-full overflow-hidden">
                <div className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-6 pb-2">
                  <h2
                    id="sell-modal-title"
                    className="font-display text-base sm:text-lg font-bold text-white mb-0.5"
                  >
                    {t('modals.sell.title')}
                  </h2>
                  <p className="text-slate-500 text-xs sm:text-sm line-clamp-2">
                    {t('modals.sell.subtitle')}
                  </p>
                </div>

                <div className="mcm-sell-modal-body flex flex-1 min-h-0 gap-3 sm:gap-4 px-4 sm:px-6 py-2 sm:py-3 overflow-hidden">
                  <aside className="mcm-sell-modal-aside shrink-0 flex flex-col items-center w-[7.75rem] sm:w-36">
                    <div
                      className={`mcm-sell-modal-hero mcm-modal-hero relative w-full h-[9.5rem] sm:h-44 rounded-xl border border-white/10 overflow-hidden ${theme.hero}`}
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
                            className="mcm-sell-modal-machine h-full w-full"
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

                  <div className="mcm-sell-modal-form space-y-3">
                    <div className="inline-flex flex-col rounded-lg bg-amber-500/10 border border-amber-500/25 px-3 py-1.5 w-full">
                      <span className="text-amber-400 font-mono text-lg font-bold tabular-nums">
                        {breakdown.suggestedPrice.toFixed(2)} MCM
                      </span>
                      <span className="text-[9px] text-slate-500 uppercase tracking-wider">
                        {t('modals.sell.suggestedPrice')}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2 text-xs">
                      <StatChip
                        label={t('modals.sell.maxDurability')}
                        value={`${maxDurability.toFixed(1)}%`}
                        warn={maxDurability < 100}
                      />
                      <StatChip
                        label={t('modals.sell.maxWear')}
                        value={
                          maxWear > 0
                            ? `${maxWear.toFixed(1)}%${repairWearCount > 0 ? ` (${repairWearCount}×)` : ''}`
                            : '0%'
                        }
                        warn={maxWear > 0}
                      />
                      <div className="rounded-lg bg-white/[0.04] border border-white/5 px-3 py-2">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider">
                          {t('modals.sell.currentDurability')}
                        </p>
                        <p className="font-mono text-slate-200 font-semibold mt-0.5 text-xs">
                          {machine.durability.toFixed(1)} / {maxDurability.toFixed(1)}
                        </p>
                      </div>
                    </div>

                    <details className="mcm-sell-breakdown rounded-xl bg-white/[0.03] border border-white/5 group">
                      <summary className="cursor-pointer list-none px-3 py-2.5 text-[10px] uppercase tracking-wider text-slate-500 font-semibold select-none">
                        <span className="group-open:hidden">{t('modals.sell.showBreakdown')}</span>
                        <span className="hidden group-open:inline">{t('modals.sell.hideBreakdown')}</span>
                      </summary>
                      <div className="px-3 pb-3 space-y-1.5 text-xs border-t border-white/5 pt-2">
                        <Row label={t('modals.sell.catalogPrice')} value={`${breakdown.catalogPrice} MCM`} />
                        <Row
                          label={t('modals.sell.evolutionTier', { tier: breakdown.evolutionTier })}
                          value={`+${breakdown.evolutionBonus} MCM`}
                        />
                        <Row label={t('modals.sell.usageBonus')} value={`+${breakdown.usageBonus} MCM`} />
                        <Row label={t('modals.sell.profitability')} value={`×${breakdown.profitabilityFactor}`} />
                        <Row label={t('modals.sell.condition')} value={`×${breakdown.conditionFactor}`} />
                        <p className="text-slate-600 text-[10px] pt-1">
                          {t('modals.sell.priceRange', { min: breakdown.minPrice, max: breakdown.maxPrice })}
                        </p>
                      </div>
                    </details>

                    {systemBreakdown && (
                      <div className="rounded-xl bg-slate-500/10 border border-slate-500/25 p-3 space-y-2">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider">
                          {t('modals.sell.instantSell')}
                        </p>
                        <p className="text-slate-200 font-mono text-lg font-bold tabular-nums">
                          {systemBuybackPrice.toFixed(2)} MCM
                        </p>
                        <div className="text-[10px] text-slate-500 space-y-0.5">
                          <div className="flex justify-between gap-2">
                            <span>{t('modals.sell.catalogPrice')}</span>
                            <span className="font-mono text-slate-400">
                              {systemBreakdown.catalogPrice} MCM
                            </span>
                          </div>
                          {systemBreakdown.fragmentCost > 0 && (
                            <div className="flex justify-between gap-2">
                              <span>{t('modals.sell.evolutionFragments')}</span>
                              <span className="font-mono text-slate-400">
                                +{systemBreakdown.fragmentCost.toFixed(2)} MCM
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between gap-2">
                            <span>{t('modals.sell.systemDiscount')}</span>
                            <span className="font-mono text-slate-400">
                              −{(SYSTEM_BUYBACK_DISCOUNT * 100).toFixed(0)} %
                            </span>
                          </div>
                          {systemBreakdown.wasCapped && (
                            <p className="text-amber-400/80 pt-0.5">
                              {t('modals.sell.capApplied')}
                            </p>
                          )}
                        </div>
                        {onSellToSystem && (
                          <Button
                            fullWidth
                            variant="secondary"
                            size="sm"
                            className="mt-1 border-slate-500/40 text-slate-200"
                            loading={systemSelling}
                            disabled={busy || !canSystemSell}
                            onClick={onSellToSystem}
                          >
                            {t('modals.sell.sellToSystem', { price: systemBuybackPrice.toFixed(2) })}
                          </Button>
                        )}
                      </div>
                    )}

                    <label className="block">
                      <span className="text-xs text-slate-500 uppercase tracking-wider">
                        {t('modals.sell.yourPrice')}
                      </span>
                      <div className="mt-1 flex flex-col gap-2">
                        <input
                          type="number"
                          min={0.01}
                          step={0.01}
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          className="w-full min-w-0 rounded-xl bg-slate-900/80 border border-white/10 px-4 py-2.5 text-white font-mono text-sm focus:border-amber-500/50 focus:outline-none"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full"
                          onClick={() => setPrice(breakdown.suggestedPrice.toFixed(2))}
                        >
                          {t('modals.sell.useSuggested')}
                        </Button>
                      </div>
                    </label>
                  </div>
                </div>

                <div className="mcm-sell-modal-footer shrink-0 px-4 sm:px-6 pt-3 pb-4 sm:pb-6">
                  {!canSellNow && cooldownRemaining > 0 && (
                    <p className="text-[11px] text-amber-400/90 mb-2 text-center">
                      {t('modals.sell.cooldown', { time: formatCooldownRemaining(cooldownRemaining) })}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Button variant="ghost" fullWidth onClick={onClose} disabled={busy}>
                      {t('ui.common.cancel')}
                    </Button>
                    <Button
                      fullWidth
                      variant="success"
                      loading={loading}
                      disabled={!valid || busy || !canSellNow}
                      onClick={() => valid && onConfirm(parsed)}
                    >
                      {t('modals.sell.publish')}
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

function StatChip({
  label,
  value,
  warn,
}: {
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <div className="rounded-lg bg-white/[0.04] border border-white/5 px-3 py-2">
      <p className="text-[10px] text-slate-500 uppercase tracking-wider">{label}</p>
      <p
        className={`font-mono font-semibold mt-0.5 text-xs ${
          warn ? 'text-amber-300' : 'text-slate-200'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-slate-500">{label}</span>
      <span className="text-slate-300 font-mono text-right">{value}</span>
    </div>
  );
}
