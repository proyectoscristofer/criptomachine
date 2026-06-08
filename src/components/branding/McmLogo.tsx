import React from 'react';
import mcmIcon from '../../assets/mcm-icon.png';

interface McmLogoProps {
  size?: number;
  className?: string;
  alt?: string;
}

export function McmLogo({ size = 80, className = '', alt = 'Cripto Machine' }: McmLogoProps) {
  return (
    <img
      src={mcmIcon}
      alt={alt}
      width={size}
      height={size}
      className={`rounded-2xl object-cover shrink-0 ${className}`}
      draggable={false}
    />
  );
}
