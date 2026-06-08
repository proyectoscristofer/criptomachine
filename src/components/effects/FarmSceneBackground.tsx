import React from 'react';
import fondoScene from '../../assets/backgrounds/fondo.webp';
import { MaskedDisasterField } from './MaskedDisasterField';
import { usePerformanceMode } from '../../hooks/usePerformanceMode';

interface FarmSceneBackgroundProps {
  showDisasters?: boolean;
}

/** Banner datacenter: imagen estática + efectos solo en ventanas verdes */
export const FarmSceneBackground: React.FC<FarmSceneBackgroundProps> = ({
  showDisasters = true,
}) => {
  const { isLow } = usePerformanceMode();

  return (
    <>
      <div
        className="mcm-bg-scene mcm-bg-scene--farm"
        style={{ backgroundImage: `url(${fondoScene})` }}
        aria-hidden
      />
      {showDisasters && <MaskedDisasterField maskSrc={fondoScene} lite={isLow} />}
    </>
  );
};

export { fondoScene };
