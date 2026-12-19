import type { MachineLine } from './machineLines';
import { INDUSTRIAL_BOX_FONDO, getIndustrialBoxIcon } from './industrialAssets';

/**
 * Assets de cajas sorpresa — origen en disco:
 * `C:\Users\cristofer\Desktop\META CRYPTO MACHINE\box\`
 *
 * ├── CAJAS\              → basic: PNG en raíz
 * │   └── INDUSTRIAL\     → cajas industriales (icono en tarjeta)
 * └── FONDOS\             → PNG de fondo con partículas (hero de tarjeta)
 *
 * Copiados a `public/box/icons/` y `public/box/fondos/`.
 * Industriales: `public/box/icons/industrial/` (npm run sync:boxes:industrial)
 */

/** Archivos fuente en `box/CAJAS/` */
export const BOX_CAJAS_SOURCE: Record<MachineLine, string> = {
  spark: 'spark.png',
  andromeda: 'andromeda.png',
  nebula: 'nebula.png',
  titangrid: 'titan grid.png',
  voidrunner: 'void runner.png',
  genesisprime: 'genesis prime.png',
  ironfoundry: 'INDUSTRIAL/RON-FOUNDRY.png',
  coredrill: 'INDUSTRIAL/CORE-DRILL BORE.png',
  fluxreactor: 'INDUSTRIAL/FLUX-REACTOR PULSE.png',
  steelforge: 'INDUSTRIAL/STEEL-FORGE ANVIL.png',
  gridmaster: 'INDUSTRIAL/GRID-MASTER NODE.png',
  megahash: 'INDUSTRIAL/MEGA-HASH UNIT.png',
};

/** Archivos fuente en `box/FONDOS/` */
export const BOX_FONDOS_SOURCE: Record<MachineLine, string> = {
  spark: 'andromeda.png',
  andromeda: 'andromeda.png',
  nebula: 'nebula.png',
  titangrid: 'titan grid.png',
  voidrunner: 'void runner.png',
  genesisprime: 'GENESIS PRIME.png',
  ironfoundry: 'titan grid.png',
  coredrill: 'void runner.png',
  fluxreactor: 'nebula.png',
  steelforge: 'andromeda.png',
  gridmaster: 'titan grid.png',
  megahash: 'GENESIS PRIME.png',
};

/** Rutas públicas — fondos (`public/box/fondos/`) */
export const BOX_CARD_BACKGROUNDS: Record<MachineLine, string> = {
  spark: '/box/fondos/andromeda.png',
  andromeda: '/box/fondos/andromeda.png',
  nebula: '/box/fondos/nebula.png',
  titangrid: '/box/fondos/titangrid.png',
  voidrunner: '/box/fondos/voidrunner.png',
  genesisprime: '/box/fondos/genesisprime.png',
  ironfoundry: INDUSTRIAL_BOX_FONDO.ironfoundry,
  coredrill: INDUSTRIAL_BOX_FONDO.coredrill,
  fluxreactor: INDUSTRIAL_BOX_FONDO.fluxreactor,
  steelforge: INDUSTRIAL_BOX_FONDO.steelforge,
  gridmaster: INDUSTRIAL_BOX_FONDO.gridmaster,
  megahash: INDUSTRIAL_BOX_FONDO.megahash,
};

/** Rutas públicas — iconos de caja */
export const BOX_CARD_ICONS: Record<MachineLine, string> = {
  spark: '/box/icons/spark.png',
  andromeda: '/box/icons/andromeda.png',
  nebula: '/box/icons/nebula.png',
  titangrid: '/box/icons/titangrid.png',
  voidrunner: '/box/icons/voidrunner.png',
  genesisprime: '/box/icons/genesisprime.png',
  ironfoundry: getIndustrialBoxIcon('ironfoundry'),
  coredrill: getIndustrialBoxIcon('coredrill'),
  fluxreactor: getIndustrialBoxIcon('fluxreactor'),
  steelforge: getIndustrialBoxIcon('steelforge'),
  gridmaster: getIndustrialBoxIcon('gridmaster'),
  megahash: getIndustrialBoxIcon('megahash'),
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
  ironfoundry: 14,
  coredrill: 14,
  fluxreactor: 14,
  steelforge: 14,
  gridmaster: 14,
  megahash: 14,
};

export function getBoxCardParticleDensity(line: MachineLine): number {
  return BOX_CARD_PARTICLE_DENSITY[line];
}
