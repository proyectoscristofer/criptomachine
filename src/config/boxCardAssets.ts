import type { MachineLine } from './machineLines';

/**
 * Assets de cajas sorpresa — origen en disco:
 * `C:\Users\cristofer\Desktop\META CRYPTO MACHINE\box\`
 *
 * ├── CAJAS\     → PNG de cada caja (icono en tarjeta)
 * └── FONDOS\    → PNG de fondo con partículas (hero de tarjeta)
 *
 * Copiados a `public/box/icons/` y `public/box/fondos/` (nombres sin espacios).
 */

/** Archivos fuente en `box/CAJAS/` */
export const BOX_CAJAS_SOURCE: Record<MachineLine, string> = {
  spark: 'spark.png',
  andromeda: 'andromeda.png',
  nebula: 'nebula.png',
  titangrid: 'titan grid.png',
  voidrunner: 'void runner.png',
  genesisprime: 'genesis prime.png',
};

/** Archivos fuente en `box/FONDOS/` */
export const BOX_FONDOS_SOURCE: Record<MachineLine, string> = {
  spark: 'andromeda.png',
  andromeda: 'andromeda.png',
  nebula: 'nebula.png',
  titangrid: 'titan grid.png',
  voidrunner: 'void runner.png',
  genesisprime: 'GENESIS PRIME.png',
};

/** Rutas públicas — fondos (`public/box/fondos/`) */
export const BOX_CARD_BACKGROUNDS: Record<MachineLine, string> = {
  spark: '/box/fondos/andromeda.png',
  andromeda: '/box/fondos/andromeda.png',
  nebula: '/box/fondos/nebula.png',
  titangrid: '/box/fondos/titangrid.png',
  voidrunner: '/box/fondos/voidrunner.png',
  genesisprime: '/box/fondos/genesisprime.png',
};

/** Rutas públicas — cajas (`public/box/icons/`) */
export const BOX_CARD_ICONS: Record<MachineLine, string> = {
  spark: '/box/icons/spark.png',
  andromeda: '/box/icons/andromeda.png',
  nebula: '/box/icons/nebula.png',
  titangrid: '/box/icons/titangrid.png',
  voidrunner: '/box/icons/voidrunner.png',
  genesisprime: '/box/icons/genesisprime.png',
};

export function getBoxCardBackground(line: MachineLine): string {
  return BOX_CARD_BACKGROUNDS[line];
}

export function getBoxCardIcon(line: MachineLine): string {
  return BOX_CARD_ICONS[line];
}

/** Densidad de partículas canvas (baja: el fondo ya trae partículas) */
export const BOX_CARD_PARTICLE_DENSITY: Record<MachineLine, number> = {
  spark: 14,
  andromeda: 14,
  nebula: 14,
  titangrid: 14,
  voidrunner: 14,
  genesisprime: 14,
};

export function getBoxCardParticleDensity(line: MachineLine): number {
  return BOX_CARD_PARTICLE_DENSITY[line];
}
