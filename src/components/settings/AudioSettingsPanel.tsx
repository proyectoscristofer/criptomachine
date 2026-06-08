import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSound } from '../../context/SoundContext';
import type { SoundChannel } from '../../config/soundChannels';

const CHANNELS: SoundChannel[] = ['background', 'game', 'alerts'];

export const AudioSettingsPanel: React.FC = () => {
  const { t } = useTranslation();
  const { muted, volume, channels, toggleMute, setVolume, setChannelEnabled, setChannelVolume } =
    useSound();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-300">{t('audio.masterVolume')}</span>
        <button
          type="button"
          onClick={toggleMute}
          className="text-xs text-cyan-400 hover:text-cyan-300"
        >
          {muted ? t('audio.unmute') : t('audio.mute')}
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(volume * 100)}
        disabled={muted}
        onChange={(e) => setVolume(Number(e.target.value) / 100)}
        className="w-full h-1.5 accent-cyan-400 cursor-pointer disabled:opacity-40"
        aria-label={t('audio.masterVolume')}
      />

      {CHANNELS.map((ch) => (
        <div key={ch} className="border-t border-white/5 pt-3">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-[11px] text-slate-400">{t(`audio.channels.${ch}`)}</span>
            <input
              type="checkbox"
              checked={channels[ch].enabled}
              onChange={(e) => setChannelEnabled(ch, e.target.checked)}
              className="accent-cyan-400"
            />
          </label>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(channels[ch].volume * 100)}
            disabled={muted || !channels[ch].enabled}
            onChange={(e) => setChannelVolume(ch, Number(e.target.value) / 100)}
            className="w-full h-1.5 mt-2 accent-cyan-400 cursor-pointer disabled:opacity-40"
            aria-label={t(`audio.channels.${ch}`)}
          />
        </div>
      ))}
    </div>
  );
};
