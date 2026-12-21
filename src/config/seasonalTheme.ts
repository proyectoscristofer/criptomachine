/**
 * Tema estacional del juego (navidad, etc.).
 * Permite activar/desactivar efectos decorativos (nieve, etc.) y volver
 * a la normalidad en cualquier momento. La preferencia se guarda en
 * localStorage y se puede cambiar en caliente vía evento.
 */

export type SeasonalTheme = 'christmas' | 'none';

export const SEASONAL_THEME_STORAGE_KEY = 'mcm-seasonal-theme';
export const SEASONAL_THEME_CHANGE_EVENT = 'mcm-seasonal-theme-change';

/** Ventana de auto-detección navideña: 1 dic → 6 ene (inclusive). */
const CHRISTMAS_START = { month: 11, day: 1 }; // diciembre (0-indexed)
const CHRISTMAS_END = { month: 0, day: 6 }; // enero

function isChristmasDate(now = new Date()): boolean {
  const m = now.getMonth();
  const d = now.getDate();
  if (m === CHRISTMAS_START.month && d >= CHRISTMAS_START.day) return true;
  if (m === CHRISTMAS_END.month && d <= CHRISTMAS_END.day) return true;
  return false;
}

/** Tema activo: preferencia guardada, o auto-detección por fecha si no hay. */
export function getSeasonalTheme(): SeasonalTheme {
  if (typeof localStorage === 'undefined') return 'none';
  const stored = localStorage.getItem(SEASONAL_THEME_STORAGE_KEY);
  if (stored === 'christmas' || stored === 'none') return stored;
  return isChristmasDate() ? 'christmas' : 'none';
}

export function isChristmasTheme(): boolean {
  return getSeasonalTheme() === 'christmas';
}

/** Aplica el tema al documento (clase CSS para estilos decorativos). */
export function applySeasonalThemeToDocument(theme: SeasonalTheme): void {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  if (theme === 'christmas') {
    html.classList.add('mcm-christmas');
  } else {
    html.classList.remove('mcm-christmas');
  }
}

/** Cambia el tema y notifica a los suscriptores (efectos en caliente). */
export function setSeasonalTheme(theme: SeasonalTheme): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(SEASONAL_THEME_STORAGE_KEY, theme);
  applySeasonalThemeToDocument(theme);
  window.dispatchEvent(new Event(SEASONAL_THEME_CHANGE_EVENT));
}

/** Suscripción a cambios de tema (mismo proceso + otras pestañas). */
export function subscribeSeasonalTheme(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(SEASONAL_THEME_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(SEASONAL_THEME_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

/** Inicializa el tema desde storage al arrancar. */
export function initSeasonalThemeFromStorage(): void {
  applySeasonalThemeToDocument(getSeasonalTheme());
}
