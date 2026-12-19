import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { CardParticleField } from './effects/CardParticleField';
import { getCardTheme } from '../config/machineCardThemes';
import type { LootRouletteTier } from '../config/lootRoulette';
import { getLootRewardImage } from '../utils/lootRouletteStrip';

interface LootRouletteCardProps {
  tier: LootRouletteTier;
  balance: number;
  loading?: boolean;
  onSpin: () => void;
}

export const LootRouletteCard: React.FC<LootRouletteCardProps> = ({
  tier,
  balance,
  loading = false,
  onSpin,
}) => {
  const { t } = useTranslation();
  const theme = getCardTheme(4, 'active', 'genesisprime');
  const formatMcm = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

  const previewItems = useMemo(
    () =>
      [...tier.pool]
        .sort((a, b) => b.tier - a.tier)
        .slice(0, 5)
        .map((reward) => ({
          id: reward.id,
          src: getLootRewardImage(reward),
          kind: reward.kind,
        })),
    [tier.pool]
  );

  const canAfford = balance >= tier.price;
  const canSpin = canAfford && !loading;

  return (
    <motion.article
      className={`relative flex flex-col h-full mcm-hud-card-shell overflow-hidden ${theme.shell} ${theme.ring ?? ''}`}
      style={{ '--card-glow': theme.glowRgb } as React.CSSProperties}
      whileHover={{ y: -2 }}
    >
      <CardParticleField colors={theme.particles} seed={`loot-roulette-${tier.id}`} active density={24} />

      <div className="relative z-10 p-5 flex flex-col flex-1 gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Badge variant="amber" className="mb-2">
              {t('shop.lootRoulette.badge')}
            </Badge>
            <h3 className={`font-display font-bold text-lg ${theme.title}`}>
              {t(tier.nameKey)}
            </h3>
            <p className="text-sm text-slate-400 mt-1">{t(tier.taglineKey)}</p>
          </div>
          <span className="text-3xl shrink-0" aria-hidden>
            🎰
          </span>
        </div>

        <div className="flex gap-2 justify-center py-2">
          {previewItems.map((item) => (
            <div
              key={item.id}
              className="w-12 h-14 rounded-md overflow-hidden border border-white/15 bg-black/50 shrink-0"
            >
              <img src={item.src} alt="" className="w-full h-full object-cover" draggable={false} />
            </div>
          ))}
        </div>

        <ul className="text-[11px] text-slate-400 space-y-1.5 leading-snug">
          <li>{t('shop.lootRoulette.featureSpin')}</li>
          <li>{t('shop.lootRoulette.featureAnimation')}</li>
          <li>{t('shop.lootRoulette.featureBoxes')}</li>
        </ul>

        <div className="mt-auto space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">{t('shop.lootRoulette.spinPrice')}</span>
            <span className="font-mono font-bold text-amber-300">{formatMcm(tier.price)} MCM</span>
          </div>

          {!canAfford && (
            <p className="text-xs text-red-300/90">
              {t('shop.surpriseBox.shortfall', { amount: formatMcm(tier.price - balance) })}
            </p>
          )}

          <Button fullWidth disabled={!canSpin} loading={loading} onClick={onSpin}>
            {t('shop.lootRoulette.spin')}
          </Button>
        </div>
      </div>
    </motion.article>
  );
};
