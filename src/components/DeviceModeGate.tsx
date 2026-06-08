import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { GameShell } from './layout/GameShell';
import { Button } from './Button';
import {
  confirmDeviceModeChoice,
  hasDeviceModeBeenChosen,
  setDeviceMode,
  subscribeDeviceModeReady,
  suggestDeviceMode,
  type DeviceMode,
} from '../config/deviceMode';
import { useDeviceMode } from '../hooks/useDeviceMode';

const OPTIONS: {
  id: DeviceMode;
  labelKey: string;
  hintKey: string;
  icon: string;
}[] = [
  {
    id: 'tablet',
    labelKey: 'gates.deviceMode.tablet.label',
    hintKey: 'gates.deviceMode.tablet.hint',
    icon: '📱',
  },
  {
    id: 'smartphone',
    labelKey: 'gates.deviceMode.smartphone.label',
    hintKey: 'gates.deviceMode.smartphone.hint',
    icon: '📲',
  },
];

function readReady(): boolean {
  return hasDeviceModeBeenChosen();
}

function DeviceModePicker() {
  const { t } = useTranslation();
  const { mode, setMode } = useDeviceMode();
  const [draft, setDraft] = useState<DeviceMode>(mode);

  useEffect(() => {
    if (!hasDeviceModeBeenChosen()) {
      const suggested = suggestDeviceMode();
      setDraft(suggested);
      setMode(suggested);
    }
  }, [setMode]);

  const handleContinue = () => {
    setDeviceMode(draft);
    confirmDeviceModeChoice();
  };

  return (
    <GameShell>
      <div className="min-h-[100dvh] flex items-center justify-center p-4 sm:p-6 safe-area-inset">
        <div className="mcm-glass mcm-device-gate max-w-md w-full rounded-2xl border border-cyan-500/25 p-5 sm:p-8 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-400/90 font-semibold mb-2">
            {t('gates.deviceMode.step')}
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white mb-2">
            {t('gates.deviceMode.title')}
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-5">
            {t('gates.deviceMode.body')}
          </p>

          <div className="grid grid-cols-2 gap-3 mb-5">
            {OPTIONS.map((opt) => {
              const active = draft === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraft(opt.id)}
                  className={`mcm-device-gate-card rounded-xl border p-4 text-left transition-all ${
                    active
                      ? 'border-cyan-400/60 bg-cyan-500/15 shadow-[0_0_24px_rgba(34,211,238,0.2)]'
                      : 'border-white/10 bg-black/30 hover:border-white/25'
                  }`}
                  aria-pressed={active}
                >
                  <span className="text-3xl block mb-2" aria-hidden>
                    {opt.icon}
                  </span>
                  <span className="block font-display font-bold text-white text-sm">
                    {t(opt.labelKey)}
                  </span>
                  <span className="block text-[10px] text-slate-400 mt-1 leading-snug">
                    {t(opt.hintKey)}
                  </span>
                </button>
              );
            })}
          </div>

          <Button fullWidth size="lg" onClick={handleContinue}>
            {t('gates.deviceMode.continue')}
          </Button>
        </div>
      </div>
    </GameShell>
  );
}

export const DeviceModeGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ready = useSyncExternalStore(subscribeDeviceModeReady, readReady, () => true);

  if (!ready) {
    return <DeviceModePicker />;
  }

  return <>{children}</>;
};
