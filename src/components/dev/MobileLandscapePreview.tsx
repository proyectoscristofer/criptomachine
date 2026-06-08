import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  buildEmbedPreviewUrl,
  getPreviewDevice,
  getStoredPreviewDeviceId,
  isMobileSimulatorEnabled,
  isEmbedPreview,
  MOBILE_LANDSCAPE_DEVICES,
  setStoredPreviewDeviceId,
} from '../../config/mobilePreview';
import {
  closePreviewShell,
  ensurePreviewShellFlagOnBoot,
  usePreviewShellOpen,
} from '../../hooks/usePreviewShellOpen';

const TOOLBAR_H = 56;
const STAGE_PAD = 20;
const BEZEL = 10;
const DEV_BAR_H = 48;

interface MobileLandscapePreviewProps {
  children: React.ReactNode;
}

export const MobileLandscapePreview: React.FC<MobileLandscapePreviewProps> = ({ children }) => {
  const { t } = useTranslation();
  const shellOpen = usePreviewShellOpen();
  const [deviceId, setDeviceId] = useState(getStoredPreviewDeviceId);
  const [hostSize, setHostSize] = useState({ w: window.innerWidth, h: window.innerHeight });

  const device = useMemo(() => getPreviewDevice(deviceId), [deviceId]);
  const embedSrc = useMemo(() => buildEmbedPreviewUrl(deviceId), [deviceId]);

  const frameW = device.width + BEZEL * 2;
  const frameH = device.height + BEZEL * 2;

  useEffect(() => {
    ensurePreviewShellFlagOnBoot();
  }, []);

  useEffect(() => {
    const onResize = () => setHostSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const pickDevice = useCallback((id: string) => {
    setDeviceId(id);
    setStoredPreviewDeviceId(id);
  }, []);

  const scale = useMemo(() => {
    const availW = hostSize.w - STAGE_PAD * 2;
    const availH = hostSize.h - TOOLBAR_H - STAGE_PAD - DEV_BAR_H;
    return Math.min(availW / frameW, availH / frameH, 1);
  }, [hostSize, frameW, frameH]);

  if (!isMobileSimulatorEnabled() || isEmbedPreview()) {
    return <>{children}</>;
  }

  if (!shellOpen) {
    return <>{children}</>;
  }

  return (
    <>
      <div
        className="mcm-dev-preview-host fixed inset-0 z-[2147483645] flex flex-col bg-[#070b14] text-slate-200 pt-12"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <header
          className="shrink-0 flex flex-wrap items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 border-b border-white/10 bg-[#0f172a]"
          style={{ minHeight: TOOLBAR_H }}
        >
          <span className="font-display text-xs sm:text-sm font-bold text-cyan-300">
            {t('dev.landscapePreview')}
          </span>

          <select
            value={deviceId}
            onChange={(e) => pickDevice(e.target.value)}
            onPointerDown={(e) => e.stopPropagation()}
            className="rounded-lg bg-slate-900 border border-white/15 px-2 py-1 text-white text-xs max-w-[200px] sm:max-w-none"
          >
            {MOBILE_LANDSCAPE_DEVICES.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label} · {d.width}×{d.height}
              </option>
            ))}
          </select>

          <span className="text-[10px] font-mono text-slate-500">
            {device.width}×{device.height}px · {Math.round(scale * 100)}%
          </span>

          <div className="flex-1" />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closePreviewShell();
            }}
            className="text-xs rounded-lg px-3 py-1.5 border border-red-500/40 text-red-200 hover:bg-red-500/10"
          >
            {t('dev.closeSimulator')}
          </button>
        </header>

        <div
          className="flex-1 flex items-center justify-center overflow-hidden p-4 min-h-0"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div
            className="mcm-dev-preview-frame-wrap pointer-events-auto"
            style={{
              width: frameW,
              height: frameH,
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
            }}
          >
            <div className="relative w-full h-full rounded-[1.35rem] border-[10px] border-slate-800 bg-black shadow-[0_0_80px_rgba(34,211,238,0.15)]">
              <div
                className="absolute top-0 left-1/2 -translate-x-1/2 w-[22%] h-3.5 bg-slate-800 rounded-b-lg z-10 pointer-events-none"
                aria-hidden
              />
              <iframe
                key={deviceId}
                title={`Preview ${device.label}`}
                src={embedSrc}
                width={device.width}
                height={device.height}
                className="block rounded-[0.5rem] bg-[#030712]"
                style={{ width: device.width, height: device.height, border: 'none' }}
                sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads"
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
