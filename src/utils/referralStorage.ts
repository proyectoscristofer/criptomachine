import { GAME_APP_PATH, getPublicGameSiteUrl } from '../config/siteUrls';

const REFERRAL_STORAGE_KEY = 'mcm_pending_referral';
const REFERRAL_LOCKED_KEY = 'mcm_referral_locked';
const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;

export function normalizeReferralNickname(value: string): string | null {
  const trimmed = value.trim();
  return NICKNAME_RE.test(trimmed) ? trimmed : null;
}

export function readRegisterIntentFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('register') === '1' || params.get('register') === 'true') return true;
  return readReferralFromUrl() !== null;
}

export function isReferralFieldLocked(): boolean {
  if (typeof sessionStorage === 'undefined') return false;
  return sessionStorage.getItem(REFERRAL_LOCKED_KEY) === '1';
}

export function setReferralFieldLocked(locked: boolean): void {
  if (typeof sessionStorage === 'undefined') return;
  if (locked) {
    sessionStorage.setItem(REFERRAL_LOCKED_KEY, '1');
  } else {
    sessionStorage.removeItem(REFERRAL_LOCKED_KEY);
  }
}

/** Guarda ?ref= de la URL en localStorage; bloquea el campo si viene del enlace de invitación. */
export function captureReferralFromUrl(): string | null {
  const fromUrl = readReferralFromUrl();
  if (!fromUrl) return null;
  setStoredReferralNickname(fromUrl);
  setReferralFieldLocked(true);
  return fromUrl;
}

export function buildReferralLink(nickname: string): string | null {
  const normalized = normalizeReferralNickname(nickname);
  if (!normalized) return null;
  const params = new URLSearchParams({
    register: '1',
    ref: normalized,
  });
  return `${getPublicGameSiteUrl()}${GAME_APP_PATH}?${params.toString()}`;
}

export function readReferralFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('ref');
  if (!raw) return null;
  return normalizeReferralNickname(decodeURIComponent(raw));
}

export function getStoredReferralNickname(): string | null {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(REFERRAL_STORAGE_KEY);
  if (!raw) return null;
  return normalizeReferralNickname(raw);
}

export function setStoredReferralNickname(nickname: string): void {
  if (typeof localStorage === 'undefined') return;
  const normalized = normalizeReferralNickname(nickname);
  if (normalized) {
    localStorage.setItem(REFERRAL_STORAGE_KEY, normalized);
  } else {
    localStorage.removeItem(REFERRAL_STORAGE_KEY);
  }
}

export function clearStoredReferralNickname(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(REFERRAL_STORAGE_KEY);
  setReferralFieldLocked(false);
}

/** Pending referrer nickname from URL (?ref=) or registration form (localStorage). */
export function getPendingReferralNickname(ownNickname?: string | null): string | undefined {
  const fromUrl = readReferralFromUrl();
  const fromStorage = getStoredReferralNickname();
  const candidate = fromUrl ?? fromStorage ?? null;
  if (!candidate) return undefined;
  const own = ownNickname?.trim();
  if (own && candidate === own) return undefined;
  return candidate;
}
