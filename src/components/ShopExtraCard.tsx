import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { ContainedDisasterField } from './effects/ContainedDisasterField';
import type { ShopExtraCardTheme, ShopExtraDef } from '../config/shopExtrasCatalog';

interface ShopExtraCardProps {
  extra: ShopExtraDef;
  balance: number;
  owned?: number;
  loading?: boolean;
  onBuy: () => void;
}

const SHELL_CLASS: Record<ShopExtraCardTheme, string> = {
  violet: 'border-violet-500/25 ring-1 ring-violet-500/10',
  cyan: 'border-cyan-500/25 ring-1 ring-cyan-500/10',
  frost: 'border-sky-400/25 ring-1 ring-sky-400/10',
  sand: 'border-amber-500/25 ring-1 ring-amber-500/10',
};

const TITLE_CLASS: Record<ShopExtraCardTheme, string> = {
  violet: 'text-violet-200',
  cyan: 'text-cyan-200',
  frost: 'text-sky-200',
  sand: 'text-amber-200',
};

const NOTE_CLASS: Record<ShopExtraCardTheme, string> = {
  violet: 'text-violet-300/80',
  cyan: 'text-cyan-300/80',
  frost: 'text-sky-300/80',
  sand: 'text-amber-300/80',
};

const BULLET_CLASS: Record<ShopExtraCardTheme, string> = {
  violet: 'text-violet-400',
  cyan: 'text-cyan-400',
  frost: 'text-sky-400',
  sand: 'text-amber-400',
};

const PRICE_CLASS: Record<ShopExtraCardTheme, string> = {
  violet: 'text-violet-200',
  cyan: 'text-cyan-200',
  frost: 'text-sky-200',
  sand: 'text-amber-200',
};

export const ShopExtraCard: React.FC<ShopExtraCardProps> = ({
  extra,
  balance,
  owned = 0,
  loading = false,
  onBuy,
}) => {
  const { t } = useTranslation();
  const canAfford = balance >= extra.price;
  const formatMcm = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
  const shortfall = extra.price - balance;
  const theme = extra.cardTheme;

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mcm-shop-tile h-full"
    >
      <div
        className={`relative flex flex-col h-full mcm-hud-card-shell overflow-hidden ${SHELL_CLASS[theme]}`}
        style={{ '--card-glow': extra.glowRgb } as React.CSSProperties}
      >
        <div className="mcm-shop-tile-hero mcm-shop-extra-hero relative aspect-[5/3] sm:aspect-[16/9] max-h-[200px] shrink-0 overflow-hidden bg-[#030712]">
          <img
            src={extra.imageSrc}
            alt=""
            aria-hidden
            className="mcm-shop-extra-card-art absolute inset-0 z-0 h-full w-full object-cover object-center"
          />
          <ContainedDisasterField
            type={extra.disasterType}
            lite
            mode="overlay"
            className="mcm-shop-extra-disaster-bg z-[1]"
          />
          <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-[3]">
            <Badge variant="purple" className="text-[10px] backdrop-blur-md bg-black/40">
              {t(extra.badgeKey)}
            </Badge>
            {owned > 0 && (
              <Badge variant="cyan" className="text-[10px] backdrop-blur-md bg-black/40">
                {t('shop.extras.owned', { count: owned })}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex flex-col flex-1 p-4 gap-3">
          <div>
            <h3 className={`font-display font-bold text-lg ${TITLE_CLASS[theme]}`}>{t(extra.titleKey)}</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{t(extra.descKey)}</p>
          </div>

          <ul className="text-[11px] text-slate-500 space-y-1">
            {extra.featureKeys.map((key) => (
              <li key={key} className="flex gap-1.5">
                <span className={`${BULLET_CLASS[theme]} shrink-0`}>·</span>
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>
          <p className={`text-[10px] ${NOTE_CLASS[theme]} leading-snug`}>{t(extra.inventoryNoteKey)}</p>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5">
            <span className={`font-mono text-sm ${PRICE_CLASS[theme]}`}>{extra.price} MCM</span>
            <Button
              variant="primary"
              size="sm"
              loading={loading}
              disabled={!canAfford || loading}
              onClick={onBuy}
            >
              {canAfford ? t('shop.extras.buy') : t('shop.extras.shortfall', { amount: formatMcm(shortfall) })}
            </Button>
          </div>
        </div>
      </div>
    </motion.article>
  );
};
