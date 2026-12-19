import { useEffect, useState } from 'react';
import {
  canPlayGame,
  isDesktopPlaySession,
  isPortraitOrientation,
  tryImmersiveAppMode,
} from '../utils/mobilePwa';

/** Pantalla completa + bloqueo horizontal cuando la app está instalada en móvil */
export function useMobileGameMode() {
  const [portrait, setPortrait] = useState(isPortraitOrientation);

  useEffect(() => {
    if (!canPlayGame()) return;
    if (isDesktopPlaySession()) return;

    const syncOrientation = () => setPortrait(isPortraitOrientation());
    syncOrientation();

    const mq = window.matchMedia('(orientation: portrait)');
    mq.addEventListener('change', syncOrientation);
    window.screen.orientation?.addEventListener('change', syncOrientation);

    tryImmersiveAppMode();

    const onResume = () => tryImmersiveAppMode();
    const onFirstTouch = () => tryImmersiveAppMode();

    window.addEventListener('pageshow', onResume);
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('pointerdown', onFirstTouch, { once: true });
    window.addEventListener('touchend', onFirstTouch, { once: true, passive: true });

    return () => {
      mq.removeEventListener('change', syncOrientation);
      window.screen.orientation?.removeEventListener('change', syncOrientation);
      window.removeEventListener('pageshow', onResume);
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('pointerdown', onFirstTouch);
      window.removeEventListener('touchend', onFirstTouch);
    };
  }, []);

  return { portrait };
}
