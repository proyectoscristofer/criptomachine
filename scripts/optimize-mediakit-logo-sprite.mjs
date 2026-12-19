/**
 * Build mediakit cover logo spritesheet (50% scale → WebP).
 * Source: Desktop/META CRYPTO MACHINE/ANIMACIONES/LOGO
 * Uso: node scripts/optimize-mediakit-logo-sprite.mjs
 */
import { copyFileSync, mkdirSync, readFileSync, statSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = join(process.env.USERPROFILE ?? '', 'Desktop', 'META CRYPTO MACHINE', 'ANIMACIONES', 'LOGO');
const inputPng = join(sourceDir, 'LOGO.png');
const inputJson = join(sourceDir, 'LOGO.json');
const outDir = join(root, 'public', 'mediakit', 'assets', 'logo');
const outputWebp = join(outDir, 'spritesheet.webp');
const outputJson = join(outDir, 'spritesheet.json');
const SCALE = 0.5;

async function main() {
  const sharp = (await import('sharp')).default;
  const meta = JSON.parse(readFileSync(inputJson, 'utf8'));
  const before = statSync(inputPng).size;
  const targetW = Math.round(meta.meta.size.w * SCALE);

  mkdirSync(outDir, { recursive: true });
  copyFileSync(inputJson, outputJson);

  await sharp(inputPng)
    .resize({ width: targetW, withoutEnlargement: true })
    .webp({ quality: 82, effort: 6 })
    .toFile(outputWebp);

  const after = statSync(outputWebp).size;
  const frameCount = Object.keys(meta.frames).length;
  console.log(
    `logo spritesheet: ${(before / 1024 / 1024).toFixed(2)} MB → ${(after / 1024).toFixed(0)} KB WebP (${SCALE * 100}% scale, ${frameCount} frames)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
