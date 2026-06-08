const REFERRAL_STORAGE_KEY = 'mcm_pending_referral';
const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;

export function normalizeReferralNickname(value: string): string | null {
  const trimmed = value.trim();
  return NICKNAME_RE.test(trimmed) ? trimmed : null;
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
