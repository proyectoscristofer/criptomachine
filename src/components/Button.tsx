import React from 'react';
import { motion } from 'framer-motion';
import { useSound } from '../context/SoundContext';
import type { SoundId } from '../audio/techSounds';
import './ui/HudButton.css';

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
  const isDisabled = disabled || loading;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!isDisabled && sound) void play(sound);
    onClick?.(e);
  };

  const variantClass =
    variant === 'primary' ? '' : `mcm-hud-btn--${variant}`;

  return (
    <motion.button
      type={type}
      onClick={handleClick}
      disabled={isDisabled}
      className={`mcm-hud-btn mcm-hud-btn--${size} ${variantClass} ${
        fullWidth ? 'mcm-hud-btn--full' : ''
      } ${isDisabled ? 'mcm-hud-btn--disabled' : ''} ${className}`.trim()}
    >
      <span className="mcm-hud-btn__corner mcm-hud-btn__corner--tl" aria-hidden />
      <span className="mcm-hud-btn__corner mcm-hud-btn__corner--br" aria-hidden />
      <span className="mcm-hud-btn__scan" aria-hidden />
      <span className="mcm-hud-btn__surface">
        {loading && <span className="mcm-hud-btn__spinner" aria-hidden />}
        {children}
      </span>
    </motion.button>
  );
};

export interface HudIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  accent?: 'cyan' | 'purple' | 'amber';
  size?: 'sm' | 'md';
  children: React.ReactNode;
}

export const HudIconButton: React.FC<HudIconButtonProps> = ({
  accent = 'cyan',
  size = 'sm',
  className = '',
  children,
  ...rest
}) => {
  const accentClass = accent === 'cyan' ? '' : `mcm-hud-icon-btn--${accent}`;

  return (
    <button
      type="button"
      className={`mcm-hud-icon-btn mcm-hud-icon-btn--${size} ${accentClass} ${className}`.trim()}
      {...rest}
    >
      <span className="mcm-hud-icon-btn__surface">{children}</span>
    </button>
  );
};

export interface HudSegmentButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  compact?: boolean;
  children: React.ReactNode;
}

export const HudSegmentButton: React.FC<HudSegmentButtonProps> = ({
  active = false,
  compact = false,
  className = '',
  children,
  ...rest
}) => (
  <button
    type="button"
    className={`mcm-hud-segment__btn ${active ? 'mcm-hud-segment__btn--active' : ''} ${
      compact ? 'mcm-hud-segment__btn--compact' : ''
    } ${className}`.trim()}
    aria-pressed={active}
    {...rest}
  >
    <span className="mcm-hud-segment__btn-surface">{children}</span>
  </button>
);
