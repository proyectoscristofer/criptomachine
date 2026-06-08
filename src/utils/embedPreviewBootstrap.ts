import {
  clearEmbedSession,
  EMBED_QUERY_PARAM,
  EMBED_SESSION_KEY,
  ensureEmbedQueryOnUrl,
  getEmbedDeviceIdFromUrl,
  getPreviewDevice,
  isMobileSimulatorEnabled,
  isRunningInsidePreviewIframe,
  markEmbedSessionActive,
  stripEmbedParamsFromTopWindowUrl,
} from '../config/mobilePreview';

function patchHistoryForEmbed(): void {
  const wrap =
    <T extends (data: unknown, unused: string, url?: string | URL | null) => void>(fn: T) =>
    (data: unknown, unused: string, url?: string | URL | null) => {
      if (url === undefined || url === null) {
        fn.call(history, data, unused, url);
        return;
      }
      const next = new URL(String(url), window.location.origin);
      next.searchParams.set('mcm_embed', '1');
      next.searchParams.set('mcm_device', getEmbedDeviceIdFromUrl());
      fn.call(history, data, unused, next.pathname + next.search + next.hash);
    };

  history.pushState = wrap(history.pushState.bind(history));
  history.replaceState = wrap(history.replaceState.bind(history));
}

/** Aplica viewport y flags antes del primer render (solo embed / iframe) */
export function applyEmbedPreviewBootstrap(): void {
  stripEmbedParamsFromTopWindowUrl();
  if (!isMobileSimulatorEnabled()) {
    clearEmbedSession();
    return;
  }
  if (!isRunningInsidePreviewIframe()) {
    clearEmbedSession();
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const hasEmbed =
    params.get(EMBED_QUERY_PARAM) === '1' ||
    (typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem(EMBED_SESSION_KEY) === '1');
  if (!hasEmbed) return;

  markEmbedSessionActive();
  ensureEmbedQueryOnUrl();
  patchHistoryForEmbed();

  const device = getPreviewDevice(getEmbedDeviceIdFromUrl());
  const html = document.documentElement;

  html.dataset.mcmEmbed = '1';
  html.dataset.mcmDevice = device.id;
  html.dataset.mcmOrientation = 'landscape';
  html.classList.add('mcm-embed-preview');

  html.style.setProperty('--mcm-vw', `${device.width}px`);
  html.style.setProperty('--mcm-vh', `${device.height}px`);
  html.style.setProperty('--mcm-dpr', String(device.dpr));

  const meta = document.querySelector('meta[name="viewport"]');
  if (meta) {
    meta.setAttribute(
      'content',
      `width=${device.width}, height=${device.height}, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover`
    );
  }
}
