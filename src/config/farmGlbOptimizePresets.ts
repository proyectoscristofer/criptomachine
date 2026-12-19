/** Presets alineados con scripts/optimize-farm-glb.mjs (rack medium). */
export interface FarmGlbOptimizePreset {
  simplifyRatio: number;
  simplifyError: number;
  textureMaxSize: number;
  textureFormat: 'webp' | 'jpeg' | 'png';
}

/** Importación de miners: equilibrio tamaño / calidad visual en granja 3D. */
export const FARM_GLB_UPLOAD_PRESET: FarmGlbOptimizePreset = {
  simplifyRatio: 0.12,
  simplifyError: 0.001,
  textureMaxSize: 512,
  textureFormat: 'webp',
};

/** Re-optimización manual desde el modal (un poco más agresiva). */
export const FARM_GLB_REOPTIMIZE_PRESET: FarmGlbOptimizePreset = {
  simplifyRatio: 0.1,
  simplifyError: 0.0012,
  textureMaxSize: 512,
  textureFormat: 'webp',
};
