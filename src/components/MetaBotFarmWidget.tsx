import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import metaBotImg from '../assets/meta-bot.png';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import {
  calcMetaBotDailyFee,
  isMetaBotActive,
  isMetaBotRunning,
  ONE_DAY_MS,
} from '../config/metaBot';

interface MetaBotFarmWidgetProps {
  totalProduction: number;
  metaBotExpiresAt?: number;
  metaBotEnabled?: boolean;
  metaBotLastRunAt?: number;
  loading?: boolean;
  toggleLoading?: boolean;
  onActivate: () => void;
  onToggleEnabled?: (enabled: boolean) => void;
  compact?: boolean;
}

export const MetaBotFarmWidget: React.FC<MetaBotFarmWidgetProps> = ({
  totalProduction,
  metaBotExpiresAt,
  metaBotEnabled,
  metaBotLastRunAt,
  loading = false,
  toggleLoading = false,
  onActivate,
  onToggleEnabled,
  compact = false,
}) => {
  const { t } = useTranslation();
  const purchased = isMetaBotActive(metaBotExpiresAt);
  const running = isMetaBotRunning(metaBotExpiresAt, metaBotEnabled);
  const dailyFee = calcMetaBotDailyFee(totalProduction);
  const formatMcm = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
  const lastRun = metaBotLastRunAt ?? 0;
  const msUntilNext = running ? Math.max(0, ONE_DAY_MS - (Date.now() - lastRun)) : 0;
  const hoursUntilNext = Math.ceil(msUntilNext / (60 * 60 * 1000));
  const readyToRun = running && msUntilNext <= 0;

  const statusText = !purchased
    ? t('farm.metaBot.inactive')
    : !running
      ? t('farm.metaBot.paused')
      : readyToRun
        ? t('farm.metaBot.ready', { fee: formatMcm(dailyFee) })
        : t('farm.metaBot.running', {
            fee: formatMcm(dailyFee),
            hours: hoursUntilNext,
          });

  return (
    <div
      className={`flex items-center gap-2 border border-cyan-500/25 bg-gradient-to-r from-cyan-950/30 to-[#050810]/80 ring-1 ring-cyan-500/10 shrink-0 ${
        compact
          ? 'pl-1.5 pr-2 py-1 rounded-lg min-w-0 max-w-full w-full'
          : 'gap-2.5 pl-2 pr-3 py-1.5 rounded-xl min-w-[min(100%,220px)] max-w-[280px]'
      }`}
      title={t('shop.metaBot.tagline')}
    >
      <div
        className={`relative shrink-0 flex items-center justify-center ${
          compact ? 'w-9 h-9' : 'w-11 h-11'
        }`}
      >
        <div
          className="absolute inset-0 rounded-lg opacity-60"
          style={{
            background: 'radial-gradient(circle at 50% 80%, rgba(34,211,238,0.35), transparent 70%)',
          }}
          aria-hidden
        />
        <motion.img
          src={metaBotImg}
          alt=""
          aria-hidden
          className={`relative z-[1] object-contain object-bottom drop-shadow-[0_4px_12px_rgba(34,211,238,0.35)] ${
            compact ? 'w-8 h-8' : 'w-10 h-10'
          }`}
          animate={running ? { y: [0, -3, 0] } : undefined}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <div className="flex flex-col min-w-0 flex-1 gap-0.5">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-display font-bold text-cyan-300 truncate">
            {t('shop.metaBot.title')}
          </span>
          {purchased && (
            <Badge
              variant={running ? 'green' : 'amber'}
              className="text-[9px] px-1.5 py-0 shrink-0"
            >
              {running ? t('shop.metaBot.active') : t('shop.metaBot.paused')}
            </Badge>
          )}
        </div>
        <p className="text-[10px] text-slate-400 leading-tight truncate">{statusText}</p>
      </div>

      {!purchased ? (
        <Button
          variant="primary"
          size="sm"
          className="shrink-0 !px-2.5 !text-[11px]"
          loading={loading}
          onClick={onActivate}
        >
          {t('shop.metaBot.acquire')}
        </Button>
      ) : (
        <Button
          variant={running ? 'ghost' : 'primary'}
          size="sm"
          className="shrink-0 !px-2.5 !text-[11px]"
          loading={toggleLoading}
          onClick={() => onToggleEnabled?.(!running)}
        >
          {running ? t('shop.metaBot.pause') : t('shop.metaBot.resume')}
        </Button>
      )}
    </div>
  );
};
