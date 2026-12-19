import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { CardParticleField } from './effects/CardParticleField';
import { MachineIcon } from './icons/MachineIcon';
import { getMachineImage, getMachineTierIndex, getMachineDisplayName, getMachineLine } from '../config/machineLines';
import { getCardTheme } from '../config/machineCardThemes';
import { MachineHeroBackground } from './MachineHeroBackground';
import type { MachineType } from '../types';

export interface ShopMachineConfig {
  type: MachineType;
  price: number;
  production: number;
  energyCost: number;
  tag: string;
  description: string;
  featured?: boolean;
  themeTier?: number;
}

interface ShopMachineCardProps {
  machine: ShopMachineConfig;
  canAfford: boolean;
  balance: number;
  loading?: boolean;
  onBuy: () => void;
  onOpen?: () => void;
}

function StatOverlay({
  label,
  value,
  accent,
  align = 'left',
}: {
  label: string;
  value: string;
  accent: string;
  align?: 'left' | 'right';
}) {
  return (
    <div
      className={`rounded-lg bg-black/60 backdrop-blur-sm border border-white/10 px-2 py-1 shadow-[0_4px_12px_rgba(0,0,0,0.45)] ${
        align === 'right' ? 'text-right' : ''
      }`}
    >
      <p className="text-[8px] uppercase tracking-wider text-slate-400 leading-none mb-0.5">{label}</p>
      <p className={`font-mono font-bold text-sm leading-tight whitespace-nowrap ${accent}`}>{value}</p>
    </div>
  );
}

export const ShopMachineCard: React.FC<ShopMachineCardProps> = ({
  machine,
  canAfford,
  balance,
  loading = false,
  onBuy,
  onOpen,
}) => {
  const { t } = useTranslation();
  const line = getMachineLine(machine.type) ?? 'andromeda';
  const tier = machine.themeTier ?? getMachineTierIndex(machine.type);
  const theme = getCardTheme(tier, 'active', line);
  const imgSrc = getMachineImage(machine.type);
  const displayName = getMachineDisplayName(machine.type);

  const shellClass = `relative flex flex-col h-full mcm-hud-card-shell mcm-hud-card-shell--interactive overflow-hidden transition-shadow duration-300 ${theme.shell} ${theme.ring ?? ''}`;
  const shellStyle = { '--card-glow': theme.glowRgb } as React.CSSProperties;

  const openInteractiveProps = onOpen
    ? {
        role: 'button' as const,
        tabIndex: 0,
        onClick: onOpen,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen();
          }
        },
      }
    : {};

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6, transition: { duration: 0.25 } }}
      className="mcm-shop-tile h-full"
    >
      <div
        {...openInteractiveProps}
        className={`${shellClass} ${onOpen ? 'group cursor-pointer' : ''}`}
        style={shellStyle}
        data-tier={tier}
      >
        <div className={`mcm-shop-tile-hero relative h-56 sm:h-60 overflow-hidden shrink-0 ${theme.hero}`}>
          <MachineHeroBackground line={line} theme={theme} />
          <CardParticleField
            colors={theme.particles}
            seed={`shop-${machine.type}`}
            active
            density={18 + tier * 4}
          />

          <div
            className={`absolute inset-0 opacity-[0.07] pointer-events-none mcm-card-grid tier-${tier}`}
            aria-hidden
          />

          <div
            className="mcm-card-glow-floor absolute bottom-8 left-1/2 -translate-x-1/2 w-3/4 h-16 rounded-full blur-2xl pointer-events-none"
            style={{ background: `rgba(${theme.glowRgb}, 0.35)` }}
          />

          <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />

          <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
            {machine.featured ? (
              <Badge variant="purple">{t('shop.detail.mostPopular')}</Badge>
            ) : (
              <Badge variant="neutral">{machine.tag}</Badge>
            )}
            {machine.featured && <Badge variant="cyan">{machine.tag}</Badge>}
          </div>

          <div className="absolute inset-0 flex items-center justify-center z-[5] px-3 pb-10 pointer-events-none">
            {imgSrc ? (
              <img
                src={imgSrc}
                alt={displayName}
                className="relative h-[76%] w-[82%] max-h-[200px] max-w-[240px] mx-auto object-contain object-center animate-mcm-float drop-shadow-[0_8px_32px_rgba(var(--card-glow),0.55)]"
                draggable={false}
                style={shellStyle}
              />
            ) : (
              <MachineIcon type={machine.type} className="w-28 h-28" />
            )}
          </div>

          <div className="absolute top-10 left-2 right-2 z-10 flex justify-between items-start gap-2 pointer-events-none">
            <StatOverlay
              label={t('shop.detail.production')}
              value={`${machine.production}${t('shop.detail.perDay')}`}
              accent={theme.statProd}
            />
            <StatOverlay
              label={t('shop.detail.energy')}
              value={`${machine.energyCost} MCM${t('shop.detail.perDay')}`}
              accent={theme.statEnergy}
              align="right"
            />
          </div>

          <div className="absolute bottom-3 left-0 right-0 text-center z-10 px-3">
            <h3 className={`font-display font-bold text-lg sm:text-xl tracking-wide ${theme.title}`}>
              {displayName}
            </h3>
            <p className="text-[10px] text-white/40 uppercase tracking-widest mt-0.5 line-clamp-1">
              {machine.description}
            </p>
          </div>
        </div>

        <div
          className="relative z-10 px-3 py-2 flex flex-col flex-1 bg-black/25 border-t border-white/5"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <div className="mt-auto pt-1.5">
            <Button
              fullWidth
              size="sm"
              className="!py-1.5 !text-xs"
              loading={loading}
              disabled={!canAfford}
              variant={canAfford ? 'primary' : 'ghost'}
              onClick={(e) => {
                e?.stopPropagation();
                onBuy();
              }}
            >
              {canAfford
                ? t('shop.detail.buy', { price: machine.price })
                : t('shop.detail.insufficientBalance')}
            </Button>
            <p
              className={`text-center text-red-400/90 text-[9px] mt-1 font-mono min-h-[12px] leading-tight ${
                !canAfford && balance > 0 ? 'visible' : 'invisible'
              }`}
              aria-hidden={canAfford || balance <= 0}
            >
              {t('shop.detail.shortfall', { amount: (machine.price - balance).toFixed(2) })}
            </p>
          </div>
        </div>
      </div>
    </motion.article>
  );
};
