import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import {
  GAME_INTRO_VIDEO_POSTER,
  GAME_INTRO_VIDEO_SRC,
} from '../../config/gameIntroVideo';

export interface GameIntroVideoScreenProps {
  onComplete: () => void;
}

export const GameIntroVideoScreen: React.FC<GameIntroVideoScreenProps> = ({ onComplete }) => {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);

  const finish = useCallback(() => {
    onComplete();
  }, [onComplete]);

  const startIntro = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = false;
    setMuted(false);
    video.removeAttribute('poster');

    void video
      .play()
      .then(() => {
        setPlaying(true);
      })
      .catch(() => {
        /* Retry on next tap */
      });
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const tryAutoplay = () => {
      video.muted = false;
      void video
        .play()
        .then(() => {
          video.removeAttribute('poster');
          setPlaying(true);
        })
        .catch(() => {
          /* Botón visible hasta que el jugador pulse */
        });
    };

    video.addEventListener('canplay', tryAutoplay);
    if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
      tryAutoplay();
    }

    return () => {
      video.removeEventListener('canplay', tryAutoplay);
    };
  }, []);

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const next = !muted;
    video.muted = next;
    setMuted(next);
  };

  return (
    <div
      className="mcm-game-intro-video fixed inset-0 z-[401] overflow-hidden bg-black"
      role="dialog"
      aria-modal="true"
      aria-label={t('app.introVideo.aria')}
    >
      <video
        ref={videoRef}
        className="mcm-game-intro-video__media"
        src={GAME_INTRO_VIDEO_SRC}
        poster={GAME_INTRO_VIDEO_POSTER}
        playsInline
        preload="auto"
        muted={muted}
        onPlay={() => setPlaying(true)}
        onPlaying={() => setPlaying(true)}
        onEnded={finish}
        onError={finish}
      />

      <button type="button" className="mcm-sponsor-intro-skip" onClick={finish}>
        {t('app.introVideo.skip')}
      </button>

      {playing && (
        <button
          type="button"
          className="mcm-game-intro-video__sound"
          onClick={toggleSound}
          aria-label={muted ? t('app.introVideo.unmute') : t('app.introVideo.mute')}
        >
          {muted ? t('app.introVideo.unmute') : t('app.introVideo.mute')}
        </button>
      )}

      {!playing && (
        <div className="mcm-game-intro-video__tap">
          <Button variant="primary" size="md" sound={false} onClick={startIntro}>
            {t('app.introVideo.tapToPlay')}
          </Button>
        </div>
      )}
    </div>
  );
};
