import React from 'react';
import type { MachineLine } from '../config/machineLines';
import type { MachineCardTheme } from '../config/machineCardThemes';
import { getIndustrialMachineFondo, isIndustrialMachineLine } from '../config/industrialAssets';

interface MachineHeroBackgroundProps {
  line: MachineLine;
  theme: MachineCardTheme;
}

/** Fondo fotográfico por línea industrial (generado desde el sprite V5). */
export const MachineHeroBackground: React.FC<MachineHeroBackgroundProps> = ({ line, theme }) => {
  if (!isIndustrialMachineLine(line)) return null;

  return (
    <>
      <img
        src={getIndustrialMachineFondo(line)}
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-center scale-105"
        draggable={false}
        aria-hidden
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#030712] via-[#030712]/55 to-[#030712]/20"
        aria-hidden
      />
      <div
        className="absolute inset-0 opacity-40 mix-blend-color pointer-events-none"
        style={{
          background: `radial-gradient(ellipse at 50% 80%, rgba(${theme.glowRgb}, 0.45), transparent 65%)`,
        }}
        aria-hidden
      />
    </>
  );
};
