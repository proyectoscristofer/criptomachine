export type SoundId =
  | 'click'
  | 'tab'
  | 'success'
  | 'error'
  | 'purchase'
  | 'claim'
  | 'fusion'
  | 'evolution'
  | 'repair'
  | 'hover';

const AMBIENT_TRACK_URL = '/sounds/fondo.weba';

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let ambientAudio: HTMLAudioElement | null = null;
let ambientVolume = 0.04;
let introSuppressed = false;
let ambientRefreshCallback: (() => void) | null = null;

export function registerAmbientRefresh(callback: (() => void) | null): void {
  ambientRefreshCallback = callback;
}

/** Silencia música/SFX del juego mientras corre el video de intro. */
export function setIntroAudioSuppressed(suppressed: boolean): void {
  introSuppressed = suppressed;
  if (suppressed) {
    if (ambientAudio) ambientAudio.pause();
    return;
  }
  ambientRefreshCallback?.();
}

export function isIntroAudioSuppressed(): boolean {
  return introSuppressed;
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.35;
    masterGain.connect(ctx.destination);
  }
  return ctx;
}

export async function unlockAudio(): Promise<void> {
  if (introSuppressed) return;
  const ac = getContext();
  if (ac?.state === 'suspended') {
    await ac.resume();
  }
  if (ambientAudio && ambientVolume > 0 && ambientAudio.paused) {
    void ambientAudio.play().catch(() => {});
  }
}

export function setMasterVolume(volume: number) {
  if (masterGain) {
    masterGain.gain.value = Math.max(0, Math.min(1, volume));
  }
}

function tone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.15,
  when = 0
) {
  const ac = getContext();
  if (!ac || !masterGain) return;

  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ac.currentTime + when);
  gain.gain.setValueAtTime(0, ac.currentTime + when);
  gain.gain.linearRampToValueAtTime(volume, ac.currentTime + when + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + duration + 0.05);
}

function noiseBurst(duration: number, volume = 0.08) {
  const ac = getContext();
  if (!ac || !masterGain) return;

  const bufferSize = ac.sampleRate * duration;
  const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2400;
  filter.Q.value = 0.8;
  const gain = ac.createGain();
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  source.start();
}

const sounds: Record<SoundId, () => void> = {
  click: () => {
    tone(880, 0.06, 'square', 0.08);
    tone(1320, 0.04, 'sine', 0.04, 0.02);
  },
  hover: () => tone(600, 0.03, 'sine', 0.03),
  tab: () => {
    tone(440, 0.08, 'sine', 0.1);
    tone(660, 0.1, 'triangle', 0.08, 0.04);
    noiseBurst(0.05, 0.04);
  },
  success: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'sine', 0.1, i * 0.07));
  },
  error: () => {
    tone(180, 0.2, 'sawtooth', 0.12);
    tone(120, 0.25, 'square', 0.08, 0.08);
  },
  purchase: () => {
    tone(392, 0.1, 'square', 0.1);
    tone(587, 0.1, 'square', 0.09, 0.06);
    tone(880, 0.15, 'sine', 0.12, 0.12);
    noiseBurst(0.08, 0.06);
  },
  claim: () => {
    [440, 554, 659, 880].forEach((f, i) => tone(f, 0.14, 'triangle', 0.09, i * 0.05));
    tone(1100, 0.2, 'sine', 0.1, 0.22);
  },
  fusion: () => {
    tone(220, 0.3, 'sawtooth', 0.06);
    [330, 440, 554, 880, 1100].forEach((f, i) => tone(f, 0.15, 'square', 0.08, 0.1 + i * 0.06));
    noiseBurst(0.15, 0.1);
  },
  evolution: () => {
    tone(110, 0.5, 'sawtooth', 0.07);
    [220, 277, 330, 415, 523, 659, 784, 988, 1175].forEach((f, i) =>
      tone(f, 0.18, i % 2 === 0 ? 'square' : 'triangle', 0.09, 0.08 + i * 0.07)
    );
    noiseBurst(0.35, 0.14);
    tone(880, 0.4, 'sine', 0.12, 0.75);
    tone(1320, 0.55, 'sine', 0.1, 0.9);
  },
  repair: () => {
    tone(300, 0.05, 'square', 0.1);
    tone(450, 0.05, 'square', 0.08, 0.06);
    tone(600, 0.08, 'triangle', 0.1, 0.12);
    noiseBurst(0.06, 0.05);
  },
};

export function playTechSound(id: SoundId) {
  if (introSuppressed) return;
  try {
    const ac = getContext();
    if (!ac || ac.state !== 'running') return;
    sounds[id]?.();
  } catch {
    /* ignore */
  }
}

function ensureAmbientAudio(): HTMLAudioElement {
  if (!ambientAudio) {
    ambientAudio = new Audio(AMBIENT_TRACK_URL);
    ambientAudio.loop = true;
    ambientAudio.preload = 'auto';
    ambientAudio.volume = ambientVolume;
  }
  return ambientAudio;
}

export function setAmbientEnabled(enabled: boolean, volume = 0.04): void {
  ambientVolume = Math.max(0, Math.min(1, volume));

  if (introSuppressed) {
    if (ambientAudio) ambientAudio.pause();
    return;
  }

  if (!enabled) {
    if (ambientAudio) {
      ambientAudio.pause();
    }
    return;
  }

  const audio = ensureAmbientAudio();
  audio.volume = ambientVolume;
  void audio.play().catch(() => {
    /* requiere interacción del usuario */
  });
}

export function setAmbientVolume(volume: number): void {
  ambientVolume = Math.max(0, Math.min(1, volume));
  if (ambientAudio) {
    ambientAudio.volume = ambientVolume;
  }
}
