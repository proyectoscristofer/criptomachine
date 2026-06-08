import React, { useEffect } from 'react';
import { applyDeviceModeToDocument } from '../config/deviceMode';
import { useDeviceMode } from '../hooks/useDeviceMode';

export const DeviceModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { mode } = useDeviceMode();

  useEffect(() => {
    applyDeviceModeToDocument(mode);
  }, [mode]);

  return <>{children}</>;
};
