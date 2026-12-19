import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GameShell } from './layout/GameShell';
import { McmLogo } from './branding/McmLogo';
import {
  allowsDesktopPlay,
  canPlayGame,
  isInstalledPwa,
  isDesktopPlaySession,
  isMobileDevice,
  isPwaGateBypassed,
} from '../utils/mobilePwa';
import { useMobileGameMode } from '../hooks/useMobileGameMode';
import {
  ANDROID_INSTALL_STEPS,
  IOS_INSTALL_STEPS,
  installScreenshotUrl,
} from '../config/installGuide';

import { GAME_APP_PATH, getGameSiteUrl } from '../config/siteUrls';

const GAME_URL = `${getGameSiteUrl()}${GAME_APP_PATH}`;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type MobilePlatform = 'android' | 'ios' | 'other';

function detectPlatform(): MobilePlatform {
  const ua = navigator.userAgent;
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) && !(window as Window & { MSStream?: unknown }).MSStream;
  if (isIos) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'other';
}

function GateShell({ children, install }: { children: React.ReactNode; install?: boolean }) {
  return (
    <GameShell>
      <div className="mcm-gate-screen">
        <div
          className={`mcm-gate-card mcm-glass rounded-2xl border border-cyan-500/20 p-5 sm:p-8 text-center${
            install ? ' mcm-gate-card--install max-w-xl' : ' max-w-xl'
          }`}
        >
          {children}
        </div>
      </div>
    </GameShell>
  );
}

function DesktopBlock() {
  const { t } = useTranslation();

  return (
    <GateShell>
      <div className="text-5xl mb-4" aria-hidden>
        📱
      </div>
      <h1 className="font-display text-xl font-bold text-white mb-3">
        {t('gates.pwa.desktopTitle')}
      </h1>
      <p className="text-slate-400 text-sm leading-relaxed text-left">{t('gates.pwa.desktopBody')}</p>
      <p className="mt-4 text-cyan-300 text-sm font-mono break-all">{GAME_URL}</p>
    </GateShell>
  );
}

function InstallCta({
  platform,
  canNativeInstall,
  onInstall,
  installing,
}: {
  platform: MobilePlatform;
  canNativeInstall: boolean;
  onInstall: () => void;
  installing: boolean;
}) {
  const { t } = useTranslation();
  const isIos = platform === 'ios';
  const label = canNativeInstall
    ? t('gates.pwa.installNative')
    : isIos
      ? t('gates.pwa.installIos')
      : t('gates.pwa.installNative');

  const handleClick = () => {
    if (canNativeInstall) {
      void onInstall();
      return;
    }
    document.getElementById('mcm-install-steps')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mcm-install-cta-wrap mb-5">
      <button
        type="button"
        onClick={handleClick}
        disabled={installing}
        className="mcm-install-cta w-full"
        aria-label={label}
      >
        <span className="mcm-install-cta-icon" aria-hidden>
          {isIos ? '⎋' : '📲'}
        </span>
        <span className="mcm-install-cta-text">
          <span className="mcm-install-cta-title">
            {installing ? t('gates.pwa.installing') : label}
          </span>
          <span className="mcm-install-cta-sub">
            {canNativeInstall
              ? t('gates.pwa.installSubNative')
              : isIos
                ? t('gates.pwa.installSubIos')
                : t('gates.pwa.installSubAndroid')}
          </span>
        </span>
      </button>
    </div>
  );
}

function InstallSteps({ platform }: { platform: MobilePlatform }) {
  const { t } = useTranslation();

  if (platform === 'android') {
    const steps = ['s1', 's2', 's3', 's4'] as const;
    const images = ANDROID_INSTALL_STEPS;
    return (
      <div id="mcm-install-steps" className="mt-4 text-left space-y-4 scroll-mt-4">
        <p className="text-[10px] uppercase tracking-wider text-cyan-400/90 font-semibold">
          {t('gates.pwa.androidTitle')}
        </p>
        <ol className="space-y-6 list-none">
          {steps.map((step, index) => (
            <li key={step} className="mcm-install-step-card">
              <div className="mcm-install-step-copy flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-bold flex items-center justify-center">
                  {index + 1}
                </span>
                <span className="text-sm text-slate-300 leading-relaxed pt-0.5">
                  {t(`gates.pwa.androidSteps.${step}`)}
                  {step === 's1' && (
                    <>
                      {' '}
                      <span className="text-cyan-300 font-mono text-xs break-all">{GAME_URL}</span>
                    </>
                  )}
                </span>
              </div>
              <div className="mcm-install-step-media">
                <img
                  src={installScreenshotUrl(images[index])}
                  alt={t(`gates.pwa.androidSteps.${step}`)}
                  className="mcm-install-step-shot w-full max-w-[200px] mx-auto rounded-xl border border-white/10 shadow-lg"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (platform === 'ios') {
    const steps = ['s1', 's2', 's3', 's4'] as const;
    const images = IOS_INSTALL_STEPS;
    return (
      <div id="mcm-install-steps" className="mt-4 text-left space-y-4 scroll-mt-4">
        <p className="text-[10px] uppercase tracking-wider text-purple-400/90 font-semibold">
          {t('gates.pwa.iosTitle')}
        </p>
        <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2">
          {t('gates.pwa.iosSafariWarning')}
        </p>
        <ol className="space-y-6 list-none">
          {steps.map((step, index) => (
            <li key={step} className="mcm-install-step-card">
              <div className="mcm-install-step-copy flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-purple-500/20 text-purple-300 text-xs font-bold flex items-center justify-center">
                  {index + 1}
                </span>
                <span className="text-sm text-slate-300 leading-relaxed pt-0.5">
                  {t(`gates.pwa.iosSteps.${step}`)}
                  {step === 's1' && (
                    <>
                      {' '}
                      <span className="text-cyan-300 font-mono text-xs break-all">{GAME_URL}</span>
                    </>
                  )}
                </span>
              </div>
              <div className="mcm-install-step-media">
                <img
                  src={installScreenshotUrl(images[index])}
                  alt={t(`gates.pwa.iosSteps.${step}`)}
                  className="mcm-install-step-shot w-full max-w-[200px] mx-auto rounded-xl border border-white/10 shadow-lg"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div id="mcm-install-steps" className="mt-2 text-left text-sm text-slate-400 space-y-2 scroll-mt-4">
      <p>{t('gates.pwa.otherHint')}</p>
    </div>
  );
}

function InstallPrompt() {
  const { t } = useTranslation();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installing, setInstalling] = useState(false);
  const platform = detectPlatform();

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
    } finally {
      setInstalling(false);
      setDeferredPrompt(null);
    }
  };

  const canNativeInstall = Boolean(deferredPrompt);

  return (
    <GateShell install>
      <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-400/90 font-semibold mb-3">
        {t('gates.pwa.step')}
      </p>

      <InstallCta
        platform={platform}
        canNativeInstall={canNativeInstall}
        onInstall={handleInstall}
        installing={installing}
      />

      <McmLogo size={72} className="mb-2 border border-cyan-500/25 shadow-[var(--shadow-neon-cyan)]" />
      <h1 className="font-display text-xl font-bold text-white mb-2">{t('gates.pwa.installTitle')}</h1>
      <p className="text-slate-400 text-sm leading-relaxed">{t('gates.pwa.installBody')}</p>

      <InstallSteps platform={platform} />

      <div className="mcm-install-troubleshoot text-left text-xs text-slate-500 space-y-2">
        <p>{t('gates.pwa.troubleshootNoInstall')}</p>
        <p>{t('gates.pwa.troubleshootWrongName')}</p>
      </div>

      {isInstalledPwa() && (
        <p className="mt-4 text-emerald-400 text-sm">{t('gates.pwa.appDetected')}</p>
      )}
    </GateShell>
  );
}

function RotateDeviceOverlay() {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#030712]/95 p-8 text-center">
      <div className="text-6xl mb-6 animate-pulse" aria-hidden>
        ↻
      </div>
      <h2 className="font-display text-2xl font-bold text-white mb-2">{t('gates.pwa.rotateTitle')}</h2>
      <p className="text-slate-400 text-sm max-w-xs">{t('gates.pwa.rotateBody')}</p>
    </div>
  );
}

export const MobileInstallGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(canPlayGame);
  const { portrait } = useMobileGameMode();

  useEffect(() => {
    const sync = () => setReady(canPlayGame());
    sync();
    const mq = window.matchMedia('(display-mode: standalone)');
    mq.addEventListener('change', sync);
    window.addEventListener('appinstalled', sync);
    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('appinstalled', sync);
    };
  }, []);

  const playViewportClass = 'mcm-game-viewport mcm-game-viewport--play';

  if (isPwaGateBypassed()) {
    return <div className={playViewportClass}>{children}</div>;
  }

  if (!isMobileDevice()) {
    if (!allowsDesktopPlay()) {
      return <DesktopBlock />;
    }
    return <div className={`${playViewportClass} mcm-desktop-play`}>{children}</div>;
  }

  if (!ready) {
    return <InstallPrompt />;
  }

  return (
    <>
      {portrait && !isDesktopPlaySession() && <RotateDeviceOverlay />}
      <div className={portrait ? 'invisible h-[100dvh] overflow-hidden' : playViewportClass}>
        {children}
      </div>
    </>
  );
};
