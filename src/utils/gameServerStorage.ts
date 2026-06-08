import { isGameServerId, type GameServerId } from '../config/gameServers';

const KEY_PREFIX = 'mcm_game_server_';

function storageKey(uid: string): string {
  return `${KEY_PREFIX}${uid}`;
}

export function getStoredGameServer(uid: string): GameServerId | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(storageKey(uid));
    if (!raw || !isGameServerId(raw)) return null;
    return raw;
  } catch {
    return null;
  }
}

export function setStoredGameServer(uid: string, serverId: GameServerId): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(storageKey(uid), serverId);
  } catch {
    /* ignore quota errors */
  }
}

export function clearStoredGameServer(uid: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(storageKey(uid));
  } catch {
    /* ignore */
  }
}

const SESSION_CONFIRM_PREFIX = 'mcm_game_server_confirmed_';

function sessionConfirmKey(uid: string): string {
  return `${SESSION_CONFIRM_PREFIX}${uid}`;
}

/** Servidor confirmado en esta pestaña tras iniciar sesión */
export function isServerConfirmedForSession(uid: string): boolean {
  if (typeof sessionStorage === 'undefined') return false;
  try {
    return sessionStorage.getItem(sessionConfirmKey(uid)) === '1';
  } catch {
    return false;
  }
}

export function confirmServerForSession(uid: string): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(sessionConfirmKey(uid), '1');
  } catch {
    /* ignore */
  }
}

export function clearServerSessionConfirmation(uid: string): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(sessionConfirmKey(uid));
  } catch {
    /* ignore */
  }
}

/** Llamar tras login/registro para mostrar selección de servidor */
export function prepareServerSelectionAfterLogin(uid: string): void {
  clearServerSessionConfirmation(uid);
}
