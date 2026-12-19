import React, { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { CardParticleField } from './effects/CardParticleField';
import { MachineIcon } from './icons/MachineIcon';
import type { ShopMachineConfig } from './ShopMachineCard';
import {
  getEvolutionChainForType,
  getMachineImage,
  getMachineTierIndex,
  getMachineDisplayName,
  getMachineLine,
  getSeriesMetaForType,
  type MachineLine,
} from '../config/machineLines';
import { isAndromedaType } from '../config/andromeda';
import { isNebulaType } from '../config/nebula';
import { titanGridSeries } from '../config/titanGrid';
import { voidRunnerSeries } from '../config/voidRunner';
import { genesisPrimeSeries } from '../config/genesisPrime';
import { getCardTheme } from '../config/machineCardThemes';
import { MachineHeroBackground } from './MachineHeroBackground';
import {
  calculateNetDailyProfit,
  calculateROI,
  MACHINE_CONFIGS,
} from '../config/machines';
import { getTierLabel } from '../utils/machineStats';
import { useSound } from '../context/SoundContext';
import { useMobileModal } from '../hooks/useMobileModal';
import { ModalPortal } from './ui/ModalPortal';
import type { MachineType } from '../types';

interface ShopMachineDetailModalProps {
  machine: ShopMachineConfig | null;
  canAfford: boolean;
  balance: number;
  loading?: boolean;
  firstPurchaseDiscountActive?: boolean;
  discountedPrice?: number;
  onBuy: (type: MachineType) => void;
  onClose: () => void;
}

function isNamedSeriesType(type: string): boolean {
  return (
    isAndromedaType(type) ||
    isNebulaType(type) ||
    titanGridSeries.isType(type) ||
    voidRunnerSeries.isType(type) ||
    genesisPrimeSeries.isType(type)
  );
}

const rowVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: 0.06 + i * 0.04, duration: 0.3 },
  }),
};

export const ShopMachineDetailModal: React.FC<ShopMachineDetailModalProps> = ({
  machine,
  canAfford,
  balance,
  loading = false,
  firstPurchaseDiscountActive = false,
  discountedPrice,
  onBuy,
  onClose,
}) => {
  const { t } = useTranslation();
  const { play } = useSound();
  const isMobileModal = useMobileModal();
  const open = machine !== null;

  useEffect(() => {
    if (!open) return;
    void play('tab');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, play]);

  const evolutionChain = useMemo(
    () => (machine ? getEvolutionChainForType(machine.type) : []),
    [machine]
  );
  const seriesMeta = machine ? getSeriesMetaForType(machine.type) : null;

  if (!machine) {
    return null;
  }

  const line = getMachineLine(machine.type) ?? 'andromeda';
  const tier = machine.themeTier ?? getMachineTierIndex(machine.type);
  const theme = getCardTheme(tier, 'active', line);
  const imgSrc = getMachineImage(machine.type);
  const displayName = getMachineDisplayName(machine.type);
  const roi = calculateROI(machine.type);
  const netDaily = calculateNetDailyProfit(machine.type);
  const config = MACHINE_CONFIGS[machine.type];
  const displayPrice =
    firstPurchaseDiscountActive && discountedPrice != null ? discountedPrice : machine.price;

  const heroTags = [
    {
      label: t('shop.detail.price'),
      value: firstPurchaseDiscountActive
        ? `${displayPrice} MCM (−10%)`
        : `${machine.price} MCM`,
      accent: 'text-white',
      highlight: true,
    },
    { label: t('shop.detail.production'), value: `${machine.production}${t('shop.detail.perDay')}`, accent: theme.statProd },
    { label: t('shop.detail.energy'), value: `${machine.energyCost} MCM${t('shop.detail.perDay')}`, accent: theme.statEnergy },
    { label: t('shop.detail.netPerDay'), value: `${netDaily.toFixed(2)} MCM`, accent: 'text-cyan-400' },
    { label: t('shop.detail.roi'), value: t('shop.detail.roiDays', { days: roi }), accent: 'text-purple-300' },
    { label: t('shop.detail.repair'), value: `${config?.repairCost ?? '—'} MCM`, accent: 'text-slate-200' },
  ];

  const panelClassName = `mcm-modal-panel w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border ${theme.shell} shadow-2xl`;
  const panelStyle = { '--card-glow': theme.glowRgb } as React.CSSProperties;
  const stopBubble = (e: React.MouseEvent) => e.stopPropagation();
  const EvoRow = isMobileModal ? 'div' : motion.div;
  const panelBody = (
    <>
      <div className={`mcm-shop-modal-hero mcm-modal-hero relative h-72 sm:h-80 shrink-0 overflow-hidden ${theme.hero}`}>
        <MachineHeroBackground line={line} theme={theme} />
        {!isMobileModal && (
          <CardParticleField
            colors={theme.particles}
            seed={`shop-modal-${machine.type}`}
            active
            density={30 + tier * 6}
          />
        )}
        <div className={`absolute inset-0 mcm-card-grid tier-${tier} opacity-10`} aria-hidden />

        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/50 border border-white/20 text-white/80 hover:text-white flex items-center justify-center text-lg"
        >
          ×
        </button>

        <div className="absolute top-3 left-3 z-10 flex gap-2 flex-wrap">
          {firstPurchaseDiscountActive && (
            <Badge variant="green">{t('shop.firstPurchaseDiscountActive', { percent: 10 })}</Badge>
          )}
          {machine.featured && <Badge variant="purple">{t('shop.detail.mostPopular')}</Badge>}
          <Badge variant="cyan">{machine.tag}</Badge>
        </div>

        <div className="absolute left-2 sm:left-3 top-14 z-10 flex flex-col gap-1 pointer-events-none">
          <ShopInfoTag {...heroTags[0]} />
          <ShopInfoTag {...heroTags[1]} />
          <ShopInfoTag {...heroTags[2]} />
        </div>
        <div className="absolute right-2 sm:right-3 top-14 z-10 flex flex-col gap-1 items-end pointer-events-none">
          <ShopInfoTag {...heroTags[3]} align="right" />
          <ShopInfoTag {...heroTags[4]} align="right" />
          <ShopInfoTag {...heroTags[5]} align="right" />
        </div>

        <div
          className="mcm-card-glow-floor absolute bottom-16 left-1/2 -translate-x-1/2 w-2/3 h-16 rounded-full blur-3xl pointer-events-none"
          style={{ background: `rgba(${theme.glowRgb}, 0.4)` }}
        />

        <div className="absolute inset-x-0 bottom-20 top-16 flex items-end justify-center z-[5] pointer-events-none px-8">
          {imgSrc ? (
            <img
              src={imgSrc}
              alt=""
              className="max-h-full max-w-full object-contain object-bottom drop-shadow-[0_12px_40px_rgba(var(--card-glow),0.6)]"
              style={panelStyle}
              draggable={false}
            />
          ) : (
            <MachineIcon type={machine.type} className="w-36 h-36 sm:w-40 sm:h-40" />
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 z-10 px-3 pb-3 pt-8 bg-gradient-to-t from-black/90 via-black/70 to-transparent">
          <h2 id="shop-modal-title" className={`font-display text-lg sm:text-xl font-bold text-center ${theme.title}`}>
            {displayName}
          </h2>
          <p className="text-slate-400 text-xs text-center mt-0.5 line-clamp-2">{machine.description}</p>
          <div className="flex flex-wrap justify-center gap-1 mt-2">
            {heroTags.map((t) => (
              <ShopInfoTag key={t.label} {...t} compact />
            ))}
          </div>
        </div>
      </div>

      <div className="shrink-0 relative z-10 px-5 py-3 bg-black/50 border-t border-white/10 space-y-2">
        <Button
          fullWidth
          loading={loading}
          disabled={!canAfford}
          variant={canAfford ? 'primary' : 'ghost'}
          onClick={() => onBuy(machine.type)}
        >
          {canAfford ? t('shop.detail.buy', { price: displayPrice }) : t('shop.detail.insufficientBalance')}
        </Button>
        {!canAfford && balance > 0 && (
          <p className="text-center text-red-400/90 text-xs font-mono">
            {t('shop.detail.shortfall', { amount: (displayPrice - balance).toFixed(2) })}
          </p>
        )}
        <Button variant="ghost" fullWidth onClick={onClose}>
          {t('shop.detail.close')}
        </Button>
      </div>

      <div className="mcm-modal-panel-scroll relative z-10 flex-1 min-h-0 px-5 py-4 bg-black/30 border-t border-white/5">
        <div className="mb-2">
          <h3 className="font-display font-bold text-white text-sm mb-3 flex items-center gap-2">
            {seriesMeta?.label ?? t('shop.detail.evolutionLine')}
            <Badge variant="neutral">{t('shop.detail.levels', { count: evolutionChain.length })}</Badge>
          </h3>
          <p className="text-slate-500 text-xs mb-3 leading-relaxed">
            {t('shop.detail.fusionHint')}
          </p>
          <div className="space-y-2">
            {evolutionChain.map((evoType, i) => {
              const evoConfig = MACHINE_CONFIGS[evoType];
              const evoLine = getMachineLine(evoType) ?? 'andromeda';
              const evoTier = getMachineTierIndex(evoType);
              const evoTheme = getCardTheme(evoTier, 'active', evoLine);
              const evoImg = getMachineImage(evoType);
              const evoNet = calculateNetDailyProfit(evoType);
              const isShopTier = evoType === machine.type;
              const isLast = i === evolutionChain.length - 1;

              return (
                <React.Fragment key={evoType}>
                  <EvoRow
                    {...(isMobileModal ? {} : { custom: i, variants: rowVariants, initial: 'hidden', animate: 'visible' })}
                    className={`flex items-center gap-3 p-3 rounded-xl border ${
                      isShopTier
                        ? 'border-cyan-500/40 bg-cyan-500/10'
                        : 'border-white/5 bg-white/[0.03]'
                    }`}
                  >
                    <div
                      className={`relative w-14 h-14 shrink-0 rounded-lg overflow-hidden flex items-center justify-center ${evoTheme.hero}`}
                    >
                      {evoImg ? (
                        <img
                          src={evoImg}
                          alt=""
                          className="max-h-full max-w-full object-contain"
                          draggable={false}
                        />
                      ) : (
                        <MachineIcon type={evoType} className="w-10 h-10" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-bold text-white text-sm">
                          {getMachineDisplayName(evoType)}
                        </span>
                        {isNamedSeriesType(evoType) && (
                          <span className="text-[9px] font-display tracking-widest text-white/40 uppercase">
                            {getTierLabel(evoTier, evoLine as MachineLine)}
                          </span>
                        )}
                        {isShopTier && <Badge variant="green">{t('shop.detail.inShop')}</Badge>}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1 text-[11px] font-mono">
                        <span className="text-cyan-400">{evoConfig?.production ?? '—'} MCM/d</span>
                        <span className="text-slate-500">{t('shop.detail.net')} {evoNet.toFixed(2)} MCM/d</span>
                        {!isLast && <span className="text-purple-400">{t('shop.detail.fusionArrow')}</span>}
                      </div>
                    </div>
                  </EvoRow>
                  {!isLast && (
                    <div className="flex justify-center py-0.5" aria-hidden>
                      <span className="text-slate-600 text-xs">{t('shop.detail.fusionDown')}</span>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );

  return (
    <ModalPortal>
      <AnimatePresence mode="wait">
        <div key={machine.type} className="mcm-modal-shell sm:items-center sm:p-4">
          {isMobileModal ? (
            <button type="button" aria-label={t('ui.aria.close')} className="mcm-modal-overlay" onClick={onClose} />
          ) : (
            <motion.button
              type="button"
              aria-label={t('ui.aria.close')}
              className="mcm-modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
          )}

          {isMobileModal ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="shop-modal-title"
              className={panelClassName}
              style={panelStyle}
              onClick={stopBubble}
            >
              {panelBody}
            </div>
          ) : (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="shop-modal-title"
              className={panelClassName}
              style={panelStyle}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              onClick={stopBubble}
            >
              {panelBody}
            </motion.div>
          )}
        </div>
      </AnimatePresence>
    </ModalPortal>
  );
};

function ShopInfoTag({
  label,
  value,
  accent = 'text-cyan-400',
  highlight = false,
  align = 'left',
  compact = false,
}: {
  label: string;
  value: string;
  accent?: string;
  highlight?: boolean;
  align?: 'left' | 'right';
  compact?: boolean;
}) {
  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-black/60 border border-white/10 px-2 py-0.5 backdrop-blur-sm ${
          highlight ? 'border-cyan-500/35' : ''
        }`}
      >
        <span className="text-[8px] uppercase text-slate-500">{label}</span>
        <span className={`text-[10px] font-mono font-bold ${accent}`}>{value}</span>
      </span>
    );
  }

  return (
    <div
      className={`rounded-lg bg-black/60 backdrop-blur-md border px-2 py-1 shadow-lg ${
        highlight ? 'border-cyan-500/40 bg-cyan-950/40' : 'border-white/10'
      } ${align === 'right' ? 'text-right' : 'text-left'}`}
    >
      <span className="text-[8px] uppercase tracking-wider text-slate-500 block leading-none">{label}</span>
      <span className={`text-[10px] font-mono font-bold leading-tight mt-0.5 block ${accent}`}>{value}</span>
    </div>
  );
}
