import { isEmbedPreview } from '../config/mobilePreview';

const SW_URL = '/sw.js';
const MIN_CHECK_MS = 400;
const SW_CHECK_TIMEOUT_MS = 2_000;
const SAFETY_TIMEOUT_MS = 3_500;

export type AppUpdatePhase = 'checking' | 'downloading' | 'complete' | 'ready';

export interface AppUpdateProgress {
  phase: AppUpdatePhase;
  progress: number;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([promise, delay(ms).then(() => fallback)]);
}

function getLoadedMainScriptSrc(): string | null {
  const el = document.querySelector('script[src*="/assets/index-"]');
  return el?.getAttribute('src') ?? null;
}

function normalizeAssetPath(src: string | null): string | null {
  if (!src) return null;
  try {
    return new URL(src, window.location.origin).pathname;
  } catch {
    return src.startsWith('/') ? src : `/${src}`;
  }
}

async function fetchIndexHtml(timeoutMs: number): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${window.location.origin}/index.html`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

async function htmlHasNewVersion(): Promise<boolean> {
  const current = normalizeAssetPath(getLoadedMainScriptSrc());
  if (!current) return false;

  const html = await fetchIndexHtml(SW_CHECK_TIMEOUT_MS);
  if (!html) return false;

  const match = html.match(/\/assets\/index-[^"']+\.js/);
  if (!match) return false;
  return match[0] !== current;
}

async function activateWaitingWorker(reg: ServiceWorkerRegistration): Promise<void> {
  if (reg.waiting) {
    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    return;
  }

  if (reg.installing) {
    await withTimeout(
      new Promise<void>((resolve) => {
        const worker = reg.installing!;
        if (worker.state === 'installed') {
          resolve();
          return;
        }
        const onState = () => {
          if (worker.state === 'installed') {
            worker.removeEventListener('statechange', onState);
            resolve();
          }
        };
        worker.addEventListener('statechange', onState);
      }),
      SW_CHECK_TIMEOUT_MS,
      undefined
    );
    reg.installing?.postMessage({ type: 'SKIP_WAITING' });
  }
}

async function simulateDownload(
  onProgress: (pct: number) => void,
  minMs = 1_800
): Promise<void> {
  const started = performance.now();
  let pct = 0;

  while (pct < 100) {
    const elapsed = performance.now() - started;
    const timeRatio = Math.min(1, elapsed / minMs);
    const next = Math.min(100, Math.round(timeRatio * 100));
    if (next !== pct) {
      pct = next;
      onProgress(pct);
    }
    if (pct >= 100) break;
    await delay(40);
  }

  onProgress(100);
}

function attachBackgroundUpdateChecks(reg: ServiceWorkerRegistration): void {
  const runUpdateCheck = () => {
    void reg.update().catch(() => {});
  };

  window.addEventListener('focus', runUpdateCheck);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') runUpdateCheck();
  });
  window.addEventListener('pageshow', (ev) => {
    if (ev.persisted) runUpdateCheck();
  });
}

/**
 * Flujo visual al abrir la app: verificar → descargar (simulado) → reinicio manual.
 */
export async function runAppUpdateFlow(
  onProgress: (state: AppUpdateProgress) => void
): Promise<void> {
  let finished = false;

  const finish = (state: AppUpdateProgress) => {
    if (finished) return;
    finished = true;
    window.clearTimeout(safetyTimer);
    onProgress(state);
  };

  const safetyTimer = window.setTimeout(() => {
    finish({ phase: 'ready', progress: 100 });
  }, SAFETY_TIMEOUT_MS);

  if (import.meta.env.DEV || isEmbedPreview()) {
    finish({ phase: 'ready', progress: 100 });
    return;
  }

  onProgress({ phase: 'checking', progress: 0 });
  const checkStarted = performance.now();

  const htmlUpdatePromise = htmlHasNewVersion();
  let reg: ServiceWorkerRegistration | null = null;
  let swUpdate = false;

  if ('serviceWorker' in navigator) {
    try {
      reg = await withTimeout(
        navigator.serviceWorker.register(SW_URL, { scope: '/' }),
        SW_CHECK_TIMEOUT_MS,
        null
      );
      if (reg) {
        void attachBackgroundUpdateChecks(reg);
        await withTimeout(reg.update(), SW_CHECK_TIMEOUT_MS, undefined);
        swUpdate = Boolean(reg.waiting && navigator.serviceWorker.controller);
      }
    } catch (err) {
      console.warn('Service worker:', err);
    }
  }

  const htmlUpdate = await htmlUpdatePromise;

  const elapsed = performance.now() - checkStarted;
  if (elapsed < MIN_CHECK_MS) {
    await delay(MIN_CHECK_MS - elapsed);
  }

  if (finished) return;

  const hasUpdate = htmlUpdate || swUpdate;

  if (!hasUpdate) {
    finish({ phase: 'ready', progress: 100 });
    return;
  }

  onProgress({ phase: 'downloading', progress: 0 });

  const downloadTasks: Promise<void>[] = [
    simulateDownload((pct) => onProgress({ phase: 'downloading', progress: pct })),
  ];

  if (reg) {
    downloadTasks.push(activateWaitingWorker(reg));
  }

  await Promise.all(downloadTasks);
  if (finished) return;
  finish({ phase: 'complete', progress: 100 });
}

export function restartApp(): void {
  window.location.reload();
}

/** @deprecated Usar runAppUpdateFlow desde AppUpdateGate */
export async function initAppUpdate(): Promise<void> {
  await runAppUpdateFlow(() => {});
}
