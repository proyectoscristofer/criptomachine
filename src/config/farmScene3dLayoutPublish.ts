import {
  saveFarm3dPlacements,
  upsertFarm3dPlacement,
  type Farm3dMachinePlacement,
} from './farmScene3dLayoutStorage';
import {
  saveFarm3dProductionHudPlacement,
  type Farm3dPropPlacement,
} from './farmScene3dPropStorage';

export const FARM_3D_LAYOUT_PUBLISH_EVENT = 'mcm-farm-3d-layout-published';

export interface Farm3dLayoutPublishSnapshot {
  placements: Farm3dMachinePlacement[];
  productionHud: Farm3dPropPlacement | null;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function normalizeMachinePlacement(placement: Farm3dMachinePlacement): Farm3dMachinePlacement {
  return {
    ...placement,
    position: placement.position.map(round3) as [number, number, number],
    rotationY: round3(placement.rotationY),
    rotationX: round3(placement.rotationX ?? 0),
  };
}

function normalizeProductionHudPlacement(placement: Farm3dPropPlacement): Farm3dPropPlacement {
  return {
    ...placement,
    position: placement.position.map(round3) as [number, number, number],
    rotationY: round3(placement.rotationY),
    scale: round3(Math.max(0.25, placement.scale)),
    infoScale: round3(Math.max(0.5, Math.min(2.5, placement.infoScale))),
    displayStyle: placement.displayStyle,
  };
}

/** Persiste borradores del editor y notifica al juego (/game) para recargar layout 3D. */
export function publishFarm3dEditorLayout(input: {
  placements: Farm3dMachinePlacement[];
  machineDraft: Farm3dMachinePlacement | null;
  productionHudPlacement: Farm3dPropPlacement | null;
  productionHudDraft: Farm3dPropPlacement | null;
}): Farm3dLayoutPublishSnapshot {
  let placements = input.placements;

  if (input.machineDraft) {
    placements = upsertFarm3dPlacement(normalizeMachinePlacement(input.machineDraft));
  } else {
    saveFarm3dPlacements(placements);
  }

  const hudSource = input.productionHudDraft ?? input.productionHudPlacement;
  const productionHud = hudSource ? normalizeProductionHudPlacement(hudSource) : null;

  if (productionHud) {
    saveFarm3dProductionHudPlacement(productionHud);
  }

  const snapshot: Farm3dLayoutPublishSnapshot = { placements, productionHud };

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<Farm3dLayoutPublishSnapshot>(FARM_3D_LAYOUT_PUBLISH_EVENT, {
        detail: snapshot,
      })
    );
  }

  return snapshot;
}
