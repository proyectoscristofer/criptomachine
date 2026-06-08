import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { CardParticleField } from './effects/CardParticleField';
import metaBotImg from '../assets/meta-bot.png';
import { calcMetaBotDailyFee, isMetaBotActive, isMetaBotRunning } from '../config/metaBot';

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

  const formatMcm = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mcm-shop-tile h-full"
    >
      <div
        className="relative flex flex-col h-full overflow-hidden rounded-2xl border border-cyan-500/25 ring-1 ring-cyan-500/10"
        style={{ '--card-glow': '34, 211, 238' } as React.CSSProperties}
      >
        <div className="mcm-shop-tile-hero relative h-[200px] sm:h-[220px] shrink-0 overflow-hidden bg-gradient-to-br from-[#041018] via-[#062030] to-[#030712]">
          <div
            className="absolute inset-0 opacity-50"
            style={{
              background:
                'radial-gradient(ellipse at 50% 70%, rgba(34, 211, 238, 0.35), transparent 65%)',
            }}
            aria-hidden
          />
          <CardParticleField
            colors={['#22d3ee', '#06b6d4', '#67e8f9']}
            seed="meta-bot"
            active={running}
            density={22}
          />
          <div className="absolute inset-0 flex items-end justify-center z-[2] pointer-events-none pb-2">
            <motion.img
              src={metaBotImg}
              alt=""
              aria-hidden
              className="h-[88%] w-auto max-w-[85%] object-contain object-bottom drop-shadow-[0_8px_24px_rgba(34,211,238,0.35)]"
              animate={running ? { y: [0, -6, 0] } : undefined}
              transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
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
            <li>{t('shop.metaBot.featureResume')}</li>
            <li>{t('shop.metaBot.featureRepair')}</li>
            <li>{t('shop.metaBot.featureEnergy')}</li>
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
