import React from 'react';
import { useSound } from '../../context/SoundContext';

export const SoundToggle: React.FC = () => {
  const { muted, volume, toggleMute, setVolume } = useSound();

  return (
    <div className="flex items-center gap-2 mcm-glass rounded-xl px-3 py-2 border border-white/10">
      <button
        type="button"
        onClick={toggleMute}
        className="text-lg hover:scale-110 transition-transform"
        aria-label={muted ? 'Activar sonido' : 'Silenciar'}
        title={muted ? 'Activar sonido' : 'Silenciar'}
      >
        {muted ? '🔇' : '🔊'}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(volume * 100)}
        disabled={muted}
        onChange={(e) => setVolume(Number(e.target.value) / 100)}
        className="w-16 sm:w-20 h-1 accent-cyan-400 cursor-pointer disabled:opacity-40"
        aria-label="Volumen"
      />
    </div>
  );
};
