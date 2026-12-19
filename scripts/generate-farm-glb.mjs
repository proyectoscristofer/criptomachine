/**
 * Genera GLB de prueba para la granja 3D (rack + sala compacta).
 * Ejecutar: node scripts/generate-farm-glb.mjs
 */
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    result = null;
    onloadend = null;
    readAsArrayBuffer(blob) {
      void blob.arrayBuffer().then((buffer) => {
        this.result = buffer;
        this.onloadend?.({ target: this });
      });
    }
  };
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'farm', '3d');
mkdirSync(outDir, { recursive: true });

function exportGlb(object3d, filename) {
  const exporter = new GLTFExporter();
  return new Promise((resolve, reject) => {
    exporter.parse(
      object3d,
      (result) => {
        const buffer = Buffer.from(result);
        writeFileSync(join(outDir, filename), buffer);
        resolve(buffer.length);
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

function buildRack(accentHex) {
  const group = new THREE.Group();
  group.name = 'RackUnit';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x2a3344,
    metalness: 0.85,
    roughness: 0.35,
  });
  const accent = new THREE.Color(accentHex);
  const accentMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 1.6,
    metalness: 0.4,
    roughness: 0.45,
  });
  const fanMat = new THREE.MeshStandardMaterial({
    color: 0x111822,
    metalness: 0.6,
    roughness: 0.5,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.36), bodyMat);
  body.position.y = 0.36;
  body.name = 'Body';
  group.add(body);

  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.02), accentMat);
  strip.position.set(0, 0.58, 0.19);
  strip.name = 'AccentStrip';
  group.add(strip);

  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 16), fanMat);
  fan.rotation.x = Math.PI / 2;
  fan.position.set(0, 0.42, 0.2);
  fan.name = 'Fan';
  group.add(fan);

  const pedestal = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.08, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x1a2230, metalness: 0.7, roughness: 0.5 })
  );
  pedestal.position.y = 0.04;
  pedestal.name = 'Pedestal';
  group.add(pedestal);

  return group;
}

function buildRoomCompact() {
  const group = new THREE.Group();
  group.name = 'RoomCompact';

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 5),
    new THREE.MeshStandardMaterial({ color: 0x141a24, metalness: 0.5, roughness: 0.65 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.name = 'Floor';
  group.add(floor);

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 2.8),
    new THREE.MeshStandardMaterial({
      color: 0x0d1218,
      emissive: 0x0a2818,
      emissiveIntensity: 0.35,
      metalness: 0.3,
      roughness: 0.8,
    })
  );
  backWall.position.set(0, 1.4, -2.5);
  backWall.name = 'BackWall';
  group.add(backWall);

  const slotMat = new THREE.MeshStandardMaterial({
    color: 0x27f6ff,
    emissive: 0x27f6ff,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.35,
    metalness: 0.2,
    roughness: 0.6,
  });

  const slotPositions = [
    [-2.5, 0.01, -1.1],
    [-2.5, 0.01, 0],
    [-2.5, 0.01, 1.1],
    [2.5, 0.01, -1.1],
    [2.5, 0.01, 0],
    [2.5, 0.01, 1.1],
  ];

  slotPositions.forEach((pos, i) => {
    const marker = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), slotMat);
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(pos[0], pos[1], pos[2]);
    marker.name = `SlotMarker_${i}`;
    group.add(marker);
  });

  return group;
}

function buildProductionHud() {
  const group = new THREE.Group();
  group.name = 'ProductionHud';

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x141c28,
    metalness: 0.88,
    roughness: 0.32,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.4,
    metalness: 0.45,
    roughness: 0.4,
  });
  const mountMat = new THREE.MeshStandardMaterial({
    color: 0x0a1018,
    metalness: 0.75,
    roughness: 0.55,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x020810,
    emissive: 0x0a1820,
    emissiveIntensity: 0.35,
    metalness: 0.2,
    roughness: 0.15,
  });

  const w = 1.35;
  const h = 0.78;
  const d = 0.09;

  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.04), mountMat);
  backPlate.position.set(0, h / 2, -d * 0.35);
  backPlate.name = 'MountPlate';
  group.add(backPlate);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
  frame.position.set(0, h / 2, 0);
  frame.name = 'Frame';
  group.add(frame);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, h * 0.72), screenMat);
  screen.position.set(0, h / 2, d / 2 + 0.002);
  screen.name = 'ProductionScreen';
  group.add(screen);

  const topStrip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.035, 0.02), accentMat);
  topStrip.position.set(0, h - 0.05, d / 2 + 0.01);
  topStrip.name = 'TopAccent';
  group.add(topStrip);

  const bottomStrip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.025, 0.02), accentMat);
  bottomStrip.position.set(0, 0.05, d / 2 + 0.01);
  bottomStrip.name = 'BottomAccent';
  group.add(bottomStrip);

  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, h * 0.88, 0.03), accentMat);
    rail.position.set(side * (w / 2 - 0.02), h / 2, d / 2 + 0.008);
    rail.name = side < 0 ? 'LeftRail' : 'RightRail';
    group.add(rail);
  }

  for (const [x, y] of [
    [-w / 2 + 0.06, 0.06],
    [w / 2 - 0.06, 0.06],
    [-w / 2 + 0.06, h - 0.06],
    [w / 2 - 0.06, h - 0.06],
  ]) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10), mountMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(x, y, d / 2 + 0.012);
    bolt.name = 'Bolt';
    group.add(bolt);
  }

  const antenna = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.04), accentMat);
  antenna.position.set(w / 2 - 0.12, h + 0.04, -0.01);
  antenna.name = 'Antenna';
  group.add(antenna);

  return group;
}

async function main() {
  const rackBytes = await exportGlb(buildRack(0xff8a2a), 'rack-spark.glb');
  const nebulaBytes = await exportGlb(buildRack(0xc044ff), 'rack-nebula.glb');
  const roomBytes = await exportGlb(buildRoomCompact(), 'room-compact.glb');
  const hudBytes = await exportGlb(buildProductionHud(), 'production-hud.glb');
  console.log(`Wrote rack-spark.glb (${rackBytes} bytes)`);
  console.log(`Wrote rack-nebula.glb (${nebulaBytes} bytes)`);
  console.log(`Wrote room-compact.glb (${roomBytes} bytes)`);
  console.log(`Wrote production-hud.glb (${hudBytes} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
