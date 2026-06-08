import React from 'react';
import { motion } from 'framer-motion';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  glow?: 'cyan' | 'purple' | 'none';
  onClick?: () => void;
  padding?: 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  hover = false,
  glow = 'none',
  onClick,
  padding = 'md',
}) => {
  const paddingClass = { sm: 'p-4', md: 'p-6', lg: 'p-8' }[padding];
  const glowClass =
    glow === 'cyan'
      ? 'shadow-[var(--shadow-neon-cyan)]'
      : glow === 'purple'
        ? 'shadow-[var(--shadow-neon-purple)]'
        : '';

  return (
    <motion.div
      whileHover={hover ? { y: -4, transition: { duration: 0.2 } } : {}}
      onClick={onClick}
      className={`
        relative mcm-glass rounded-2xl ${paddingClass}
        ${hover ? 'mcm-glass-hover cursor-pointer' : ''}
        ${glowClass}
        transition-all duration-300
        ${className}
      `}
    >
      {children}
    </motion.div>
  );
};
