import type { FarmGlbOptimizePreset } from '../config/farmGlbOptimizePresets';
import { FARM_GLB_UPLOAD_PRESET } from '../config/farmGlbOptimizePresets';

/** Optimización GLB en el navegador (geometría + texturas WebP + meshopt). */
export interface FarmGlbOptimizeResult {
  buffer: ArrayBuffer;
  originalBytes: number;
  optimizedBytes: number;
}

const NORMAL_MAP_SLOT = /^(?!normalTexture).*$/;

async function loadTransformDeps() {
  const [
    { WebIO },
    { dedup, meshopt, prune, quantize, simplify, textureCompress, weld },
    { KHRONOS_EXTENSIONS },
    meshoptimizer,
  ] = await Promise.all([
    import('@gltf-transform/core'),
    import('@gltf-transform/functions'),
    import('@gltf-transform/extensions'),
    import('meshoptimizer'),
  ]);

  const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = meshoptimizer;
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;

  const io = new WebIO()
    .registerExtensions(KHRONOS_EXTENSIONS)
    .registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });

  return {
    io,
    dedup,
    meshopt,
    prune,
    quantize,
    simplify,
    textureCompress,
    weld,
    MeshoptSimplifier,
    MeshoptEncoder,
  };
}

export async function optimizeFarmGlbInBrowser(
  source: ArrayBuffer,
  preset: FarmGlbOptimizePreset = FARM_GLB_UPLOAD_PRESET
): Promise<FarmGlbOptimizeResult> {
  const originalBytes = source.byteLength;
  const deps = await loadTransformDeps();
  const document = await deps.io.readBinary(new Uint8Array(source));

  const geometryTransforms = [
    deps.dedup(),
    deps.prune(),
    deps.weld(),
    deps.simplify({
      simplifier: deps.MeshoptSimplifier,
      ratio: preset.simplifyRatio,
      error: preset.simplifyError,
    }),
    deps.quantize(),
  ];

  const finalizeTransforms = [deps.prune(), deps.meshopt({ encoder: deps.MeshoptEncoder })];

  try {
    await document.transform(
      ...geometryTransforms,
      deps.textureCompress({
        targetFormat: preset.textureFormat,
        resize: [preset.textureMaxSize, preset.textureMaxSize],
        slots: NORMAL_MAP_SLOT,
      }),
      ...finalizeTransforms
    );
  } catch (textureErr) {
    console.warn('[farm-glb] textureCompress failed; using geometry-only optimization.', textureErr);
    await document.transform(...geometryTransforms, ...finalizeTransforms);
  }

  const optimized = await deps.io.writeBinary(document);
  const buffer = optimized.buffer.slice(
    optimized.byteOffset,
    optimized.byteOffset + optimized.byteLength
  ) as ArrayBuffer;

  return {
    buffer,
    originalBytes,
    optimizedBytes: buffer.byteLength,
  };
}
