import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { CardParticleField } from './effects/CardParticleField';
import { getCardTheme } from '../config/machineCardThemes';
import { getSeriesMeta } from '../config/machineLines';
import { getBoxCardBackground, getBoxCardIcon, getBoxCardParticleDensity } from '../config/boxCardAssets';
import {
  BOX_BULK_QUANTITIES,
  FRAGMENTS_PER_BOX,
  FRAGMENTS_REQUIRED_FOR_EVOLUTION,
  seriesUsesFragments,
  type BoxBulkQuantity,
  type SurpriseBoxConfig,
} from '../config/fragments';

interface SurpriseBoxCardProps {
  box: SurpriseBoxConfig;
  balance: number;
  loading?: boolean;
  onBuy: (quantity: BoxBulkQuantity) => void;
}

export const SurpriseBoxCard: React.FC<SurpriseBoxCardProps> = ({
  box,
  balance,
  loading = false,
  onBuy,
}) => {
  const { t } = useTranslation();
  const [quantity, setQuantity] = useState<BoxBulkQuantity>(1);
  const meta = getSeriesMeta(box.line);
  const usesFragments = seriesUsesFragments(box.line);
  const theme = getCardTheme(0, 'active', box.line);
  const bgImage = getBoxCardBackground(box.line);
  const boxIcon = getBoxCardIcon(box.line);

  const formatMcm = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
  const totalPrice = box.price * quantity;
  const canAfford = balance >= totalPrice;
  const shortfall = totalPrice - balance;

  const dropRates = (weights: SurpriseBoxConfig['weights']): string => {
    const total = weights.reduce((a, b) => a + b, 0);
    const evo5 = Math.round((weights[4] / total) * 100);
    const evo1 = Math.round((weights[0] / total) * 100);
    return t('shop.surpriseBox.dropRates', { evo1, evo5 });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mcm-shop-tile h-full"
    >
      <div
        className={`relative flex flex-col h-full mcm-hud-card-shell overflow-hidden ${theme.shell} ${theme.ring ?? ''}`}
        style={{ '--card-glow': theme.glowRgb } as React.CSSProperties}
      >
        <div className="mcm-shop-tile-hero mcm-box-card-hero relative h-[230px] sm:h-[260px] shrink-0 overflow-hidden">
          <img
            src={bgImage}
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center scale-105"
            draggable={false}
            aria-hidden
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#030712] via-[#030712]/55 to-[#030712]/20"
            aria-hidden
          />
          <div
            className="absolute inset-0 opacity-40 mix-blend-color"
            style={{
              background: `radial-gradient(ellipse at 50% 80%, rgba(${theme.glowRgb}, 0.45), transparent 65%)`,
            }}
            aria-hidden
          />
          <CardParticleField
            colors={theme.particles}
            seed={`box-${box.line}`}
            active
            density={getBoxCardParticleDensity(box.line)}
          />
          <div
            className="mcm-card-glow-floor absolute bottom-6 left-1/2 -translate-x-1/2 w-2/3 h-12 rounded-full blur-2xl pointer-events-none z-[1]"
            style={{ background: `rgba(${theme.glowRgb}, 0.5)` }}
            aria-hidden
          />
          <div className="absolute inset-0 flex items-end justify-center pb-2 z-[2] pointer-events-none">
            <motion.img
              src={boxIcon}
              alt=""
              className="max-h-[165px] sm:max-h-[190px] w-auto object-contain drop-shadow-[0_12px_40px_rgba(var(--card-glow),0.7)] animate-mcm-float"
              style={{ '--card-glow': theme.glowRgb } as React.CSSProperties}
              draggable={false}
              initial={{ scale: 0.9, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 22 }}
              aria-hidden
            />
          </div>
          <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-[3]">
            <Badge variant="neutral" className="text-[10px] backdrop-blur-md bg-black/40">
              Gen {meta.generation}
            </Badge>
            <Badge variant="purple" className="text-[10px] backdrop-blur-md bg-black/40">
              {t('shop.surpriseBox.fragmentsPerBox', { count: FRAGMENTS_PER_BOX })}
            </Badge>
          </div>
        </div>

        <div className="relative z-10 p-5 flex flex-col gap-3 flex-1 bg-gradient-to-b from-[#050810] to-[#030712]">
          <div>
            <h3 className={`font-display font-bold text-lg ${theme.title}`}>{box.name}</h3>
            <p className="text-slate-400 text-xs mt-0.5">{box.tagline}</p>
          </div>

          <ul className="text-xs text-slate-400 space-y-1">
            <li>{t('shop.surpriseBox.fragmentsPerBoxLine', { count: FRAGMENTS_PER_BOX })}</li>
            <li>{t('shop.surpriseBox.anyEvolution', { series: meta.label })}</li>
            <li>{dropRates(box.weights)}</li>
            {usesFragments ? (
              <li>{t('shop.surpriseBox.evolveRequirement', { count: FRAGMENTS_REQUIRED_FOR_EVOLUTION })}</li>
            ) : (
              <li>{t('shop.surpriseBox.industrialFusionHint')}</li>
            )}
          </ul>

          <div className="mt-auto pt-3 border-t border-white/5 space-y-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1.5">{t('shop.surpriseBox.quantity')}</p>
              <div className="flex gap-1.5" role="group" aria-label={t('shop.surpriseBox.quantityAria')}>
                {BOX_BULK_QUANTITIES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuantity(q)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors ${
                      quantity === q
                        ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                        : 'bg-white/[0.03] border-white/10 text-slate-400 hover:border-white/20 hover:text-slate-200'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              {quantity > 1 && (
                <p className="text-[10px] text-slate-500 mt-1.5">
                  {t('shop.surpriseBox.fragmentsTotal', { count: quantity * FRAGMENTS_PER_BOX })}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">
                  {quantity > 1
                    ? t('shop.surpriseBox.priceBulk', { qty: quantity })
                    : t('shop.surpriseBox.price')}
                </p>
                <p className="font-mono font-bold text-white">{formatMcm(totalPrice)} MCM</p>
                {quantity > 1 && (
                  <p className="text-[10px] text-slate-600 font-mono">
                    {t('shop.surpriseBox.perUnit', { price: formatMcm(box.price) })}
                  </p>
                )}
              </div>
              <Button
                variant={canAfford ? 'primary' : 'ghost'}
                size="sm"
                disabled={!canAfford}
                loading={loading}
                onClick={() => onBuy(quantity)}
              >
                {canAfford
                  ? quantity > 1
                    ? t('shop.surpriseBox.openBoxes', { count: quantity })
                    : t('shop.surpriseBox.openBox')
                  : t('shop.surpriseBox.shortfall', { amount: formatMcm(shortfall) })}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
};
