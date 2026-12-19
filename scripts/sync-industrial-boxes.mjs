/**
 * Copia iconos de cajas industriales → public/box/icons/industrial/
 * Origen: META CRYPTO MACHINE/box/CAJAS/INDUSTRIAL/
 *
 * Uso: npm run sync:boxes:industrial
 */
import sharp from 'sharp';
import { mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'public', 'box', 'icons', 'industrial');
const SOURCE_ROOT = join(
  process.env.MCM_ASSETS ?? 'C:/Users/cristofer/Desktop/META CRYPTO MACHINE',
  'box',
  'CAJAS',
  'INDUSTRIAL'
);

/** Archivo fuente → slug en public/box/icons/industrial/ */
const BOX_MAP = [
  { file: 'RON-FOUNDRY.png', slug: 'iron-foundry' },
  { file: 'CORE-DRILL BORE.png', slug: 'core-drill' },
  { file: 'FLUX-REACTOR PULSE.png', slug: 'flux-reactor' },
  { file: 'STEEL-FORGE ANVIL.png', slug: 'steel-forge' },
  { file: 'GRID-MASTER NODE.png', slug: 'grid-master' },
  { file: 'MEGA-HASH UNIT.png', slug: 'mega-hash' },
];

const MAX_WIDTH = 480;

async function writeIcon(srcPath, destPath) {
  await sharp(srcPath)
    .resize(MAX_WIDTH, null, { fit: 'inside', withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile(destPath);
}

async function main() {
  if (!existsSync(SOURCE_ROOT)) {
    console.error(`No existe carpeta: ${SOURCE_ROOT}`);
    process.exit(1);
  }

  await mkdir(OUT, { recursive: true });
  console.log(`Origen: ${SOURCE_ROOT}\n`);

  let count = 0;
  for (const { file, slug } of BOX_MAP) {
    const src = join(SOURCE_ROOT, file);
    if (!existsSync(src)) {
      console.warn(`⚠ Falta: ${file}`);
      continue;
    }
    const dest = join(OUT, `${slug}.png`);
    await writeIcon(src, dest);
    console.log(`→ industrial/${slug}.png ← ${file}`);
    count += 1;
  }

  console.log(`\nTotal: ${count} iconos industriales en public/box/icons/industrial/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
