import React, { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { applyPerformanceModeToDocument } from '../config/performanceMode';
import { useDeviceMode } from '../hooks/useDeviceMode';
import { usePerformanceMode } from '../hooks/usePerformanceMode';

export const PerformanceModeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { mode, isLow } = usePerformanceMode();
  const { isSmartphone } = useDeviceMode();
  const reduceMotion = isLow || isSmartphone;

  useEffect(() => {
    applyPerformanceModeToDocument(mode);
  }, [mode]);

  return (
    <MotionConfig
      reducedMotion={reduceMotion ? 'always' : 'user'}
      transition={{ duration: reduceMotion ? 0 : 0.35 }}
    >
      {children}
    </MotionConfig>
  );
};
