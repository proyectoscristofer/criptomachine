/** Si true al arrancar, entra directo en partida local sin pantalla de login (nunca en producción) */
export const SKIP_AUTH =
  !import.meta.env.PROD && import.meta.env.VITE_SKIP_AUTH === 'true';

export const DEV_PLAYER_UID = 'local-dev-player';
export const DEV_PLAYER_EMAIL = 'jugador@local.dev';

/** Saldo MCM al crear o reiniciar una cuenta en modo local */
export const DEV_INITIAL_BALANCE_MCM = 500;

/** Cupones de energía al crear o reiniciar una cuenta en modo local */
export const DEV_INITIAL_COUPONS = 3;

const LOCAL_SESSION_KEY = 'mcm-local-session';

/** Partida en localStorage (elegida en login o VITE_SKIP_AUTH) */
export function isLocalSession(): boolean {
  if (typeof sessionStorage === 'undefined') return SKIP_AUTH;
  return sessionStorage.getItem(LOCAL_SESSION_KEY) === '1' || SKIP_AUTH;
}

export function enableLocalSession(): void {
  sessionStorage.setItem(LOCAL_SESSION_KEY, '1');
}

export function disableLocalSession(): void {
  sessionStorage.removeItem(LOCAL_SESSION_KEY);
}
