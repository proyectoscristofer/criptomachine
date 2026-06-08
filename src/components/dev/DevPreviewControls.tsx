import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import {
  isMobileSimulatorEnabled,
  isEmbedPreview,
  isRunningInsidePreviewIframe,
} from '../../config/mobilePreview';
import {
  closePreviewShell,
  openPreviewShell,
  usePreviewShellOpen,
} from '../../hooks/usePreviewShellOpen';

/** Barra fija en desarrollo: siempre visible para abrir/cerrar el simulador */
export function DevPreviewControls() {
  const { t } = useTranslation();
  const shellOpen = usePreviewShellOpen();

  if (!isMobileSimulatorEnabled() || isEmbedPreview() || isRunningInsidePreviewIframe()) {
    return null;
  }

  const bar = (
    <div
      className="mcm-dev-preview-bar fixed top-0 left-0 right-0 z-[2147483647] flex items-center justify-center gap-3 px-3 py-2.5 min-h-[52px] bg-[#0c4a6e] border-b-2 border-cyan-400 shadow-[0_4px_24px_rgba(0,0,0,0.5)] pointer-events-auto"
      role="toolbar"
      aria-label={t('dev.previewToolsAria')}
    >
      <span className="text-[10px] uppercase tracking-widest text-slate-500 hidden sm:inline">
        Dev
      </span>
      {shellOpen ? (
        <>
          <span className="text-xs text-cyan-300/90 font-medium">{t('dev.simulatorActive')}</span>
          <button
            type="button"
            onClick={closePreviewShell}
            className="rounded-lg bg-red-600/90 hover:bg-red-500 text-white text-xs font-semibold px-4 py-2 border border-red-400/50"
          >
            {t('dev.closeSimulator')}
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={openPreviewShell}
          className="rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-bold px-5 py-2.5 shadow-[0_0_24px_rgba(34,211,238,0.45)] border border-cyan-300/60 animate-mcm-pulse-glow"
        >
          📱 {t('dev.openLandscapePreview')}
        </button>
      )}
    </div>
  );

  return createPortal(bar, document.body);
}

/** FAB de respaldo (esquina inferior derecha) */
export function DevPreviewFab() {
  const { t } = useTranslation();
  const shellOpen = usePreviewShellOpen();

  if (!isMobileSimulatorEnabled() || isEmbedPreview() || shellOpen) {
    return null;
  }

  return createPortal(
    <button
      type="button"
      onClick={openPreviewShell}
      className="fixed bottom-6 right-6 z-[2147483646] rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-bold px-5 py-3 shadow-[0_0_28px_rgba(34,211,238,0.55)] border-2 border-cyan-200/80 pointer-events-auto"
      aria-label={t('dev.openLandscapePreview')}
    >
      📱 Móvil
    </button>,
    document.body
  );
}
