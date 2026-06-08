import { isEmbedPreview } from '../config/mobilePreview';

const SW_URL = '/sw.js';
const MIN_CHECK_MS = 700;
const UPDATE_DETECT_MS = 2800;

export type AppUpdatePhase = 'checking' | 'downloading' | 'complete' | 'ready';

export interface AppUpdateProgress {
  phase: AppUpdatePhase;
  progress: number;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function getLoadedMainScriptSrc(): string | null {
  const el = document.querySelector('script[src*="/assets/index-"]');
  return el?.getAttribute('src') ?? null;
}

async function htmlHasNewVersion(): Promise<boolean> {
  const current = getLoadedMainScriptSrc();
  if (!current) return false;

  try {
    const res = await fetch(`${window.location.origin}/index.html`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return false;
    const html = await res.text();
    const match = html.match(/\/assets\/index-[^"']+\.js/);
    return Boolean(match && match[0] !== current);
  } catch {
    return false;
  }
}

function waitForWorkerInstalled(worker: ServiceWorker): Promise<void> {
  if (worker.state === 'installed') return Promise.resolve();

  return new Promise((resolve) => {
    const onState = () => {
      if (worker.state === 'installed') {
        worker.removeEventListener('statechange', onState);
        resolve();
      }
    };
    worker.addEventListener('statechange', onState);
  });
}

async function waitForServiceWorkerUpdate(
  reg: ServiceWorkerRegistration
): Promise<boolean> {
  if (reg.waiting && navigator.serviceWorker.controller) return true;

  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(false), UPDATE_DETECT_MS);

    const handleInstalling = (worker: ServiceWorker | null) => {
      if (!worker) return;
      void waitForWorkerInstalled(worker).then(() => {
        window.clearTimeout(timer);
        resolve(true);
      });
    };

    const onFound = () => {
      handleInstalling(reg.installing);
    };

    reg.addEventListener('updatefound', onFound);
    handleInstalling(reg.installing);
  });
}

async function activateWaitingWorker(reg: ServiceWorkerRegistration): Promise<void> {
  if (reg.waiting) {
    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    return;
  }

  if (reg.installing) {
    await waitForWorkerInstalled(reg.installing);
    reg.installing.postMessage({ type: 'SKIP_WAITING' });
  }
}

async function simulateDownload(
  onProgress: (pct: number) => void,
  minMs = 1800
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

async function attachBackgroundUpdateChecks(reg: ServiceWorkerRegistration): Promise<void> {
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
  const safetyTimer = window.setTimeout(() => {
    onProgress({ phase: 'ready', progress: 100 });
  }, 8000);

  const finish = (state: AppUpdateProgress) => {
    window.clearTimeout(safetyTimer);
    onProgress(state);
  };

  if (import.meta.env.DEV || isEmbedPreview()) {
    finish({ phase: 'ready', progress: 100 });
    return;
  }

  onProgress({ phase: 'checking', progress: 0 });
  const checkStarted = performance.now();

  const htmlUpdate = await htmlHasNewVersion();
  let reg: ServiceWorkerRegistration | null = null;
  let swUpdate = false;

  if ('serviceWorker' in navigator) {
    try {
      reg = await navigator.serviceWorker.register(SW_URL, { scope: '/' });
      await reg.update();
      if (navigator.serviceWorker.controller) {
        swUpdate = Boolean(reg.waiting) || (await waitForServiceWorkerUpdate(reg));
      }
      void attachBackgroundUpdateChecks(reg);
    } catch (err) {
      console.warn('Service worker:', err);
    }
  }

  const elapsed = performance.now() - checkStarted;
  if (elapsed < MIN_CHECK_MS) {
    await delay(MIN_CHECK_MS - elapsed);
  }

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
  finish({ phase: 'complete', progress: 100 });
}

export function restartApp(): void {
  window.location.reload();
}

/** @deprecated Usar runAppUpdateFlow desde AppUpdateGate */
export async function initAppUpdate(): Promise<void> {
  await runAppUpdateFlow(() => {});
}
