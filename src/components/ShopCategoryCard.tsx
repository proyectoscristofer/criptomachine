import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Badge } from './ui/Badge';
import type { ShopCategoryDef } from '../config/shopCatalog';
import { getShopCategoryPriceRange } from '../config/shopCatalog';

interface ShopCategoryCardProps {
  category: ShopCategoryDef;
  onOpen: () => void;
  /** Sustituye category.catalog.length (p. ej. cajas sorpresa) */
  itemCount?: number;
  /** Sustituye getShopCategoryPriceRange */
  priceRange?: { min: number; max: number } | null;
  countKey?: string;
  browseKey?: string;
}

const ACCENT_STYLES = {
  cyan: {
    shell: 'border-cyan-500/30 bg-gradient-to-br from-cyan-950/40 via-slate-950/80 to-[#030712]',
    hero: 'from-cyan-500/15 via-transparent to-purple-900/10',
    glow: 'rgba(34, 211, 238, 0.35)',
    title: 'text-cyan-200',
    badge: 'cyan' as const,
  },
  amber: {
    shell: 'border-amber-500/30 bg-gradient-to-br from-amber-950/35 via-slate-950/80 to-[#030712]',
    hero: 'from-amber-500/15 via-transparent to-orange-900/10',
    glow: 'rgba(251, 191, 36, 0.35)',
    title: 'text-amber-200',
    badge: 'amber' as const,
  },
  violet: {
    shell: 'border-violet-500/30 bg-gradient-to-br from-violet-950/35 via-slate-950/80 to-[#030712]',
    hero: 'from-violet-500/15 via-transparent to-purple-900/10',
    glow: 'rgba(139, 92, 246, 0.35)',
    title: 'text-violet-200',
    badge: 'purple' as const,
  },
};

export const ShopCategoryCard: React.FC<ShopCategoryCardProps> = ({
  category,
  onOpen,
  itemCount,
  priceRange: priceRangeOverride,
  countKey,
  browseKey,
}) => {
  const { t } = useTranslation();
  const styles = ACCENT_STYLES[category.accent];
  const priceRange = priceRangeOverride ?? getShopCategoryPriceRange(category);
  const displayCount = itemCount ?? category.catalog.length;

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6, transition: { duration: 0.25 } }}
      onClick={onOpen}
      className="mcm-shop-tile mcm-shop-category-card group h-full w-full text-left"
    >
      <article
        className={`relative flex flex-col h-full min-h-[280px] sm:min-h-[320px] mcm-hud-card-shell mcm-hud-card-shell--interactive overflow-hidden transition-shadow duration-300 ${styles.shell}`}
        style={
          {
            '--category-glow': styles.glow,
            '--card-glow':
              category.accent === 'cyan'
                ? '34, 211, 238'
                : category.accent === 'amber'
                  ? '251, 191, 36'
                  : '139, 92, 246',
          } as React.CSSProperties
        }
      >
        <div
          className={`mcm-shop-tile-hero relative flex-1 min-h-[180px] sm:min-h-[200px] overflow-hidden bg-gradient-to-b ${styles.hero}`}
        >
          <div
            className="absolute inset-0 opacity-[0.08] pointer-events-none mcm-card-grid"
            aria-hidden
          />
          <div
            className="absolute bottom-8 left-1/2 -translate-x-1/2 w-3/4 h-16 rounded-full blur-2xl pointer-events-none"
            style={{ background: styles.glow }}
            aria-hidden
          />

          <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
            <Badge variant={styles.badge}>{t(category.badgeKey)}</Badge>
            <span className="text-3xl sm:text-4xl drop-shadow-lg" aria-hidden>
              {category.icon}
            </span>
          </div>

          <div className="absolute inset-0 flex flex-col items-center justify-center z-[5] px-4 pt-8 pb-4 text-center">
            <h3 className={`font-display font-bold text-xl sm:text-2xl tracking-wide ${styles.title}`}>
              {t(category.titleKey)}
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1 max-w-[16rem] leading-relaxed">
              {t(category.subtitleKey)}
            </p>
          </div>
        </div>

        <div className="relative z-10 px-4 py-3 bg-black/30 border-t border-white/5 flex flex-col gap-2">
          <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
            {t(category.descriptionKey)}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-wider">
            <span className="text-slate-500">
              {t(countKey ?? category.machineCountKey, { count: displayCount })}
            </span>
            {priceRange && (
              <span className="font-mono text-slate-300">
                {priceRange.min === priceRange.max
                  ? `${priceRange.min} MCM`
                  : `${priceRange.min}–${priceRange.max} MCM`}
              </span>
            )}
            {!priceRange && displayCount === 0 && (
              <span className="text-amber-400/80">{t('shop.categories.comingSoon')}</span>
            )}
          </div>
          <span
            className={`inline-flex items-center justify-center gap-1 text-xs font-semibold mt-1 ${styles.title} group-hover:underline`}
          >
            {t(browseKey ?? 'shop.categories.browse')}
            <span aria-hidden>→</span>
          </span>
        </div>
      </article>
    </motion.button>
  );
};
