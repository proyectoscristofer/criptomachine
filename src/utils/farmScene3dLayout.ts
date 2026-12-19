import * as THREE from 'three';
import type { Farm3dSlotLayout } from '../config/farmScene3d';
import { DEFAULT_CAMERA_HEIGHT_PERCENT, FARM_3D_CAMERA } from '../config/farmScene3d';

const SLOT_NAME = /^(slot|rack|pedestal)[-_ ]?\d+$/i;

export interface RoomFrame {
  box: THREE.Box3;
  size: THREE.Vector3;
  center: THREE.Vector3;
}

export function computeRoomFrame(room: THREE.Object3D): RoomFrame {
  const box = new THREE.Box3().setFromObject(room);
  return {
    box,
    size: box.getSize(new THREE.Vector3()),
    center: box.getCenter(new THREE.Vector3()),
  };
}

/** Coloca el suelo del GLB en y=0 y centra en X/Z. */
export function centerRoomOnFloor(room: THREE.Object3D, frame: RoomFrame): void {
  room.position.x -= frame.center.x;
  room.position.z -= frame.center.z;
  room.position.y -= frame.box.min.y;
  room.updateMatrixWorld(true);
}

export function getRoomCameraTarget(box: THREE.Box3): THREE.Vector3 {
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  return new THREE.Vector3(
    center.x,
    center.y + size.y * FARM_3D_CAMERA.lookAtHeightRatio,
    center.z
  );
}

export function getRoomCameraDistance(box: THREE.Box3, aspect = 16 / 9): number {
  const cfg = FARM_3D_CAMERA;
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 1);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const radius = Math.max(sphere.radius, maxDim * 0.4);
  const fovRad = (cfg.fov * Math.PI) / 180;
  const fitHeightDistance = radius / Math.sin(fovRad / 2);
  const fitWidthDistance = radius / (Math.sin(fovRad / 2) * aspect);
  return Math.max(fitHeightDistance, fitWidthDistance) * cfg.padding;
}

export function frameCameraToRoom(
  camera: THREE.PerspectiveCamera,
  box: THREE.Box3,
  aspect = 16 / 9
): THREE.Vector3 {
  const cfg = FARM_3D_CAMERA;
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 1);
  const target = getRoomCameraTarget(box);
  const distance = getRoomCameraDistance(box, aspect);

  camera.fov = cfg.fov;
  camera.aspect = aspect;

  const azimuth = (cfg.azimuthDeg * Math.PI) / 180;
  const elevation = (cfg.elevationDeg * Math.PI) / 180;
  const offset = new THREE.Vector3(
    Math.cos(elevation) * Math.sin(azimuth),
    Math.sin(elevation),
    Math.cos(elevation) * Math.cos(azimuth)
  ).multiplyScalar(distance);

  camera.near = Math.max(0.01, maxDim * 0.001);
  camera.far = maxDim * 30;
  camera.position.copy(target).add(offset);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  return target;
}

export function updateSceneFog(scene: THREE.Scene, box: THREE.Box3): void {
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 1);
  scene.fog = new THREE.Fog(0x060a12, maxDim * 0.4, maxDim * 4.5);
}

export function findNamedSlotLayouts(room: THREE.Object3D): Farm3dSlotLayout[] | null {
  const markers: { id: number; obj: THREE.Object3D }[] = [];
  room.traverse((obj) => {
    const match = obj.name.match(SLOT_NAME);
    if (!match) return;
    const num = Number.parseInt(obj.name.replace(/\D+/g, ''), 10);
    markers.push({ id: Number.isFinite(num) ? num : markers.length, obj });
  });
  if (!markers.length) return null;

  markers.sort((a, b) => a.id - b.id);
  return markers.map((marker, index) => {
    const pos = new THREE.Vector3();
    marker.obj.getWorldPosition(pos);
    const faceCenter = pos.x < 0 ? 0.45 : -0.45;
    return {
      id: index,
      position: [pos.x, pos.y, pos.z],
      rotationY: faceCenter,
    };
  });
}

export function buildFarm3dSlotsFromBox(box: THREE.Box3, slotCount: number): Farm3dSlotLayout[] {
  const size = box.getSize(new THREE.Vector3());
  const min = box.min;
  const floorY = min.y + Math.max(size.y * 0.02, 0.02);
  const leftX = min.x + size.x * 0.22;
  const rightX = min.x + size.x * 0.78;
  const rows = Math.max(1, Math.ceil(slotCount / 2));

  const slots: Farm3dSlotLayout[] = [];
  for (let row = 0; row < rows; row += 1) {
    const t = rows === 1 ? 0.5 : row / (rows - 1);
    const z = min.z + size.z * (0.24 + t * 0.52);
    slots.push({ id: slots.length, position: [leftX, floorY, z], rotationY: 0.42 });
    if (slots.length >= slotCount) break;
    slots.push({ id: slots.length, position: [rightX, floorY, z], rotationY: -0.42 });
    if (slots.length >= slotCount) break;
  }

  return slots.slice(0, slotCount);
}

export function getRackScaleForRoom(roomBox: THREE.Box3, rack: THREE.Object3D): number {
  const roomSize = roomBox.getSize(new THREE.Vector3());
  const rackBox = new THREE.Box3().setFromObject(rack);
  const rackSize = rackBox.getSize(new THREE.Vector3());
  const targetHeight = roomSize.y * 0.26;
  return targetHeight / Math.max(rackSize.y, 0.001);
}

export function placeRackOnSlot(rack: THREE.Object3D, slot: Farm3dSlotLayout, scale: number): void {
  rack.scale.setScalar(scale);
  rack.rotation.set(slot.rotationX ?? 0, slot.rotationY, 0);
  rack.position.set(slot.position[0], 0, slot.position[2]);
  rack.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rack);
  rack.position.y = slot.position[1] - box.min.y;
}

export interface CameraHeightState {
  appliedOffset: number;
}

export function getCameraHeightOffset(roomBox: THREE.Box3, heightPercent: number): number {
  const size = roomBox.getSize(new THREE.Vector3());
  const maxShift = size.y * FARM_3D_CAMERA.heightShiftRatio;
  const t = (THREE.MathUtils.clamp(heightPercent, 0, 100) - DEFAULT_CAMERA_HEIGHT_PERCENT) / DEFAULT_CAMERA_HEIGHT_PERCENT;
  return t * maxShift;
}

/** Sube/baja cámara y objetivo a la par (sin cambiar inclinación). */
export function applyCameraHeightOffset(
  camera: THREE.PerspectiveCamera,
  controls: { target: THREE.Vector3 },
  roomBox: THREE.Box3,
  heightPercent: number,
  state: CameraHeightState
): void {
  const desired = getCameraHeightOffset(roomBox, heightPercent);
  const delta = desired - state.appliedOffset;
  camera.position.y += delta;
  controls.target.y += delta;
  state.appliedOffset = desired;
}

export function resetCameraHeightOffset(state: CameraHeightState): void {
  state.appliedOffset = 0;
}

const FLOOR_NAME = /floor|suelo|ground|plane|piso|base/i;

function removeFarmLights(scene: THREE.Scene): void {
  const toRemove = scene.children.filter((obj) => obj.userData.farmLight);
  for (const obj of toRemove) {
    scene.remove(obj);
    disposeFarmLightObject(obj);
  }
}

function disposeFarmLightObject(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const mesh = child as THREE.Mesh;
    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) mat.dispose();
  });
}

/** Mejora materiales del suelo para que reciban mejor la luz del techo. */
export function enhanceRoomFloorMaterials(room: THREE.Object3D): void {
  room.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    if (!FLOOR_NAME.test(mesh.name)) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      mat.roughness = 0.82;
      mat.metalness = 0.06;
      mat.envMapIntensity = 0.35;
    }
  });
}

/** Luces ocultas en el techo (solo iluminación, sin geometría visible). */
export function setupFarmRoomLighting(scene: THREE.Scene, box: THREE.Box3, isLow: boolean): void {
  removeFarmLights(scene);

  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const min = box.min;
  const max = box.max;
  const span = Math.max(size.x, size.y, size.z, 1);
  const ceilingY = max.y - size.y * 0.035;
  const floorY = min.y + 0.02;

  const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, isLow ? 0.38 : 0.52);
  hemi.position.set(center.x, ceilingY, center.z);
  hemi.userData.farmLight = true;
  scene.add(hemi);

  const ambientBoost = new THREE.AmbientLight(0x64748b, isLow ? 0.12 : 0.18);
  ambientBoost.userData.farmLight = true;
  scene.add(ambientBoost);

  const keyLight = new THREE.DirectionalLight(0xf8fafc, isLow ? 0.48 : 0.62);
  keyLight.position.set(center.x + span * 0.45, ceilingY + span * 0.25, center.z + span * 0.35);
  keyLight.userData.farmLight = true;
  scene.add(keyLight);

  const lightRig = new THREE.Group();
  lightRig.userData.farmLight = true;

  const stripRows = isLow ? 2 : 3;
  const stripCols = isLow ? 1 : 2;

  for (let row = 0; row < stripRows; row += 1) {
    const rowT = row / Math.max(stripRows - 1, 1);
    const z = min.z + size.z * (0.22 + rowT * 0.56);

    for (let col = 0; col < stripCols; col += 1) {
      const colT = col / Math.max(stripCols - 1, 1);
      const x = min.x + size.x * (0.28 + colT * 0.44);

      const glow = new THREE.PointLight(0xbae6fd, isLow ? 0.35 : 0.55, span * 1.1);
      glow.position.set(x, ceilingY - size.y * 0.015, z);
      lightRig.add(glow);

      const spot = new THREE.SpotLight(
        0xf0f9ff,
        isLow ? 0.42 : 0.65,
        span * 2.4,
        Math.PI / 3.2,
        0.4,
        1.15
      );
      spot.position.set(x, ceilingY - size.y * 0.03, z);
      spot.target.position.set(x, floorY, z);
      lightRig.add(spot);
      lightRig.add(spot.target);
    }
  }

  const cyanAccent = new THREE.PointLight(0x22d3ee, isLow ? 0.22 : 0.38, span * 1.8);
  cyanAccent.position.set(min.x + size.x * 0.12, ceilingY * 0.6 + floorY * 0.4, center.z);
  lightRig.add(cyanAccent);

  const magentaAccent = new THREE.PointLight(0xe879f9, isLow ? 0.14 : 0.26, span * 1.6);
  magentaAccent.position.set(max.x - size.x * 0.12, ceilingY * 0.55 + floorY * 0.45, center.z);
  lightRig.add(magentaAccent);

  scene.add(lightRig);
}
