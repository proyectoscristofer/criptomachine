import React, { useMemo } from 'react';
import {
  getMachineDisplayName,
  getMachineImage,
  machineLineHasDirtySprites,
} from '../config/machineLines';
import type { ASIC } from '../types';
import { shouldShowDirtyMachine } from '../utils/machineAppearance';

/** Duración del solapamiento limpio ↔ sucio */
export const MACHINE_APPEARANCE_CROSSFADE_MS = 800;

const crossfadeStyle: React.CSSProperties = {
  transition: `opacity ${MACHINE_APPEARANCE_CROSSFADE_MS}ms ease-in-out`,
};

export interface MachineCrossfadeImageProps {
  machine: Pick<ASIC, 'type' | 'durability' | 'status'>;
  alt?: string;
  /** Contenedor (tamaño / posición) */
  className?: string;
  /** Estilos en ambas capas de imagen */
  imgClassName?: string;
  style?: React.CSSProperties;
}

/**
 * Muestra sprite limpio y sucio superpuestos con fundido suave al cruzar el umbral de desgaste.
 */
export const MachineCrossfadeImage: React.FC<MachineCrossfadeImageProps> = ({
  machine,
  alt,
  className = '',
  imgClassName = '',
  style,
}) => {
  const showDirty = shouldShowDirtyMachine(machine);
  const hasDirtySprites = machineLineHasDirtySprites(machine.type);

  const cleanSrc = getMachineImage(machine.type, { dirty: false });
  const dirtySrc = useMemo(
    () => (hasDirtySprites ? getMachineImage(machine.type, { dirty: true }) : null),
    [hasDirtySprites, machine.type]
  );

  const displayAlt = alt ?? getMachineDisplayName(machine.type);

  if (!cleanSrc && !dirtySrc) {
    return null;
  }

  if (!dirtySrc || cleanSrc === dirtySrc) {
    return (
      <img
        src={cleanSrc ?? dirtySrc ?? undefined}
        alt={displayAlt}
        className={imgClassName}
        style={style}
        draggable={false}
      />
    );
  }

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center ${className}`}
      style={style}
      aria-label={displayAlt}
      role="img"
    >
      <img
        src={cleanSrc ?? undefined}
        alt=""
        aria-hidden
        draggable={false}
        className={`${imgClassName} ${showDirty ? 'opacity-0' : 'opacity-100'}`}
        style={crossfadeStyle}
      />
      <img
        src={dirtySrc}
        alt=""
        draggable={false}
        className={`absolute inset-0 w-full h-full ${imgClassName} ${
          showDirty ? 'opacity-100' : 'opacity-0'
        }`}
        style={crossfadeStyle}
      />
    </div>
  );
};
