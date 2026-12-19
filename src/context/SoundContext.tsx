import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { SoundId } from '../audio/techSounds';
import {
  isIntroAudioSuppressed,
  playTechSound,
  registerAmbientRefresh,
  setAmbientEnabled,
  setAmbientVolume,
  setMasterVolume,
  unlockAudio,
} from '../audio/techSounds';
import { getSoundChannel, type SoundChannel } from '../config/soundChannels';

const STORAGE_MUTED = 'mcm-sound-muted';
const STORAGE_VOLUME = 'mcm-sound-volume';
const STORAGE_CHANNEL = 'mcm-sound-channels';

type ChannelState = Record<SoundChannel, { enabled: boolean; volume: number }>;

const DEFAULT_CHANNELS: ChannelState = {
  background: { enabled: false, volume: 0.04 },
  game: { enabled: true, volume: 1 },
  alerts: { enabled: true, volume: 1 },
};

function loadChannels(): ChannelState {
  try {
    const raw = localStorage.getItem(STORAGE_CHANNEL);
    if (!raw) return DEFAULT_CHANNELS;
    return { ...DEFAULT_CHANNELS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CHANNELS;
  }
}

interface SoundContextType {
  muted: boolean;
  volume: number;
  channels: ChannelState;
  setMuted: (muted: boolean) => void;
  setVolume: (volume: number) => void;
  setChannelEnabled: (channel: SoundChannel, enabled: boolean) => void;
  setChannelVolume: (channel: SoundChannel, volume: number) => void;
  play: (id: SoundId) => void | Promise<void>;
  toggleMute: () => void;
}

const SoundContext = createContext<SoundContextType | null>(null);

const noopSoundContext: SoundContextType = {
  muted: true,
  volume: 0,
  channels: DEFAULT_CHANNELS,
  setMuted: () => {},
  setVolume: () => {},
  setChannelEnabled: () => {},
  setChannelVolume: () => {},
  play: () => {},
  toggleMute: () => {},
};

export const SoundProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [muted, setMutedState] = useState(() => localStorage.getItem(STORAGE_MUTED) === 'true');
  const [volume, setVolumeState] = useState(() => {
    const v = localStorage.getItem(STORAGE_VOLUME);
    return v ? Number(v) : 0.35;
  });
  const [channels, setChannels] = useState<ChannelState>(loadChannels);
  const [unlocked, setUnlocked] = useState(false);

  const persistChannels = useCallback((next: ChannelState) => {
    setChannels(next);
    localStorage.setItem(STORAGE_CHANNEL, JSON.stringify(next));
  }, []);

  useEffect(() => {
    setMasterVolume(muted ? 0 : volume);
  }, [muted, volume]);

  useEffect(() => {
    if (muted) {
      setAmbientEnabled(false);
      return;
    }
    const bg = channels.background;
    setAmbientEnabled(bg.enabled, bg.volume * volume);
  }, [muted, volume, channels.background]);

  useEffect(() => {
    registerAmbientRefresh(() => {
      if (muted) {
        setAmbientEnabled(false);
        return;
      }
      const bg = channels.background;
      setAmbientEnabled(bg.enabled, bg.volume * volume);
    });
    return () => registerAmbientRefresh(null);
  }, [muted, volume, channels.background]);

  const unlock = useCallback(async (): Promise<boolean> => {
    if (isIntroAudioSuppressed()) return false;
    if (unlocked) return true;
    await unlockAudio();
    setUnlocked(true);
    return true;
  }, [unlocked]);

  useEffect(() => {
    const onFirstInteraction = () => {
      void unlock().then((didUnlock) => {
        if (didUnlock) {
          window.removeEventListener('pointerdown', onFirstInteraction);
          window.removeEventListener('keydown', onFirstInteraction);
        }
      });
    };
    window.addEventListener('pointerdown', onFirstInteraction);
    window.addEventListener('keydown', onFirstInteraction);
    return () => {
      window.removeEventListener('pointerdown', onFirstInteraction);
      window.removeEventListener('keydown', onFirstInteraction);
    };
  }, [unlock]);

  const setMuted = useCallback((m: boolean) => {
    setMutedState(m);
    localStorage.setItem(STORAGE_MUTED, String(m));
    setMasterVolume(m ? 0 : volume);
  }, [volume]);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    localStorage.setItem(STORAGE_VOLUME, String(clamped));
    if (!muted) setMasterVolume(clamped);
  }, [muted]);

  const setChannelEnabled = useCallback(
    (channel: SoundChannel, enabled: boolean) => {
      const next = { ...channels, [channel]: { ...channels[channel], enabled } };
      persistChannels(next);
    },
    [channels, persistChannels]
  );

  const setChannelVolume = useCallback(
    (channel: SoundChannel, vol: number) => {
      const clamped = Math.max(0, Math.min(1, vol));
      const next = { ...channels, [channel]: { ...channels[channel], volume: clamped } };
      persistChannels(next);
      if (channel === 'background' && !muted) {
        setAmbientVolume(clamped * volume);
      }
    },
    [channels, persistChannels, muted, volume]
  );

  const play = useCallback(
    async (id: SoundId) => {
      if (muted || isIntroAudioSuppressed()) return;
      const channel = getSoundChannel(id);
      if (!channels[channel].enabled) return;
      const ready = await unlock();
      if (!ready) return;
      playTechSound(id);
    },
    [muted, unlock, channels]
  );

  const toggleMute = useCallback(() => setMuted(!muted), [muted, setMuted]);

  return (
    <SoundContext.Provider
      value={{
        muted,
        volume,
        channels,
        setMuted,
        setVolume,
        setChannelEnabled,
        setChannelVolume,
        play,
        toggleMute,
      }}
    >
      {children}
    </SoundContext.Provider>
  );
};

export const useSound = () => useContext(SoundContext) ?? noopSoundContext;
