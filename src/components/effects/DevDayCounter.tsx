import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getDevElapsedDays, subscribeDevGame } from '../../dev/devGameStore';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';

/** Contador de días + avance de tiempo (modo local / dev) */
export const DevDayCounter: React.FC = () => {
  const { t } = useTranslation();
  const [days, setDays] = useState(getDevElapsedDays);
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  const { play } = useSound();

  useEffect(() => {
    const sync = () => setDays(getDevElapsedDays());
    sync();
    const unsub = subscribeDevGame(sync);
    const tick = setInterval(sync, 60_000);
    return () => {
      unsub();
      clearInterval(tick);
    };
  }, []);

  const handleAdvance24h = async () => {
    setLoading(true);
    try {
      const result = await cloudFunctionsService.advanceDevTime24h();
      if (result.success) void play('click');
      showToast(
        result.success ? result.message : result.error || result.message,
        result.success ? 'success' : 'error'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <div
        className="flex items-center gap-2 mcm-glass rounded-xl px-3 py-2 border border-amber-500/25"
        title={t('dev.elapsedDaysTitle')}
      >
        <span className="text-base leading-none" aria-hidden>
          📅
        </span>
        <div className="flex flex-col leading-none">
          <span className="text-[8px] uppercase tracking-wider text-amber-500/80 font-display">
            {t('dev.dayLabel')}
          </span>
          <span className="font-mono font-bold text-sm text-amber-300 tabular-nums">{days}</span>
        </div>
      </div>
      <button
        type="button"
        disabled={loading}
        onClick={handleAdvance24h}
        title={t('dev.simulate24h')}
        className="mcm-glass rounded-xl px-2.5 py-2 border border-amber-500/25 text-amber-300 hover:text-amber-200 hover:border-amber-400/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span className="text-[10px] font-display font-bold uppercase tracking-wide whitespace-nowrap">
          {loading ? '…' : '⏩ +24h'}
        </span>
      </button>
    </div>
  );
};
