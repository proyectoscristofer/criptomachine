import type { SoundId } from '../audio/techSounds';

export type SoundChannel = 'background' | 'game' | 'alerts';

export const SOUND_CHANNEL_LABELS: Record<SoundChannel, string> = {
  background: 'Música de fondo',
  game: 'Música del juego',
  alerts: 'Música de alertas',
};

const GAME_SOUNDS = new Set<SoundId>([
  'click',
  'tab',
  'purchase',
  'claim',
  'fusion',
  'evolution',
  'repair',
  'hover',
]);

const ALERT_SOUNDS = new Set<SoundId>(['success', 'error']);

export function getSoundChannel(id: SoundId): SoundChannel {
  if (ALERT_SOUNDS.has(id)) return 'alerts';
  if (GAME_SOUNDS.has(id)) return 'game';
  return 'game';
}
