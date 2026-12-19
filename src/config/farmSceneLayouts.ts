/** Posiciones de slot en la escena isométrica (% del contenedor, ancla inferior-centro). */
export interface FarmSceneSlotLayout {
  id: number;
  /** 0–100, centro horizontal del rack */
  x: number;
  /** 0–100, punto donde el rack toca el suelo */
  y: number;
  z: number;
  /** Ancho del sprite como % del ancho de la escena */
  width: number;
}

export interface FarmSceneLayout {
  sceneId: 'compact' | 'expanded';
  sceneSrc: string;
  sceneWidth: number;
  sceneHeight: number;
  maxSlots: number;
  slots: FarmSceneSlotLayout[];
}

export const FARM_SCENE_COMPACT: FarmSceneLayout = {
  sceneId: 'compact',
  sceneSrc: '/farm/examples/farm-scene-example-compact.webp',
  sceneWidth: 1920,
  sceneHeight: 1080,
  maxSlots: 6,
  slots: [
    /* Pared izquierda (fondo → frente) */
    { id: 0, x: 10, y: 43, z: 2, width: 7.5 },
    { id: 1, x: 8.5, y: 55, z: 3, width: 7.5 },
    { id: 2, x: 7.5, y: 67, z: 4, width: 7.5 },
    /* Pared derecha (fondo → frente) */
    { id: 3, x: 90, y: 43, z: 2, width: 7.5 },
    { id: 4, x: 91.5, y: 55, z: 3, width: 7.5 },
    { id: 5, x: 92.5, y: 67, z: 4, width: 7.5 },
  ],
};

export const FARM_SCENE_EXPANDED: FarmSceneLayout = {
  sceneId: 'expanded',
  sceneSrc: '/farm/examples/farm-scene-example-expanded.webp',
  sceneWidth: 1920,
  sceneHeight: 1080,
  maxSlots: 15,
  slots: [
    { id: 0, x: 15, y: 46, z: 2, width: 8.5 },
    { id: 1, x: 28, y: 44, z: 3, width: 8.5 },
    { id: 2, x: 41, y: 42, z: 4, width: 8.5 },
    { id: 3, x: 54, y: 44, z: 3, width: 8.5 },
    { id: 4, x: 67, y: 46, z: 2, width: 8.5 },
    { id: 5, x: 80, y: 48, z: 1, width: 8.5 },
    { id: 6, x: 18, y: 64, z: 6, width: 9 },
    { id: 7, x: 31, y: 67, z: 7, width: 9 },
    { id: 8, x: 44, y: 70, z: 8, width: 9 },
    { id: 9, x: 57, y: 67, z: 7, width: 9 },
    { id: 10, x: 70, y: 64, z: 6, width: 9 },
    { id: 11, x: 83, y: 60, z: 5, width: 9 },
    { id: 12, x: 22, y: 56, z: 5, width: 8.5 },
    { id: 13, x: 50, y: 58, z: 6, width: 8.5 },
    { id: 14, x: 78, y: 56, z: 5, width: 8.5 },
  ],
};

export function pickFarmSceneLayout(slotCapacity: number): FarmSceneLayout {
  return slotCapacity <= FARM_SCENE_COMPACT.maxSlots ? FARM_SCENE_COMPACT : FARM_SCENE_EXPANDED;
}
