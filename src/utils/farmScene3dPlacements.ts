import type { ASIC } from '../types';
import type { Farm3dSlotLayout } from '../config/farmScene3d';
import type { Farm3dMachinePlacement } from '../config/farmScene3dLayoutStorage';

export function resolveRackSlotLayout(
  machineIndex: number,
  machine: ASIC,
  layoutSlots: Farm3dSlotLayout[],
  placements: Farm3dMachinePlacement[]
): Farm3dSlotLayout {
  const saved = placements.find(
    (item) => item.machineType === machine.type && item.slotId === machineIndex
  );
  if (saved) {
    return {
      id: saved.slotId,
      position: [...saved.position],
      rotationY: saved.rotationY,
      rotationX: saved.rotationX ?? 0,
    };
  }

  const fallback = layoutSlots[machineIndex];
  if (fallback) return fallback;

  const last = layoutSlots[layoutSlots.length - 1];
  return last ?? { id: machineIndex, position: [0, 0, 0], rotationY: 0 };
}
