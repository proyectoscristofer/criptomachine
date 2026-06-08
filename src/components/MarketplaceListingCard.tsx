import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Badge } from './ui/Badge';
import { CardParticleField } from './effects/CardParticleField';
import { MachineCrossfadeImage } from './MachineCrossfadeImage';
import {
  getMachineDisplayName,
  getMachineImage,
  getMachineMarketplaceSubtitle,
  getMachineTierIndex,
  getMachineLine,
  getSeriesMetaForType,
} from '../config/machineLines';
import { getCardTheme } from '../config/machineCardThemes';
import { effectiveNetDailyProfit, getMaxDurabilityWear } from '../utils/asicEconomy';
import type { MarketplaceListing } from '../types';

interface MarketplaceListingCardProps {
  listing: MarketplaceListing;
  balance: number;
  showSeller?: boolean;
  action: React.ReactNode;
}

export const MarketplaceListingCard: React.FC<MarketplaceListingCardProps> = ({
  listing,
  balance,
  showSeller = false,
  action,
}) => {
  const { t } = useTranslation();
  const asic = listing.asic;
  const line = getMachineLine(asic.type) ?? 'andromeda';
  const tier = getMachineTierIndex(asic.type);
  const theme = getCardTheme(tier, asic.status, line);
  const seriesMeta = getSeriesMetaForType(asic.type);
  const displayName = getMachineDisplayName(asic.type);
  const subtitle = getMachineMarketplaceSubtitle(asic.type);
  const hasSprite = Boolean(getMachineImage(asic.type, { dirty: false }));
  const net = effectiveNetDailyProfit(asic);
  const { maxDurability, maxWear } = getMaxDurabilityWear(asic);
  const canAfford = balance >= listing.askingPrice;
  const priceVsSuggested =
    listing.suggestedPrice > 0
      ? ((listing.askingPrice / listing.suggestedPrice - 1) * 100).toFixed(0)
      : '0';

  const tags = [
    {
      label: t('shop.detail.price'),
      value: `${listing.askingPrice.toFixed(2)} MCM`,
      accent: 'text-white',
      highlight: true,
    },
    {
      label: t('shop.detail.netPerDay'),
      value: `${net.toFixed(2)} MCM`,
      accent: theme.statProd,
    },
    {
      label: t('machine.card.durability'),
      value: `${asic.durability.toFixed(0)}/${maxDurability.toFixed(0)}`,
      accent: maxWear > 0 ? 'text-amber-300' : theme.statEnergy,
    },
  ];

  const description = [
    subtitle,
    showSeller ? listing.sellerEmail : null,
    maxWear > 0 ? `${t('modals.sell.maxWear')} ${maxWear.toFixed(1)}%` : null,
    `${t('modals.sell.suggestedPrice')} ${Number(priceVsSuggested) >= 0 ? '+' : ''}${priceVsSuggested}%`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6, transition: { duration: 0.25 } }}
      className="h-full"
    >
      <div
        className={`relative flex flex-col h-full rounded-2xl border overflow-hidden backdrop-blur-md transition-shadow duration-300 hover:shadow-[0_0_40px_rgba(var(--card-glow),0.28)] ${theme.shell} ${theme.ring ?? ''}`}
        style={{ '--card-glow': theme.glowRgb } as React.CSSProperties}
        data-tier={tier}
      >
        <div className={`relative h-[360px] sm:h-[380px] flex flex-col shrink-0 ${theme.hero}`}>
          <CardParticleField
            colors={theme.particles}
            seed={`market-${listing.id}`}
            active={asic.status === 'active'}
            density={22 + tier * 5}
          />

          <div
            className={`absolute inset-0 opacity-[0.08] pointer-events-none mcm-card-grid tier-${tier}`}
            aria-hidden
          />

          <div
            className="mcm-card-glow-floor absolute bottom-16 left-1/2 -translate-x-1/2 w-4/5 h-20 rounded-full blur-3xl pointer-events-none"
            style={{ background: `rgba(${theme.glowRgb}, 0.45)` }}
          />

          <div className="relative z-10 flex justify-between items-start p-3 pb-0">
            <Badge variant="amber">{t('marketplace.title')}</Badge>
            <div className="flex flex-col items-end gap-1">
              <span className="text-[9px] font-display font-bold tracking-[0.2em] text-white/50 uppercase">
                {theme.label}
              </span>
              {seriesMeta && (
                <Badge variant="neutral" className="text-[9px]">
                  {seriesMeta.label}
                </Badge>
              )}
            </div>
          </div>

          <div className="absolute left-2 sm:left-3 top-[3.25rem] z-10 hidden sm:flex flex-col gap-1.5 pointer-events-none">
            <InfoTag {...tags[0]} />
            <InfoTag {...tags[1]} />
          </div>
          <div className="absolute right-2 sm:right-3 top-[3.25rem] z-10 hidden sm:flex flex-col gap-1.5 items-end pointer-events-none">
            <InfoTag {...tags[2]} align="right" />
          </div>

          <div className="relative flex-1 flex items-center justify-center px-10 sm:px-12 pt-2 pb-14 z-[5] min-h-0 pointer-events-none">
            {hasSprite ? (
              <div
                className="relative h-[76%] w-[82%] max-h-[220px] max-w-[260px] animate-mcm-float"
                style={{ '--card-glow': theme.glowRgb } as React.CSSProperties}
              >
                <MachineCrossfadeImage
                  machine={asic}
                  className="h-full w-full"
                  imgClassName="h-full w-full object-contain object-center drop-shadow-[0_14px_52px_rgba(var(--card-glow),0.62)]"
                />
              </div>
            ) : (
              <span className="text-5xl opacity-60">⛏️</span>
            )}
          </div>

          <div className="relative z-10 px-3 pb-2">
            <div className="absolute inset-x-0 bottom-full h-12 bg-gradient-to-t from-black/75 to-transparent pointer-events-none" />
            <h3 className={`font-display font-bold text-lg sm:text-xl tracking-wide text-center ${theme.title}`}>
              {displayName}
            </h3>
            <p className="text-[9px] text-white/40 uppercase tracking-widest text-center mt-0.5 line-clamp-2">
              {description}
            </p>
            <div className="flex flex-wrap justify-center gap-1 mt-2 sm:hidden">
              {tags.map((tag) => (
                <InfoTag key={tag.label} {...tag} compact />
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-10 px-3 py-3 bg-black/50 border-t border-white/5 mt-auto min-h-[88px] flex flex-col justify-center">
          {action}
          <p
            className={`text-center text-red-400/90 text-[10px] mt-1.5 font-mono min-h-[14px] ${
              showSeller && !canAfford && balance > 0 ? 'visible' : 'invisible'
            }`}
            aria-hidden={canAfford || !showSeller}
          >
            {t('shop.detail.shortfall', { amount: (listing.askingPrice - balance).toFixed(2) })}
          </p>
        </div>
      </div>
    </motion.article>
  );
};

function InfoTag({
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
      className={`rounded-lg bg-black/60 backdrop-blur-md border px-2.5 py-1.5 shadow-lg ${
        highlight ? 'border-cyan-500/40 bg-cyan-950/40' : 'border-white/10'
      } ${align === 'right' ? 'text-right' : 'text-left'}`}
    >
      <span className="text-[8px] uppercase tracking-wider text-slate-500 block leading-none">
        {label}
      </span>
      <span className={`text-[11px] font-mono font-bold leading-tight mt-0.5 block ${accent}`}>
        {value}
      </span>
    </div>
  );
}
