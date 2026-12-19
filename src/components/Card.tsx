import React from 'react';
import { motion } from 'framer-motion';
import { HudFrame, type HudFrameAccent } from './ui/HudFrame';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  glow?: 'cyan' | 'purple' | 'none';
  onClick?: () => void;
  padding?: 'sm' | 'md' | 'lg';
}

const glowAccent: Record<NonNullable<CardProps['glow']>, HudFrameAccent> = {
  cyan: 'cyan',
  purple: 'purple',
  none: 'cyan',
};

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  hover = false,
  glow = 'none',
  onClick,
  padding = 'md',
}) => {
  const paddingClass = { sm: 'p-4', md: 'p-6', lg: 'p-8' }[padding];

  return (
    <motion.div
      whileHover={hover ? { y: -4, transition: { duration: 0.2 } } : {}}
      onClick={onClick}
      className={`${hover ? 'cursor-pointer' : ''} ${className}`.trim()}
    >
      <HudFrame
        variant="panel"
        accent={glowAccent[glow]}
        decor={glow !== 'none'}
        className="h-full"
        surfaceClassName={`${paddingClass} ${hover ? 'mcm-hud-card--hover' : ''}`.trim()}
      >
        {children}
      </HudFrame>
    </motion.div>
  );
};
