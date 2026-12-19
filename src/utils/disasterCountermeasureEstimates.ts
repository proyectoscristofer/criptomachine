import type { ASIC, NaturalDisasterType } from '../types';
import { MACHINE_CONFIGS } from '../config/machines';
import { SANDSTORM_EMERGENCY_REPAIR_RATE, SANDSTORM_FILTERS_RATE, type DisasterCountermeasureId } from '../config/disasterCountermeasures';
import { SANDSTORM_REPAIR_INTERVAL_MS } from './disasterEffects';
import { DISASTER_DURATION_MS } from '../config/naturalDisasters';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function sumCatalogRepairCosts(asics: ASIC[]): number {
  return round2(
    asics.reduce((s, a) => {
      const cfg = MACHINE_CONFIGS[a.type];
      return cfg ? s + cfg.repairCost : s;
    }, 0)
  );
}

function sandstormRepairCycles(): number {
  return Math.max(1, Math.floor(DISASTER_DURATION_MS / SANDSTORM_REPAIR_INTERVAL_MS));
}

export interface CountermeasureBenefitEstimate {
  /** Mostrar línea de ahorro estimado en UI */
  show: boolean;
  savingsMcm?: number;
  /** Clave i18n alternativa (opciones gratis o beneficio operativo) */
  hintKey?: string;
}

/**
 * Estimación conservadora del ahorro vs operar sin protocolo durante el evento.
 * Solo se muestra cuando el número favorece al jugador o es claramente positivo.
 */
export function estimateCountermeasureBenefit(
  id: DisasterCountermeasureId,
  _disasterType: NaturalDisasterType,
  asics: ASIC[]
): CountermeasureBenefitEstimate {
  const repairCatalog = sumCatalogRepairCosts(asics);

  switch (id) {
    case 'blizzard_use_card':
      return {
        show: true,
        hintKey: 'disasters.countermeasures.benefitBlizzardCard',
      };

    case 'blizzard_hibernate':
      return {
        show: true,
        hintKey: 'disasters.countermeasures.benefitShelterFree',
      };

    case 'storm_shelter':
      return {
        show: true,
        hintKey: 'disasters.countermeasures.benefitStormShelter',
      };

    case 'storm_use_card':
      return {
        show: true,
        hintKey: 'disasters.countermeasures.benefitStormCard',
      };

    case 'sandstorm_use_card':
      return {
        show: true,
        hintKey: 'disasters.countermeasures.benefitSandstormCard',
      };

    case 'sandstorm_shelter':
      return {
        show: true,
        hintKey: 'disasters.countermeasures.benefitShelterFree',
      };

    case 'sandstorm_filters': {
      if (repairCatalog <= 0) return { show: false };
      const cycles = sandstormRepairCycles();
      const withoutProtocol = round2(repairCatalog * Math.min(cycles, 4) * 0.35);
      const withProtocol = round2(repairCatalog * SANDSTORM_FILTERS_RATE);
      const savings = round2(withoutProtocol - withProtocol);
      return savings > 0
        ? { show: true, savingsMcm: savings }
        : { show: true, hintKey: 'disasters.countermeasures.benefitFiltersNeutral' };
    }

    case 'sandstorm_emergency_repair': {
      if (repairCatalog <= 0) return { show: false };
      const withoutProtocol = round2(repairCatalog * Math.min(sandstormRepairCycles(), 5) * 0.28);
      const withProtocol = round2(repairCatalog * SANDSTORM_EMERGENCY_REPAIR_RATE);
      const savings = round2(withoutProtocol - withProtocol);
      return savings > 0
        ? { show: true, savingsMcm: savings }
        : { show: true, hintKey: 'disasters.countermeasures.benefitEmergencyNeutral' };
    }

    case 'tornado_shelter':
      return {
        show: true,
        hintKey: 'disasters.countermeasures.benefitShelterFree',
      };

    case 'tornado_use_card':
      return {
        show: true,
        hintKey: 'disasters.countermeasures.benefitTornadoCard',
      };

    default:
      return { show: false };
  }
}
