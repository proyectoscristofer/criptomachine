import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useSound } from '../../context/SoundContext';
import { useDeviceMode } from '../../hooks/useDeviceMode';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon: string | React.ReactNode;
  shortLabel?: string;
}

interface TabNavProps<T extends string> {
  tabs: TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
  layout?: 'horizontal' | 'vertical';
  variant?: 'default' | 'bottom';
}

export function TabNav<T extends string>({
  tabs,
  active,
  onChange,
  layout = 'horizontal',
  variant = 'default',
}: TabNavProps<T>) {
  const { t } = useTranslation();
  const { play } = useSound();
  const { isSmartphone } = useDeviceMode();

  const handleTab = (id: T) => {
    if (id !== active) void play('tab');
    onChange(id);
  };

  const isVertical = layout === 'vertical';
  const isBottom = variant === 'bottom';

  return (
    <nav
      className={`mcm-tab-nav mcm-glass flex gap-0.5 sm:gap-1 ${
        isBottom
          ? 'mcm-tab-nav--bottom w-full rounded-none border-0 p-1.5 pb-2'
          : isVertical
            ? 'mcm-tab-nav--vertical flex-col overflow-y-auto max-h-full shrink-0 w-full rounded-2xl p-1'
            : 'mcm-tab-nav--horizontal w-full min-w-0 rounded-2xl p-1'
      }`}
      role="tablist"
      aria-label={t('nav.mainAria')}
    >
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        const label = tab.shortLabel ?? tab.label;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={tab.label}
            title={tab.label}
            data-mcm-tutorial-target={`tab-${tab.id}`}
            onClick={() => handleTab(tab.id)}
            className={`
              mcm-tab-btn relative font-semibold transition-colors duration-200
              ${isBottom ? 'mcm-tab-btn--bottom flex-1 min-w-0 px-1 py-1.5' : ''}
              ${!isBottom && isVertical ? 'mcm-tab-btn--vertical w-full min-w-0 px-1 py-2 rounded-xl' : ''}
              ${!isBottom && !isVertical ? 'mcm-tab-btn--horizontal min-w-0 flex-1 px-1 py-2 sm:px-2 sm:py-2.5 rounded-xl' : ''}
              ${isBottom ? 'rounded-xl' : ''}
              ${isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}
            `}
          >
            {isActive &&
              (isSmartphone || isBottom ? (
                <div
                  className={`absolute inset-0 mcm-tab-active border ${
                    isBottom ? 'mcm-tab-active--bottom rounded-xl' : 'rounded-xl'
                  }`}
                />
              ) : (
                <motion.div
                  layoutId={isVertical ? 'activeTabV' : isBottom ? 'activeTabB' : 'activeTabH'}
                  className={`absolute inset-0 mcm-tab-active border ${
                    isBottom ? 'mcm-tab-active--bottom rounded-xl' : 'rounded-xl'
                  }`}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              ))}

            <span
              className={`relative z-10 flex items-center justify-center min-w-0 ${
                isBottom
                  ? 'flex-col gap-0.5'
                  : isVertical
                    ? 'flex-col gap-0.5 text-[9px] sm:text-[10px]'
                    : 'flex-col sm:flex-row sm:gap-1.5'
              }`}
            >
              <span
                className={`shrink-0 leading-none inline-flex items-center justify-center ${
                  typeof tab.icon === 'string'
                    ? isBottom
                      ? 'text-xl'
                      : 'text-base sm:text-lg'
                    : ''
                }`}
                aria-hidden
              >
                {tab.icon}
              </span>
              <span
                className={`mcm-tab-label leading-tight truncate max-w-full ${
                  isBottom ? 'text-[9px] font-medium' : 'text-[9px] sm:text-xs'
                }`}
              >
                {label}
              </span>
            </span>

            {isBottom && isActive && (
              <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-5 h-0.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
