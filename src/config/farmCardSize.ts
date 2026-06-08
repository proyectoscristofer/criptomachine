export type FarmCardSizeMode = 'normal' | 'compact';

export const FARM_CARD_SIZE_STORAGE_KEY = 'mcm-farm-card-size';
export const FARM_CARD_SIZE_CHANGE_EVENT = 'mcm-farm-card-size-change';
export const FARM_CARD_COMPACT_SCALE = 0.7;

export function getFarmCardSizeMode(): FarmCardSizeMode {
  if (typeof localStorage === 'undefined') return 'normal';
  return localStorage.getItem(FARM_CARD_SIZE_STORAGE_KEY) === 'compact' ? 'compact' : 'normal';
}

export function isFarmCardCompactMode(): boolean {
  return getFarmCardSizeMode() === 'compact';
}

export function setFarmCardSizeMode(mode: FarmCardSizeMode): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(FARM_CARD_SIZE_STORAGE_KEY, mode);
  window.dispatchEvent(new Event(FARM_CARD_SIZE_CHANGE_EVENT));
}

export function subscribeFarmCardSize(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(FARM_CARD_SIZE_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(FARM_CARD_SIZE_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
