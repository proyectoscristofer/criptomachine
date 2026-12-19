import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { NATURAL_DISASTER_TYPES, getDisasterLabel } from '../../config/naturalDisasters';
import type { NaturalDisasterType } from '../../types';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import type { AdminNaturalDisasterState } from '../../types/adminDisasters';

function formatDate(ts: number | null | undefined): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

export function NaturalDisastersAdminPanel() {
  const { t } = useTranslation();
  const [active, setActive] = useState<AdminNaturalDisasterState | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const loadStatus = useCallback(async () => {
    setLoading(true);
    const res = await cloudFunctionsService.getNaturalDisasterAdmin();
    setLoading(false);
    if (!res.success || !res.data) {
      setMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.disasters.errors.loadFailed'),
      });
      return;
    }
    setActive(res.data.active);
  }, [t]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const trigger = async (type: NaturalDisasterType) => {
    if (
      !window.confirm(
        t('admin.disasters.confirmTrigger', { disaster: getDisasterLabel(type) })
      )
    ) {
      return;
    }
    setActing(type);
    setMessage(null);
    const res = await cloudFunctionsService.adminTriggerNaturalDisaster(type);
    setActing(null);
    if (!res.success || !res.data) {
      setMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.disasters.errors.triggerFailed'),
      });
      return;
    }
    setActive(res.data.disaster);
    setMessage({
      type: 'success',
      text: t('admin.disasters.triggerSuccess', {
        disaster: getDisasterLabel(type),
        farms: res.data.farmsUpdated,
      }),
    });
  };

  const clearDisaster = async () => {
    if (!window.confirm(t('admin.disasters.confirmClear'))) return;
    setActing('clear');
    setMessage(null);
    const res = await cloudFunctionsService.adminClearNaturalDisaster();
    setActing(null);
    if (!res.success) {
      setMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.disasters.errors.clearFailed'),
      });
      return;
    }
    setActive(null);
    setMessage({ type: 'success', text: t('admin.disasters.clearSuccess') });
  };

  return (
    <section className="shrink-0 flex flex-col gap-4 rounded-2xl border border-amber-500/25 bg-mcm-surface/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-amber-300">{t('admin.disasters.title')}</h2>
          <p className="text-xs text-slate-500 mt-1">{t('admin.disasters.subtitle')}</p>
          {!loading && active && (
            <p className="text-[11px] text-amber-200/90 mt-2">
              {t('admin.disasters.activeSummary', {
                disaster: getDisasterLabel(active.type),
                ends: formatDate(active.endsAt),
              })}
            </p>
          )}
          {!loading && !active && (
            <p className="text-[11px] text-slate-400 mt-2">{t('admin.disasters.noneActive')}</p>
          )}
        </div>
        <Button variant="ghost" size="sm" loading={loading} onClick={() => void loadStatus()}>
          {t('admin.disasters.refresh')}
        </Button>
      </div>

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            message.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300'
              : 'border-red-500/30 bg-red-950/30 text-red-300'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {NATURAL_DISASTER_TYPES.map((type) => (
          <Button
            key={type}
            variant="secondary"
            size="sm"
            loading={acting === type}
            disabled={acting !== null || Boolean(active)}
            onClick={() => void trigger(type)}
          >
            {getDisasterLabel(type)}
          </Button>
        ))}
        <Button
          variant="danger"
          size="sm"
          loading={acting === 'clear'}
          disabled={acting !== null || !active}
          onClick={() => void clearDisaster()}
        >
          {t('admin.disasters.clear')}
        </Button>
      </div>
    </section>
  );
}
