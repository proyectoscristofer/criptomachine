import React from 'react';

import { ParticleField } from '../effects/ParticleField';
import { LightPillar } from '../effects/LightPillar';

import { NaturalDisasterOverlay } from '../effects/NaturalDisasterOverlay';

import { usePerformanceMode } from '../../hooks/usePerformanceMode';



interface GameShellProps {

  children: React.ReactNode;

  /** Pantallas fijas (login): sin scroll de página */

  lockViewport?: boolean;

  /** Dashboard/juego: ocupa el viewport sin scroll externo */

  fillViewport?: boolean;

}



export const GameShell: React.FC<GameShellProps> = ({

  children,

  lockViewport = false,

  fillViewport = false,

}) => {

  const { isLow } = usePerformanceMode();



  const outerClass = lockViewport

    ? 'h-dvh max-h-dvh overflow-hidden'

    : fillViewport

      ? 'mcm-dash-shell h-full min-h-0 max-h-full overflow-hidden'

      : 'min-h-screen';



  const innerClass = fillViewport

    ? 'relative z-10 h-full min-h-0 flex flex-col'

    : 'relative z-10';



  return (

    <div className={`relative overflow-x-hidden ${outerClass}`}>

      <div className="mcm-bg" aria-hidden />

      {lockViewport && !isLow && (
        <div className="mcm-login-light-pillar" aria-hidden>
          <LightPillar
            topColor="#27f6ff"
            bottomColor="#f500ed"
            intensity={0.9}
            rotationSpeed={1.1}
            glowAmount={0.003}
            pillarWidth={2.7}
            pillarHeight={0.3}
            noiseIntensity={0}
            pillarRotation={44}
            mixBlendMode="normal"
            quality="medium"
          />
        </div>
      )}

      {!isLow && <div className="mcm-grid" aria-hidden />}

      {!isLow && <div className="mcm-scanline" aria-hidden />}

      {!isLow && <ParticleField />}

      <NaturalDisasterOverlay lite={isLow} />



      {!isLow && !lockViewport && (

        <>

          <div

            className="pointer-events-none fixed top-20 left-[10%] w-64 h-64 rounded-full bg-cyan-500/10 blur-3xl animate-mcm-pulse-glow"

            aria-hidden

          />

          <div

            className="pointer-events-none fixed bottom-32 right-[5%] w-80 h-80 rounded-full bg-purple-500/10 blur-3xl animate-mcm-pulse-glow"

            style={{ animationDelay: '1s' }}

            aria-hidden

          />

        </>

      )}



      <div className={innerClass}>{children}</div>

    </div>

  );

};


