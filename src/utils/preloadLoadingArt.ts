import { LOADING_ART_URLS } from '../config/loadingScreens';

const ready = new Set<string>();
const pending = new Map<string, Promise<void>>();

function loadImage(url: string): Promise<void> {
  if (ready.has(url)) return Promise.resolve();
  const existing = pending.get(url);
  if (existing) return existing;

  const promise = new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      ready.add(url);
      pending.delete(url);
      resolve();
    };
    img.onerror = () => {
      pending.delete(url);
      reject(new Error(`Failed to preload loading art: ${url}`));
    };
    img.src = url;
  });

  pending.set(url, promise);
  return promise;
}

/** Preload all locale loading images (post–server-select screens). */
export function preloadLoadingArt(): Promise<void[]> {
  return Promise.all(LOADING_ART_URLS.map((url) => loadImage(url).catch(() => undefined)));
}

export function isLoadingArtReady(url: string): boolean {
  return ready.has(url);
}

export function waitForLoadingArt(url: string): Promise<void> {
  if (ready.has(url)) return Promise.resolve();
  return loadImage(url);
}

void preloadLoadingArt();
