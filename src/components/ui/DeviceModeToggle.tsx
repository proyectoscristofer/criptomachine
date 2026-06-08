import React from 'react';
import { useTranslation } from 'react-i18next';
import { useDeviceMode } from '../../hooks/useDeviceMode';
import type { DeviceMode } from '../../config/deviceMode';

const OPTIONS: { id: DeviceMode; labelKey: string; hintKey: string }[] = [
  {
    id: 'tablet',
    labelKey: 'gates.deviceMode.tablet.label',
    hintKey: 'gates.deviceMode.tablet.hintShort',
  },
  {
    id: 'smartphone',
    labelKey: 'gates.deviceMode.smartphone.label',
    hintKey: 'gates.deviceMode.smartphone.hintShort',
  },
];

export const DeviceModeToggle: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { t } = useTranslation();
  const { mode, setMode } = useDeviceMode();

  return (
    <div
      className={`mcm-device-toggle rounded-lg border border-white/10 bg-black/35 ${
        compact ? 'p-1' : 'rounded-xl p-2'
      }`}
    >
      {!compact && (
        <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1.5 text-center">
          {t('gates.deviceMode.toggleLabel')}
        </p>
      )}
      <div className="flex rounded-md bg-black/40 border border-white/10 p-0.5 gap-0.5">
        {OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setMode(opt.id)}
            className={`flex-1 rounded-md text-center transition-colors ${
              compact ? 'py-1 px-1' : 'py-2 px-2'
            } ${
              mode === opt.id
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'text-slate-500 hover:text-slate-300'
            }`}
            aria-pressed={mode === opt.id}
            title={t(opt.hintKey)}
          >
            <span className={`block font-semibold ${compact ? 'text-[10px]' : 'text-xs'}`}>
              {t(opt.labelKey)}
            </span>
            {!compact && (
              <span className="block text-[9px] text-slate-500 mt-0.5 leading-tight">
                {t(opt.hintKey)}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
