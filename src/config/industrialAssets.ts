import type { MachineLine } from './machineLines';
import type { IndustrialMachineLine } from './industrialMachines';

/** Slug en public/machines/ por línea industrial */
export const INDUSTRIAL_MACHINE_SLUG: Record<IndustrialMachineLine, string> = {
  ironfoundry: 'iron-foundry',
  coredrill: 'core-drill',
  fluxreactor: 'flux-reactor',
  steelforge: 'steel-forge',
  gridmaster: 'grid-master',
  megahash: 'mega-hash',
};

export function getIndustrialMachineImage(line: IndustrialMachineLine, tier = 1): string {
  const slug = INDUSTRIAL_MACHINE_SLUG[line];
  return `/machines/${slug}/v${tier}.png`;
}

export const INDUSTRIAL_MACHINE_LINES: readonly IndustrialMachineLine[] = [
  'ironfoundry',
  'coredrill',
  'fluxreactor',
  'steelforge',
  'gridmaster',
  'megahash',
];

export function isIndustrialMachineLine(line: string): line is IndustrialMachineLine {
  return (INDUSTRIAL_MACHINE_LINES as readonly string[]).includes(line);
}

/** Fondo hero de tarjetas y cajas — generado en public/machines/{slug}/fondo.png */
export function getIndustrialMachineFondo(line: IndustrialMachineLine): string {
  return `/machines/${INDUSTRIAL_MACHINE_SLUG[line]}/fondo.png`;
}

/** Icono de caja sorpresa — `box/CAJAS/INDUSTRIAL/` → `public/box/icons/industrial/` */
export function getIndustrialBoxIcon(line: IndustrialMachineLine): string {
  return `/box/icons/industrial/${INDUSTRIAL_MACHINE_SLUG[line]}.png`;
}

/**
 * Fragmentos industriales reutilizan el arte de las series basic (mismo orden en tienda).
 * ironfoundry→spark, coredrill→andromeda, … megahash→genesisprime
 */
export const INDUSTRIAL_FRAGMENT_BASIC_LINE: Record<IndustrialMachineLine, MachineLine> = {
  ironfoundry: 'spark',
  coredrill: 'andromeda',
  fluxreactor: 'nebula',
  steelforge: 'titangrid',
  gridmaster: 'voidrunner',
  megahash: 'genesisprime',
};

/** Fondos de caja sorpresa — uno por línea industrial */
export const INDUSTRIAL_BOX_FONDO: Record<IndustrialMachineLine, string> = {
  ironfoundry: getIndustrialMachineFondo('ironfoundry'),
  coredrill: getIndustrialMachineFondo('coredrill'),
  fluxreactor: getIndustrialMachineFondo('fluxreactor'),
  steelforge: getIndustrialMachineFondo('steelforge'),
  gridmaster: getIndustrialMachineFondo('gridmaster'),
  megahash: getIndustrialMachineFondo('megahash'),
};
