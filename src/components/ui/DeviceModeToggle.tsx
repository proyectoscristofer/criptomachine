import React from 'react';
import { useTranslation } from 'react-i18next';
import { useDeviceMode } from '../../hooks/useDeviceMode';
import type { DeviceMode } from '../../config/deviceMode';
import { HudSegmentButton } from '../Button';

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
        <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1.5 text-center font-mono">
          {t('gates.deviceMode.toggleLabel')}
        </p>
      )}
      <div className="mcm-hud-segment">
        {OPTIONS.map((opt) => (
          <HudSegmentButton
            key={opt.id}
            compact={compact}
            active={mode === opt.id}
            onClick={() => setMode(opt.id)}
            title={t(opt.hintKey)}
          >
            <span className={`block font-semibold ${compact ? 'text-[10px]' : 'text-xs'}`}>
              {t(opt.labelKey)}
            </span>
            {!compact && (
              <span className="block text-[9px] text-slate-500 mt-0.5 leading-tight normal-case">
                {t(opt.hintKey)}
              </span>
            )}
          </HudSegmentButton>
        ))}
      </div>
    </div>
  );
};
