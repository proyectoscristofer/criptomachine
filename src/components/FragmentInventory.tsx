import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from './Card';
import { Badge } from './ui/Badge';
import { MACHINE_SERIES } from '../config/machineLines';
import {
  FRAGMENTS_REQUIRED_FOR_EVOLUTION,
  getFragmentLabel,
  getSeriesFragmentIds,
  type FragmentId,
} from '../config/fragments';

interface FragmentInventoryProps {
  fragments?: Record<string, number>;
  /** Resaltar fragmento requerido para una evolución concreta */
  highlightId?: FragmentId | null;
}

export const FragmentInventory: React.FC<FragmentInventoryProps> = ({
  fragments,
  highlightId,
}) => {
  const { t } = useTranslation();
  const totalOwned = Object.values(fragments ?? {}).reduce((a, b) => a + b, 0);

  return (
    <Card glow="purple" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-white">{t('fragments.inventoryTitle')}</h3>
          <p className="text-slate-400 text-sm">
            {t('fragments.inventorySubtitle', { count: FRAGMENTS_REQUIRED_FOR_EVOLUTION })}
          </p>
        </div>
        <Badge variant="purple">{t('fragments.total', { count: totalOwned })}</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {MACHINE_SERIES.map((meta) => {
          const ids = getSeriesFragmentIds(meta.line);
          return (
            <div
              key={meta.line}
              className="rounded-xl border border-white/5 bg-black/30 p-3 space-y-2"
            >
              <p className="text-xs font-display font-bold text-slate-300 uppercase tracking-wide">
                {meta.label}
              </p>
              <div className="space-y-1">
                {ids.map((id) => {
                  const count = fragments?.[id] ?? 0;
                  const highlighted = highlightId === id;
                  const ready = count >= FRAGMENTS_REQUIRED_FOR_EVOLUTION;
                  return (
                    <div
                      key={id}
                      className={`flex items-center justify-between text-xs rounded-lg px-2 py-1.5 ${
                        highlighted
                          ? 'bg-purple-500/15 border border-purple-500/30'
                          : 'bg-white/[0.02]'
                      }`}
                    >
                      <span className="text-slate-400 truncate pr-2">{getFragmentLabel(id)}</span>
                      <Badge variant={ready ? 'green' : count > 0 ? 'cyan' : 'neutral'}>
                        {count}/{FRAGMENTS_REQUIRED_FOR_EVOLUTION}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
