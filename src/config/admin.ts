import { DEV_PLAYER_EMAIL, DEV_PLAYER_UID } from './devMode';

/** Client hint — server enforces via Cloud Functions (see functions/src/config/adminConfig.ts). */
export const DEFAULT_ADMIN_EMAILS = ['admin@gmail.com'];

function parseEmailList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/** Client-side hint only — server enforces admin via Cloud Functions */
export const CLIENT_ADMIN_EMAILS = [
  ...new Set([...DEFAULT_ADMIN_EMAILS, ...parseEmailList(import.meta.env.VITE_ADMIN_EMAILS)]),
];

export const DEV_ADMIN_ENABLED =
  !import.meta.env.PROD && import.meta.env.VITE_DEV_ADMIN === 'true';

export function isClientAdminCandidate(
  uid: string | undefined,
  email: string | undefined | null
): boolean {
  if (DEV_ADMIN_ENABLED) return true;
  const normalized = (email ?? '').trim().toLowerCase();
  if (normalized && CLIENT_ADMIN_EMAILS.includes(normalized)) return true;
  const uidList = parseEmailList(import.meta.env.VITE_ADMIN_UIDS);
  if (uid && uidList.includes(uid)) return true;
  if (DEV_ADMIN_ENABLED && uid === DEV_PLAYER_UID) return true;
  if (DEV_ADMIN_ENABLED && normalized === DEV_PLAYER_EMAIL) return true;
  return false;
}
