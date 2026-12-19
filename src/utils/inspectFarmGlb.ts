import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface FarmGlbStats {
  fileBytes: number;
  meshes: number;
  materials: number;
  textures: number;
  triangles: number;
  vertices: number;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export async function inspectFarmGlbBlob(blob: Blob): Promise<FarmGlbStats> {
  const arrayBuffer = await blob.arrayBuffer();
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(arrayBuffer, '');

  let meshes = 0;
  let materials = 0;
  let textures = 0;
  let triangles = 0;
  let vertices = 0;
  const materialSet = new Set<THREE.Material>();
  const textureSet = new Set<THREE.Texture>();

  gltf.scene.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    meshes += 1;
    const mesh = obj as THREE.Mesh;
    const geometry = mesh.geometry;
    if (!geometry) return;

    const position = geometry.getAttribute('position');
    if (position) vertices += position.count;

    const index = geometry.getIndex();
    if (index) triangles += Math.floor(index.count / 3);
    else if (position) triangles += Math.floor(position.count / 3);

    const meshMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of meshMaterials) {
      if (!mat) continue;
      materialSet.add(mat);
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'] as const) {
        const tex = (mat as unknown as Record<string, THREE.Texture | null | undefined>)[key];
        if (tex) textureSet.add(tex);
      }
    }
  });

  materials = materialSet.size;
  textures = textureSet.size;

  const box = new THREE.Box3().setFromObject(gltf.scene);
  const size = box.getSize(new THREE.Vector3());

  return {
    fileBytes: blob.size,
    meshes,
    materials,
    textures,
    triangles,
    vertices,
    sizeX: round3(size.x),
    sizeY: round3(size.y),
    sizeZ: round3(size.z),
  };
}

export function formatFarmGlbStatsSummary(stats: FarmGlbStats): string {
  const dims = `${stats.sizeX}×${stats.sizeY}×${stats.sizeZ}`;
  return `${stats.triangles.toLocaleString()} tris · ${stats.vertices.toLocaleString()} verts · ${stats.meshes} meshes · ${dims}`;
}
