import { useSyncExternalStore } from 'react';
import {
  clearEmbedSession,
  isPreviewShellOpen,
  shouldStartMobilePreview,
  setMobilePreviewEnabled,
  subscribePreviewShellOpen,
} from '../config/mobilePreview';

export function usePreviewShellOpen(): boolean {
  return useSyncExternalStore(subscribePreviewShellOpen, isPreviewShellOpen, () => false);
}

export function openPreviewShell(): void {
  setMobilePreviewEnabled(true);
}

export function closePreviewShell(): void {
  setMobilePreviewEnabled(false);
  clearEmbedSession();
}

/** Persiste flag si arranca con VITE_MOBILE_PREVIEW */
export function ensurePreviewShellFlagOnBoot(): void {
  if (shouldStartMobilePreview()) {
    setMobilePreviewEnabled(true);
  }
}
