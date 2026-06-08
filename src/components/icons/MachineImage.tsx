import React from 'react';
import { getMachineImage, getMachineDisplayName } from '../../config/machineLines';
import { MachineCrossfadeImage } from '../MachineCrossfadeImage';
import { MachineIcon } from '../icons/MachineIcon';
import type { ASIC, MachineStatus } from '../../types';

interface MachineImageProps {
  type: string;
  /** Si se pasa, aplica sprite sucio según desgaste */
  machine?: Pick<ASIC, 'type' | 'durability' | 'status'>;
  status?: MachineStatus;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeClasses = {
  sm: 'w-12 h-12',
  md: 'w-16 h-16',
  lg: 'w-24 h-24',
  xl: 'w-32 h-32',
};

export const MachineImage: React.FC<MachineImageProps> = ({
  type,
  machine,
  status = 'active',
  className = '',
  size = 'md',
}) => {
  const src = machine ? null : getMachineImage(type);
  const dim = sizeClasses[size];
  const effectiveStatus = machine?.status ?? status;

  if (!machine && !src) {
    return <MachineIcon type={type} className={`${dim} ${className}`} />;
  }

  const isActive = effectiveStatus === 'active';
  const isBroken = effectiveStatus === 'broken';

  const imgClassName = `w-full h-full object-contain drop-shadow-[0_0_12px_rgba(34,211,238,0.35)] ${
    isActive ? 'animate-mcm-float' : ''
  } ${isBroken ? 'grayscale opacity-50' : ''} ${
    effectiveStatus === 'maintenance' ? 'saturate-50 opacity-80' : ''
  }`;

  return (
    <div className={`relative ${dim} flex items-center justify-center ${className}`}>
      {isActive && (
        <div
          className="mcm-card-glow-halo absolute inset-0 rounded-full bg-cyan-500/20 blur-md animate-mcm-pulse-glow"
          aria-hidden
        />
      )}
      {machine ? (
        <MachineCrossfadeImage
          machine={machine}
          className="relative w-full h-full"
          imgClassName={imgClassName}
        />
      ) : (
        <img
          src={src!}
          alt={getMachineDisplayName(type)}
          className={`relative ${imgClassName}`}
          draggable={false}
        />
      )}
    </div>
  );
};
