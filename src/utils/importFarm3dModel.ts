import {
  addFarm3dCustomModel,
  saveFarm3dCustomModelOptimized,
  type Farm3dCustomModelCategory,
  type Farm3dCustomModelMeta,
  type FarmGlbStats,
} from '../config/farm3dCustomModelStorage';
import { setFarm3dLineAssignment } from '../config/farm3dLineModelAssignments';
import { setFarm3dMachineAssignment } from '../config/farm3dMachineModelAssignments';
import { resolveMachineTypeFromModelName } from '../config/farm3dModelInventory';
import type { MachineLine } from '../config/machineLines';
import { inspectFarmGlbBlob } from './inspectFarmGlb';
import { optimizeFarmGlbInBrowser } from './farmGlbBrowserOptimizer';

export interface ImportFarm3dModelOptions {
  name: string;
  category: Farm3dCustomModelCategory;
  fileName: string;
  originalBlob: Blob;
  optimizedBlob?: Blob;
  glbStats?: FarmGlbStats | null;
  optimizedGlbStats?: FarmGlbStats | null;
  assignLine?: MachineLine;
}

export async function importFarm3dModelFromFile(
  file: File,
  options: {
    name: string;
    category: Farm3dCustomModelCategory;
    assignLine?: MachineLine;
  }
): Promise<Farm3dCustomModelMeta> {
  const arrayBuffer = await file.arrayBuffer();
  const originalBlob = new Blob([arrayBuffer], { type: 'model/gltf-binary' });
  const glbStats = await inspectFarmGlbBlob(originalBlob);
  const result = await optimizeFarmGlbInBrowser(arrayBuffer);
  const optimizedBlob = new Blob([result.buffer], { type: 'model/gltf-binary' });
  const optimizedGlbStats = await inspectFarmGlbBlob(optimizedBlob);

  return persistFarm3dModel({
    name: options.name,
    category: options.category,
    fileName: file.name,
    originalBlob,
    optimizedBlob,
    glbStats,
    optimizedGlbStats,
    assignLine: options.assignLine,
  });
}

export async function persistFarm3dModel(
  options: ImportFarm3dModelOptions
): Promise<Farm3dCustomModelMeta> {
  let optimizedBlob = options.optimizedBlob;
  let optimizedGlbStats = options.optimizedGlbStats ?? null;

  if (!optimizedBlob) {
    const result = await optimizeFarmGlbInBrowser(await options.originalBlob.arrayBuffer());
    optimizedBlob = new Blob([result.buffer], { type: 'model/gltf-binary' });
    optimizedGlbStats = await inspectFarmGlbBlob(optimizedBlob);
  }

  const glbStats =
    options.glbStats ?? (await inspectFarmGlbBlob(options.originalBlob));

  const meta = await addFarm3dCustomModel({
    name: options.name.trim() || options.fileName.replace(/\.glb$/i, ''),
    category: options.category,
    fileName: options.fileName,
    originalBlob: options.originalBlob,
    glbStats,
  });

  await saveFarm3dCustomModelOptimized(meta.id, optimizedBlob, optimizedGlbStats);

  if (options.assignLine) {
    setFarm3dLineAssignment(options.assignLine, meta.id);
  }

  const machineType = resolveMachineTypeFromModelName(meta.name);
  if (machineType) {
    setFarm3dMachineAssignment(machineType, meta.id);
  }

  return meta;
}
