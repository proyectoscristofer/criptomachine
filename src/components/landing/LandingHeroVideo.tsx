import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LANDING_HERO_POSTER,
  LANDING_HERO_VIDEOS,
} from '../../config/landingHeroVideos';

const CROSSFADE_LEAD_S = 1;
const FADE_MS = 1000;
const PRELOAD_LEAD_S = 2.5;
const SINGLE_HERO = LANDING_HERO_VIDEOS.length === 1;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function nextPlaylistIndex(current: number): number {
  return (current + 1) % LANDING_HERO_VIDEOS.length;
}

function HeroPoster() {
  return (
    <div
      className="mcm-landing-hero-videos__poster"
      style={{ backgroundImage: `url(${LANDING_HERO_POSTER})` }}
    />
  );
}

/** Un solo clip optimizado: un <video>, poster y loop (carga mínima). */
function SingleHeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [staticHero, setStaticHero] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (staticHero) return;
    const el = ref.current;
    if (!el) return;

    const onCanPlay = () => {
      setVideoReady(true);
      void el.play().catch(() => setStaticHero(true));
    };

    el.addEventListener('canplay', onCanPlay);
    if (el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) onCanPlay();

    return () => el.removeEventListener('canplay', onCanPlay);
  }, [staticHero]);

  if (staticHero) {
    return (
      <div
        className="mcm-landing-hero-bg mcm-landing-hero-bg--poster"
        style={{ backgroundImage: `url(${LANDING_HERO_POSTER})` }}
        aria-hidden
      />
    );
  }

  return (
    <div className="mcm-landing-hero-videos" aria-hidden>
      <HeroPoster />
      <div className="mcm-landing-hero-video-frame">
        <video
          ref={ref}
          className={`mcm-landing-hero-video${videoReady ? ' is-visible' : ''}`}
          src={LANDING_HERO_VIDEOS[0]}
          muted
          playsInline
          autoPlay
          loop
          preload="auto"
          poster={LANDING_HERO_POSTER}
        />
      </div>
    </div>
  );
}

function PlaylistHeroVideo() {
  const [activeSlot, setActiveSlot] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [staticHero, setStaticHero] = useState(() => prefersReducedMotion());

  const refs = [useRef<HTMLVideoElement>(null), useRef<HTMLVideoElement>(null)];
  const activeSlotRef = useRef(0);
  const playlistIndexRef = useRef(0);
  const loadedIndexRef = useRef<[number | null, number | null]>([null, null]);
  const advancingRef = useRef(false);

  const inactiveSlot = (slot: number) => 1 - slot;

  const loadClip = useCallback((slot: number, index: number) => {
    const el = refs[slot].current;
    if (!el) return;
    if (loadedIndexRef.current[slot] === index) return;

    el.src = LANDING_HERO_VIDEOS[index];
    el.load();
    loadedIndexRef.current[slot] = index;
  }, [refs]);

  const tryAdvance = useCallback(() => {
    if (advancingRef.current) return;

    const fromSlot = activeSlotRef.current;
    const toSlot = inactiveSlot(fromSlot);
    const nextIndex = nextPlaylistIndex(playlistIndexRef.current);
    const fromEl = refs[fromSlot].current;
    const toEl = refs[toSlot].current;

    if (!toEl) return;

    advancingRef.current = true;
    loadClip(toSlot, nextIndex);

    const startCrossfade = () => {
      toEl.currentTime = 0;
      void toEl
        .play()
        .then(() => {
          playlistIndexRef.current = nextIndex;
          activeSlotRef.current = toSlot;
          setActiveSlot(toSlot);
          if (fromEl) fromEl.pause();

          window.setTimeout(() => {
            advancingRef.current = false;
          }, FADE_MS);
        })
        .catch(() => {
          advancingRef.current = false;
        });
    };

    if (toEl.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
      startCrossfade();
      return;
    }

    const onReady = () => {
      toEl.removeEventListener('canplay', onReady);
      startCrossfade();
    };
    toEl.addEventListener('canplay', onReady);
  }, [loadClip, refs]);

  const onSlotTimeUpdate = useCallback(
    (slot: number) => {
      const el = refs[slot].current;
      if (!el || activeSlotRef.current !== slot) return;
      if (advancingRef.current || !el.duration || Number.isNaN(el.duration)) return;

      const remaining = el.duration - el.currentTime;
      const nextIndex = nextPlaylistIndex(playlistIndexRef.current);

      if (remaining <= PRELOAD_LEAD_S) {
        loadClip(inactiveSlot(slot), nextIndex);
      }

      if (remaining <= CROSSFADE_LEAD_S) {
        tryAdvance();
      }
    },
    [loadClip, refs, tryAdvance]
  );

  useEffect(() => {
    if (staticHero) return;

    const cleanups: Array<() => void> = [];

    refs.forEach((ref, slot) => {
      const el = ref.current;
      if (!el) return;

      const onTimeUpdate = () => onSlotTimeUpdate(slot);
      const onEnded = () => {
        if (activeSlotRef.current === slot) tryAdvance();
      };

      el.addEventListener('timeupdate', onTimeUpdate);
      el.addEventListener('ended', onEnded);
      cleanups.push(() => {
        el.removeEventListener('timeupdate', onTimeUpdate);
        el.removeEventListener('ended', onEnded);
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, [onSlotTimeUpdate, refs, staticHero, tryAdvance]);

  useEffect(() => {
    if (staticHero) return;

    activeSlotRef.current = 0;
    playlistIndexRef.current = 0;
    loadedIndexRef.current = [null, null];

    loadClip(0, 0);
    const el = refs[0].current;
    if (!el) return;

    const onCanPlay = () => {
      setVideoReady(true);
      void el.play().catch(() => setStaticHero(true));
      if (LANDING_HERO_VIDEOS.length > 1) {
        loadClip(1, 1);
      }
    };

    el.addEventListener('canplay', onCanPlay);
    if (el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) onCanPlay();

    return () => el.removeEventListener('canplay', onCanPlay);
  }, [loadClip, refs, staticHero]);

  if (staticHero) {
    return (
      <div
        className="mcm-landing-hero-bg mcm-landing-hero-bg--poster"
        style={{ backgroundImage: `url(${LANDING_HERO_POSTER})` }}
        aria-hidden
      />
    );
  }

  return (
    <div className="mcm-landing-hero-videos" aria-hidden>
      <HeroPoster />
      <div className="mcm-landing-hero-video-frame">
        {[0, 1].map((slot) => {
          const isActive = activeSlot === slot;
          const showClip = isActive && (videoReady || playlistIndexRef.current > 0);
          return (
            <video
              key={slot}
              ref={refs[slot]}
              className={`mcm-landing-hero-video${showClip ? ' is-visible' : ''}`}
              muted
              playsInline
              autoPlay={slot === 0}
              preload={slot === 0 ? 'auto' : 'metadata'}
              poster={slot === 0 ? LANDING_HERO_POSTER : undefined}
            />
          );
        })}
      </div>
    </div>
  );
}

export function LandingHeroVideo() {
  if (SINGLE_HERO) return <SingleHeroVideo />;
  return <PlaylistHeroVideo />;
}
