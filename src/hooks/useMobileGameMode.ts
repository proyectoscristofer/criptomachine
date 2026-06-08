import { useEffect, useState } from 'react';
import {
  canPlayGame,
  enterFullscreen,
  isDesktopPlaySession,
  isPortraitOrientation,
  lockLandscapeOrientation,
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

    void lockLandscapeOrientation();

    const onFirstTouch = () => {
      void enterFullscreen();
      void lockLandscapeOrientation();
    };
    window.addEventListener('pointerdown', onFirstTouch, { once: true });

    return () => {
      mq.removeEventListener('change', syncOrientation);
      window.screen.orientation?.removeEventListener('change', syncOrientation);
      window.removeEventListener('pointerdown', onFirstTouch);
    };
  }, []);

  return { portrait };
}
