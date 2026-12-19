import { useEffect } from 'react';
import { setIntroAudioSuppressed } from '../../audio/techSounds';

/** Bloquea música/SFX del juego mientras el intro (video o patrocinadores) está activo. */
export function IntroAudioGate({ active }: { active: boolean }) {
  useEffect(() => {
    setIntroAudioSuppressed(active);
    return () => {
      setIntroAudioSuppressed(false);
    };
  }, [active]);

  return null;
}
