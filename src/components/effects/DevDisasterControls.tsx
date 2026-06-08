import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';
import { useActiveDisaster } from '../../hooks/useActiveDisaster';
import {
  DISASTER_ICONS,
  getDisasterLabel,
  hoursUntilDisasterEnds,
  NATURAL_DISASTER_TYPES,
} from '../../config/naturalDisasters';
import type { NaturalDisasterType } from '../../types';

/** Botones dev para activar y desactivar desastres naturales */
export const DevDisasterControls: React.FC = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const active = useActiveDisaster();
  const { showToast } = useToast();
  const { play } = useSound();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const runAction = async (fn: () => Promise<{ success: boolean; message: string; error?: string }>) => {
    setLoading(true);
    try {
      const result = await fn();
      if (result.success) void play('click');
      showToast(
        result.success ? result.message : result.error || result.message,
        result.success ? 'success' : 'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const trigger = (type: NaturalDisasterType) =>
    runAction(() => cloudFunctionsService.triggerDevDisaster(type));

  const deactivate = () => runAction(() => cloudFunctionsService.clearDevDisaster());

  const toggleLabel = active
    ? `${DISASTER_ICONS[active.type]} ${t('dev.disasterActive')}`
    : loading
      ? '…'
      : `🌪️ ${t('dev.disasterEvent')}`;

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        disabled={loading}
        onClick={() => setOpen((v) => !v)}
        title={t('dev.disasterToggleTitle')}
        className={`mcm-glass rounded-xl px-2.5 py-2 border transition-colors disabled:opacity-50 ${
          active
            ? 'border-rose-400/50 text-rose-200 bg-rose-500/10'
            : 'border-rose-500/25 text-rose-300 hover:text-rose-200 hover:border-rose-400/40'
        }`}
      >
        <span className="text-[10px] font-display font-bold uppercase tracking-wide whitespace-nowrap">
          {toggleLabel}
        </span>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 z-[60] min-w-[220px] mcm-glass rounded-xl border border-rose-500/20 p-2 shadow-xl">
          {active ? (
            <div className="mb-2 px-2 py-2 rounded-lg bg-rose-500/10 border border-rose-500/25">
              <p className="text-[9px] uppercase tracking-wider text-rose-400/90 font-display mb-1">
                {t('dev.disasterActiveLabel')}
              </p>
              <p className="text-sm text-white font-medium">
                {DISASTER_ICONS[active.type]} {getDisasterLabel(active.type)}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {t('disasters.hoursRemaining', { hours: hoursUntilDisasterEnds(active.endsAt) })}
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={deactivate}
                className="mt-2 w-full rounded-lg px-3 py-2 text-xs font-display font-bold uppercase tracking-wide bg-rose-600/80 hover:bg-rose-500 text-white transition-colors disabled:opacity-50"
              >
                {t('dev.deactivateDisaster')}
              </button>
            </div>
          ) : (
            <p className="text-[9px] uppercase tracking-wider text-rose-400/80 font-display px-2 py-1 mb-1">
              {t('dev.activateDisaster')}
            </p>
          )}
          <div className="grid grid-cols-2 gap-1">
            {NATURAL_DISASTER_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                disabled={loading}
                onClick={() => trigger(type)}
                title={getDisasterLabel(type)}
                className={`px-2 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/5 transition-colors disabled:opacity-50 border ${
                  active?.type === type
                    ? 'border-rose-400/40 bg-rose-500/10'
                    : 'border-transparent'
                }`}
              >
                <span className="block text-base leading-none mb-0.5">{DISASTER_ICONS[type]}</span>
                <span className="block truncate">{getDisasterLabel(type)}</span>
              </button>
            ))}
          </div>
          {active && (
            <p className="text-[9px] text-slate-500 px-2 pt-2">{t('dev.disasterSwitchHint')}</p>
          )}
        </div>
      )}
    </div>
  );
};
