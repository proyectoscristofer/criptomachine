/**
 * Optimiza banderas del selector de idioma (public/flags/*.png → WebP).
 * Uso: node scripts/optimize-flag-icons.mjs
 */
import { existsSync, readdirSync, unlinkSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const flagsDir = join(root, 'public', 'flags');
const MAX_HEIGHT = 96;
const WEBP_QUALITY = 82;

async function main() {
  const sharp = (await import('sharp')).default;

  if (!existsSync(flagsDir)) {
    console.error('No existe public/flags/');
    process.exit(1);
  }

  const pngs = readdirSync(flagsDir).filter((f) => f.toLowerCase().endsWith('.png'));
  if (pngs.length === 0) {
    console.error('No hay PNG en public/flags/');
    process.exit(1);
  }

  let totalBefore = 0;
  let totalAfter = 0;

  for (const file of pngs) {
    const input = join(flagsDir, file);
    const base = file.replace(/\.png$/i, '');
    const output = join(flagsDir, `${base}.webp`);

    const before = (await import('fs')).statSync(input).size;
    totalBefore += before;

    await sharp(input)
      .resize({ height: MAX_HEIGHT, withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY, effort: 6 })
      .toFile(output);

    const after = (await import('fs')).statSync(output).size;
    totalAfter += after;

    unlinkSync(input);
    console.log(`${file} → ${base}.webp  ${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(1)} KB`);
  }

  console.log(
    `Total: ${(totalBefore / 1024 / 1024).toFixed(2)} MB → ${(totalAfter / 1024).toFixed(1)} KB`
  );
}

main();
