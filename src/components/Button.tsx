import React from 'react';
import { motion } from 'framer-motion';
import { useSound } from '../context/SoundContext';
import type { SoundId } from '../audio/techSounds';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  className?: string;
  fullWidth?: boolean;
  sound?: SoundId | false;
  type?: 'button' | 'submit';
}

export const Button: React.FC<ButtonProps> = ({
  children,
  onClick,
  disabled = false,
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  fullWidth = false,
  sound = 'click',
  type = 'button',
}) => {
  const { play } = useSound();

  const base =
    'mcm-btn font-semibold rounded-xl flex items-center justify-center gap-2 border';

  const variants = {
    primary:
      'bg-gradient-to-r from-cyan-500 to-blue-600 border-cyan-400/40 text-white shadow-[var(--shadow-neon-cyan)] hover:from-cyan-400 hover:to-blue-500',
    secondary:
      'bg-gradient-to-r from-purple-600 to-violet-600 border-purple-400/40 text-white shadow-[var(--shadow-neon-purple)]',
    success:
      'bg-gradient-to-r from-emerald-500 to-teal-600 border-emerald-400/40 text-white shadow-[0_0_20px_rgba(52,211,153,0.35)]',
    danger:
      'bg-gradient-to-r from-red-600 to-rose-600 border-red-400/40 text-white shadow-[0_0_20px_rgba(248,113,113,0.3)]',
    ghost:
      'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-cyan-500/30',
  };

  const sizes = {
    sm: 'px-3 py-2 text-sm',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled && !loading && sound) void play(sound);
    onClick?.(e);
  };

  return (
    <motion.button
      type={type}
      onClick={handleClick}
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${
        disabled || loading ? 'opacity-45 cursor-not-allowed' : ''
      } ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {loading && (
        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      )}
      {children}
    </motion.button>
  );
};
