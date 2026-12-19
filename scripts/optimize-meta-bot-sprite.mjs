/**
 * Reduce Meta Bot spritesheet for web (50% scale → WebP).
 * Uso: node scripts/optimize-meta-bot-sprite.mjs
 */
import { readFileSync, statSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const inputPng = join(root, 'src', 'assets', 'meta-bot', 'spritesheet.png');
const outputWebp = join(root, 'src', 'assets', 'meta-bot', 'spritesheet.webp');
const SCALE = 0.5;

async function main() {
  const sharp = (await import('sharp')).default;
  const meta = JSON.parse(readFileSync(join(root, 'src', 'assets', 'meta-bot', 'spritesheet.json'), 'utf8'));
  const before = statSync(inputPng).size;
  const targetW = Math.round(meta.meta.size.w * SCALE);

  await sharp(inputPng)
    .resize({ width: targetW, withoutEnlargement: true })
    .webp({ quality: 82, effort: 6 })
    .toFile(outputWebp);

  const after = statSync(outputWebp).size;
  console.log(
    `spritesheet: ${(before / 1024 / 1024).toFixed(2)} MB → ${(after / 1024).toFixed(0)} KB WebP (${SCALE * 100}% scale)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
