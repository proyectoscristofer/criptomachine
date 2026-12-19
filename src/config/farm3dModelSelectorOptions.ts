import type { MachineType } from '../types';
import type { Farm3dCustomModelMeta } from './farm3dCustomModelStorage';
import { resolveMachineTypeFromModelName } from './farm3dModelInventory';
import { listFarm3dPreviewOptions } from './farmScene3dPreview';

export interface Farm3dModelSelectorOption {
  key: string;
  label: string;
  type: MachineType;
  customModelId?: string;
}

const DEFAULT_PREVIEW_TYPE: MachineType = 'Spark-V5';

export function buildFarm3dModelSelectorOptions(
  customModels: Farm3dCustomModelMeta[]
): Farm3dModelSelectorOption[] {
  const fromUploads = customModels.map((model) => ({
    key: model.id,
    label: model.name,
    type: resolveMachineTypeFromModelName(model.name) ?? DEFAULT_PREVIEW_TYPE,
    customModelId: model.id,
  }));
  if (fromUploads.length > 0) return fromUploads;
  return listFarm3dPreviewOptions().map((option) => ({
    key: option.type,
    label: option.label,
    type: option.type,
  }));
}
