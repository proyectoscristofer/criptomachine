import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  applyFarm3dDetailToUrl,
  type Farm3dDetailLevel,
} from '../config/farmScene3dDetail';

let loader: GLTFLoader | null = null;

function getFarmGltfLoader(): GLTFLoader {
  if (!loader) {
    loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
  }
  return loader;
}

export async function loadFarmGltfScene(url: string): Promise<THREE.Group> {
  const gltf = await getFarmGltfLoader().loadAsync(url);
  return gltf.scene;
}

export async function loadFarmGltfSceneFromBlob(blob: Blob): Promise<THREE.Group> {
  const arrayBuffer = await blob.arrayBuffer();
  const gltf = await getFarmGltfLoader().parseAsync(arrayBuffer, '');
  return gltf.scene;
}

export async function loadFarmGltfSceneWithDetail(
  baseUrl: string,
  detail: Farm3dDetailLevel
): Promise<THREE.Group> {
  const detailedUrl = applyFarm3dDetailToUrl(baseUrl, detail);
  if (detailedUrl === baseUrl) {
    return loadFarmGltfScene(baseUrl);
  }
  try {
    return await loadFarmGltfScene(detailedUrl);
  } catch (primaryErr) {
    console.warn(
      `[farm-3d] Variante ${detailedUrl} no disponible; usando ${baseUrl}.`,
      primaryErr
    );
    return loadFarmGltfScene(baseUrl);
  }
}
