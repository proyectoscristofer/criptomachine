/**
 * Aplica sprites industriales copiando los mineros 3D existentes (560×420).
 * Cada línea industrial usa una serie base distinta + mismo tier V1–V5.
 *
 * Uso: npm run apply:machines:industrial
 */
import sharp from 'sharp';
import { mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..');
const MACHINES = join(ROOT, 'public', 'machines');

/**
 * tierDest 1–5 → archivo fuente (permite desfase entre series)
 */
const SERIES = [
  { slug: 'iron-foundry', source: 'titan-grid', tierMap: (t) => t },
  { slug: 'core-drill', source: 'void-runner', tierMap: (t) => t },
  { slug: 'flux-reactor', source: 'nebula', tierMap: (t) => t },
  { slug: 'steel-forge', source: 'andromeda', tierMap: (t) => Math.min(t, 5) },
  { slug: 'grid-master', source: 'grid-master', tierMap: (t) => t },
  { slug: 'mega-hash', source: 'genesis-prime', tierMap: (t) => t },
];

const TIERS = [1, 2, 3, 4, 5];

function sourceFile(source, tier, dirty) {
  const andromedaTier = source === 'andromeda' && tier === 1 ? 'v0' : `v${tier}`;
  const name = source === 'andromeda' ? andromedaTier + '.png' : `v${tier}.png`;
  return join(MACHINES, source, dirty ? 'dirty' : '', name);
}

async function copyMiner(series, tierDest, dirty) {
  const tierSrc = series.tierMap(tierDest);
  let srcPath = join(MACHINES, series.source, dirty ? 'dirty' : '', `v${tierSrc}.png`);

  if (series.source === 'andromeda' && tierDest === 1) {
    srcPath = join(MACHINES, 'andromeda', dirty ? 'dirty' : '', 'v0.png');
  }

  if (!existsSync(srcPath)) {
    throw new Error(`Missing source: ${srcPath}`);
  }

  const destDir = join(MACHINES, series.slug, dirty ? 'dirty' : '');
  await mkdir(destDir, { recursive: true });
  const destPath = join(destDir, `v${tierDest}.png`);

  await sharp(srcPath)
    .resize(560, 420, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(destPath);

  return destPath;
}

async function main() {
  let count = 0;
  for (const series of SERIES) {
    for (const tier of TIERS) {
      for (const dirty of [false, true]) {
        const out = await copyMiner(series, tier, dirty);
        console.log(`→ ${out.replace(ROOT + '\\', '').replace(ROOT + '/', '')}`);
        count += 1;
      }
    }
  }
  console.log(`\nApplied ${count} industrial sprites (6 series × 5 tiers × clean/dirty).`);
  console.log('Run: npm run optimize:machines');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
