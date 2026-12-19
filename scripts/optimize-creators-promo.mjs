/**
 * Optimiza imágenes del programa de creadores → WebP en public/bulletin/
 * Uso: node scripts/optimize-creators-promo.mjs
 */
import sharp from 'sharp';
import { existsSync, statSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(root, 'public', 'bulletin');
const MAX_WIDTH = 1280;
const WEBP_QUALITY = 84;

const SOURCES = [
  { input: 'creators-program-promo.png', output: 'creators-program-promo.webp' },
  { input: 'creators-program-promo-ru.png', output: 'creators-program-promo-ru.webp' },
];

for (const { input, output } of SOURCES) {
  const inputPath = join(OUT_DIR, input);
  const outputPath = join(OUT_DIR, output);

  if (!existsSync(inputPath)) {
    console.warn(`Skip (no existe): ${inputPath}`);
    continue;
  }

  const before = statSync(inputPath).size;
  await sharp(inputPath)
    .rotate()
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY, effort: 6, smartSubsample: true })
    .toFile(outputPath);

  const after = statSync(outputPath).size;
  console.log(
    `${input} → ${output}: ${(before / 1024 / 1024).toFixed(2)} MB → ${(after / 1024).toFixed(0)} KB`
  );

  unlinkSync(inputPath);
  console.log(`  removed source ${input}`);
}

console.log('Done.');
