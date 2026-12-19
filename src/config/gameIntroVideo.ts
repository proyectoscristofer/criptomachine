/** Intro cinematic shown once per app open, before sponsor slides. */
export function isGameIntroVideoEnabled(): boolean {
  return import.meta.env.VITE_GAME_INTRO_VIDEO !== 'false';
}

const customUrl = import.meta.env.VITE_GAME_INTRO_VIDEO_URL?.trim();

/** Served from public/intro/ (Vite static assets). */
export const GAME_INTRO_VIDEO_SRC = customUrl || '/intro/game-intro.mp4';

export const GAME_INTRO_VIDEO_POSTER = '/intro/game-intro-poster.jpg';
