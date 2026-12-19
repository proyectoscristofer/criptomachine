import type { MachineLine } from '../config/machineLines';
import { getMachineLine, getSeriesMetaForType } from '../config/machineLines';
import type { ASIC } from '../types';

const RACK_SPRITES: Partial<Record<MachineLine, string>> = {
  spark: '/farm/racks/spark.webp',
  nebula: '/farm/racks/nebula.webp',
};

const DEFAULT_RACK = '/farm/racks/spark.webp';
const FALLBACK_HIGH_TIER = '/farm/racks/nebula.webp';

export const FARM_OVERLAY_MAINTENANCE = '/farm/overlays/maintenance.webp';

export function getFarmRackSprite(machineType: string): string {
  const line = getMachineLine(machineType);
  if (line && RACK_SPRITES[line]) {
    return RACK_SPRITES[line]!;
  }

  const meta = getSeriesMetaForType(machineType as ASIC['type']);
  if (meta && meta.generation >= 2) {
    return FALLBACK_HIGH_TIER;
  }

  return DEFAULT_RACK;
}

export function getFarmOverlaySprite(machine: ASIC): string | null {
  if (machine.status === 'maintenance' || machine.status === 'broken') {
    return FARM_OVERLAY_MAINTENANCE;
  }
  return null;
}

export function isFarmRackDimmed(machine: ASIC): boolean {
  return (
    machine.status === 'offline' ||
    machine.disasterPaused === true ||
    machine.status === 'broken'
  );
}
