/**
 * Copia sprites industriales desde META CRYPTO MACHINE → public/machines/
 * Origen: Desktop/META CRYPTO MACHINE/maquinas/maquinas/INDUSTRIAL/{serie}/v1–v5.png
 *
 * Uso: npm run sync:machines:industrial
 */
import sharp from 'sharp';
import { mkdir, readdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'public', 'machines');
const SOURCE_ROOT = join(
  process.env.MCM_ASSETS ?? 'C:/Users/cristofer/Desktop/META CRYPTO MACHINE',
  'maquinas',
  'maquinas',
  'INDUSTRIAL'
);

/** Carpeta fuente → slug en public/machines */
const SERIES_MAP = [
  { folder: 'IRON-FOUNDRY FURNACE', slug: 'iron-foundry' },
  { folder: 'CORE-DRILL BORE', slug: 'core-drill' },
  { folder: 'FLUX-REACTOR PULSE', slug: 'flux-reactor' },
  { folder: 'STEEL-FORGE ANVIL', slug: 'steel-forge' },
  { folder: 'GRID-MASTER NODE', slug: 'grid-master' },
  { folder: 'MEGA-HASH UNIT', slug: 'mega-hash' },
];

const TARGET_W = 560;
const TARGET_H = 420;

async function findTierFile(dir, tier) {
  const names = [
    `v${tier}.png`,
    `V${tier}.png`,
    `V${tier} PNG.png`,
  ];
  for (const name of names) {
    const full = join(dir, name);
    if (existsSync(full)) return full;
  }
  const entries = await readdir(dir);
  const re = new RegExp(`^v${tier}(\\s|\\.|-|$)`, 'i');
  const match = entries.find((e) => re.test(e) && /\.png$/i.test(e));
  return match ? join(dir, match) : null;
}

async function writePng(srcPath, destPath, dirty) {
  let img = sharp(srcPath).ensureAlpha();
  if (dirty) {
    img = img.modulate({ saturation: 0.55, brightness: 0.92 });
  }
  await img
    .resize(TARGET_W, TARGET_H, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(destPath);
}

/** Fondo hero de tarjetas — blur del sprite V5, oscurecido */
async function writeFondo(srcPath, destPath) {
  const overlay = await sharp({
    create: {
      width: 1,
      height: 1,
      channels: 4,
      background: { r: 3, g: 7, b: 18, alpha: 0.55 },
    },
  })
    .png()
    .toBuffer();

  await sharp(srcPath)
    .resize(800, 600, { fit: 'cover', position: 'centre' })
    .blur(14)
    .modulate({ brightness: 0.62, saturation: 1.15 })
    .composite([{ input: overlay, tile: true, blend: 'over' }])
    .png({ compressionLevel: 9 })
    .toFile(destPath);
}

async function syncSeries({ folder, slug }) {
  const srcDir = join(SOURCE_ROOT, folder);
  if (!existsSync(srcDir)) {
    console.warn(`⚠ Sin carpeta fuente: ${srcDir}`);
    return 0;
  }

  let count = 0;
  for (let tier = 1; tier <= 5; tier++) {
    const src = await findTierFile(srcDir, tier);
    if (!src) {
      console.warn(`⚠ ${folder}: falta tier V${tier}`);
      continue;
    }

    const cleanDir = join(OUT, slug);
    const dirtyDir = join(OUT, slug, 'dirty');
    await mkdir(cleanDir, { recursive: true });
    await mkdir(dirtyDir, { recursive: true });

    const destClean = join(cleanDir, `v${tier}.png`);
    const destDirty = join(dirtyDir, `v${tier}.png`);
    await writePng(src, destClean, false);
    await writePng(src, destDirty, true);
    console.log(`→ ${slug}/v${tier}.png (+ dirty) ← ${src.replace(SOURCE_ROOT, 'INDUSTRIAL')}`);
    count += 2;
  }

  const fondoSrc = (await findTierFile(srcDir, 5)) ?? (await findTierFile(srcDir, 1));
  if (fondoSrc) {
    const fondoDest = join(OUT, slug, 'fondo.png');
    await writeFondo(fondoSrc, fondoDest);
    console.log(`→ ${slug}/fondo.png ← ${fondoSrc.replace(SOURCE_ROOT, 'INDUSTRIAL')}`);
    count += 1;
  }

  return count;
}

async function main() {
  if (!existsSync(SOURCE_ROOT)) {
    console.error(`No existe carpeta industrial: ${SOURCE_ROOT}`);
    process.exit(1);
  }

  console.log(`Origen: ${SOURCE_ROOT}\n`);
  let total = 0;
  for (const series of SERIES_MAP) {
    total += await syncSeries(series);
  }

  console.log(`\nTotal: ${total} archivos industriales en public/machines/.`);
  console.log('Opcional: npm run optimize:machines');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
