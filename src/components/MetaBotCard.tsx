import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { CardParticleField } from './effects/CardParticleField';
import { getBoxCardBackground, getBoxCardParticleDensity } from '../config/boxCardAssets';
import { getCardTheme } from '../config/machineCardThemes';
import { calcMetaBotDailyFee, isMetaBotActive, isMetaBotRunning } from '../config/metaBot';
import { MetaBotSprite } from './MetaBotSprite';

interface MetaBotCardProps {
  totalProduction: number;
  metaBotExpiresAt?: number;
  metaBotEnabled?: boolean;
  loading?: boolean;
  toggleLoading?: boolean;
  onPurchase: () => void;
  onToggleEnabled?: (enabled: boolean) => void;
}

export const MetaBotCard: React.FC<MetaBotCardProps> = ({
  totalProduction,
  metaBotExpiresAt,
  metaBotEnabled,
  loading = false,
  toggleLoading = false,
  onPurchase,
  onToggleEnabled,
}) => {
  const { t } = useTranslation();
  const purchased = isMetaBotActive(metaBotExpiresAt);
  const running = isMetaBotRunning(metaBotExpiresAt, metaBotEnabled);
  const dailyFee = calcMetaBotDailyFee(totalProduction);
  const sparkTheme = getCardTheme(0, 'active', 'spark');
  const sparkBg = getBoxCardBackground('spark');

  const formatMcm = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mcm-shop-tile h-full"
    >
      <div
        className="relative flex flex-col h-full mcm-hud-card-shell overflow-hidden border-cyan-500/25 ring-1 ring-cyan-500/10"
        style={{ '--card-glow': '34, 211, 238' } as React.CSSProperties}
      >
        <div className="mcm-shop-tile-hero mcm-box-card-hero relative h-[200px] sm:h-[220px] shrink-0 overflow-hidden">
          <img
            src={sparkBg}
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
              background: `radial-gradient(ellipse at 50% 80%, rgba(${sparkTheme.glowRgb}, 0.45), transparent 65%)`,
            }}
            aria-hidden
          />
          <CardParticleField
            colors={sparkTheme.particles}
            seed="meta-bot"
            active={running}
            density={getBoxCardParticleDensity('spark')}
          />
          <div
            className="mcm-card-glow-floor absolute bottom-6 left-1/2 -translate-x-1/2 w-2/3 h-12 rounded-full blur-2xl pointer-events-none z-[1]"
            style={{ background: `rgba(${sparkTheme.glowRgb}, 0.5)` }}
            aria-hidden
          />
          <div className="absolute inset-x-0 bottom-0 top-2 z-[2] pointer-events-none overflow-hidden drop-shadow-[0_8px_24px_rgba(34,211,238,0.35)]">
            <MetaBotSprite
              playing
              className="h-full w-full"
              maxHeight="100%"
              fillContainer
              alignBottom
              anchor="top"
              visualScale={1}
            />
          </div>
          <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-[3]">
            <Badge variant="cyan" className="text-[10px] backdrop-blur-md bg-black/40">
              {t('shop.metaBot.badge')}
            </Badge>
            {purchased && (
              <Badge
                variant={running ? 'green' : 'amber'}
                className="text-[10px] backdrop-blur-md bg-black/40"
              >
                {running ? t('shop.metaBot.active') : t('shop.metaBot.paused')}
              </Badge>
            )}
          </div>
        </div>

        <div className="relative z-10 p-5 flex flex-col gap-3 flex-1 bg-gradient-to-b from-[#050810] to-[#030712]">
          <div>
            <h3 className="font-display font-bold text-lg text-cyan-300">{t('shop.metaBot.title')}</h3>
            <p className="text-slate-400 text-xs mt-0.5">{t('shop.metaBot.tagline')}</p>
          </div>

          <ul className="text-xs text-slate-400 space-y-1">
            <li>{t('shop.metaBot.featureClaim')}</li>
          </ul>

          <p className="text-[11px] text-slate-500">
            {running
              ? t('shop.metaBot.feeInfo', {
                  percent: 5,
                  fee: formatMcm(dailyFee),
                  production: formatMcm(totalProduction),
                })
              : t('shop.metaBot.pausedHint')}
          </p>

          <div className="mt-auto pt-3 border-t border-white/5 space-y-2">
            {!purchased && (
              <p className="text-[10px] uppercase tracking-wider text-emerald-400/90 font-medium">
                {t('shop.metaBot.freeActivation')}
              </p>
            )}
            {!purchased ? (
              <Button
                variant="primary"
                size="sm"
                fullWidth
                loading={loading}
                onClick={onPurchase}
              >
                {t('shop.metaBot.acquire')}
              </Button>
            ) : (
              <Button
                variant={running ? 'ghost' : 'primary'}
                size="sm"
                fullWidth
                loading={toggleLoading}
                onClick={() => onToggleEnabled?.(!running)}
              >
                {running ? t('shop.metaBot.pause') : t('shop.metaBot.resume')}
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
};
