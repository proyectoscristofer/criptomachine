/** Inspecciona bounds de un GLB para calibrar cámara y slots. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const rel = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'farm', '3d', 'base.glb');
const path = join(process.cwd(), rel);
const buffer = readFileSync(path);

const loader = new GLTFLoader();
const gltf = await loader.parseAsync(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength), '');
const box = new THREE.Box3().setFromObject(gltf.scene);
const size = box.getSize(new THREE.Vector3());
const center = box.getCenter(new THREE.Vector3());

console.log('file:', path);
console.log('min:', box.min.toArray().map((n) => +n.toFixed(3)));
console.log('max:', box.max.toArray().map((n) => +n.toFixed(3)));
console.log('size:', size.toArray().map((n) => +n.toFixed(3)));
console.log('center:', center.toArray().map((n) => +n.toFixed(3)));

gltf.scene.traverse((obj) => {
  if (obj.name) console.log('node:', obj.name, obj.type);
});
