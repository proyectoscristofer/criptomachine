/**
 * Copia PNG en resolución completa a public/mediakit/assets/downloads/
 * Uso: node scripts/sync-mediakit-downloads.mjs
 */
import { copyFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'mediakit', 'assets', 'downloads');

const MINERS = [
  { slug: 'spark', file: 'spark-v5-nova.png', label: 'Spark V5 NOVA' },
  { slug: 'andromeda', file: 'andromeda-v5.png', label: 'Andromeda V5' },
  { slug: 'nebula', file: 'nebula-v5-supernova.png', label: 'Nebula V5 SUPERNOVA' },
  { slug: 'titan-grid', file: 'titangrid-v5-overlord.png', label: 'Titan-Grid V5 OVERLORD' },
  { slug: 'void-runner', file: 'voidrunner-v5-abyss.png', label: 'Void-Runner V5 ABYSS' },
  { slug: 'genesis-prime', file: 'genesisprime-v5-omega.png', label: 'Genesis-Prime V5 OMEGA' },
];

const BOXES = [
  { icon: 'spark', file: 'box-spark.png' },
  { icon: 'andromeda', file: 'box-andromeda.png' },
  { icon: 'nebula', file: 'box-nebula.png' },
  { icon: 'titangrid', file: 'box-titangrid.png' },
  { icon: 'voidrunner', file: 'box-voidrunner.png' },
  { icon: 'genesisprime', file: 'box-genesisprime.png' },
];

function copyPair(src, dest) {
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  console.log(`  ${dest.replace(root + '\\', '').replace(root + '/', '')}`);
}

function main() {
  console.log('Sync mediakit downloads…');

  for (const m of MINERS) {
    copyPair(
      join(root, 'public', 'machines', m.slug, 'v5.png'),
      join(out, 'miners', m.file)
    );
  }

  for (const b of BOXES) {
    copyPair(
      join(root, 'public', 'box', 'icons', `${b.icon}.png`),
      join(out, 'boxes', b.file)
    );
  }

  copyPair(
    join(root, 'public', 'bulletin', 'meta-bot.png'),
    join(out, 'meta-bot', 'meta-bot.png')
  );

  copyPair(
    join(root, 'src', 'assets', 'meta-bot', 'spritesheet.png'),
    join(out, 'meta-bot', 'meta-bot-spritesheet-full.png')
  );

  console.log('Done.');
}

main();
