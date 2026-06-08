/**
 * Optimiza meta-bot.png (src, public y promo).
 * Uso: node scripts/optimize-meta-bot.mjs
 */
import { existsSync, statSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_WIDTH = 560;
const targets = [
  join(root, 'src', 'assets', 'meta-bot.png'),
  join(root, 'public', 'assets', 'meta-bot.png'),
  join(root, 'promo', 'assets', 'meta-bot.png'),
];

async function main() {
  const sharp = (await import('sharp')).default;
  let totalBefore = 0;
  let totalAfter = 0;

  for (const input of targets) {
    if (!existsSync(input)) {
      console.warn(`Skip (no existe): ${input}`);
      continue;
    }
    const before = statSync(input).size;
    totalBefore += before;
    const buffer = await sharp(input)
      .rotate()
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .png({ compressionLevel: 9, adaptiveFiltering: true, effort: 10 })
      .toBuffer();
    writeFileSync(input, buffer);
    totalAfter += buffer.length;
    const rel = input.replace(root + '\\', '').replace(root + '/', '');
    console.log(`${rel}: ${(before / 1024).toFixed(0)} KB → ${(buffer.length / 1024).toFixed(1)} KB`);
  }

  console.log(
    `Total: ${(totalBefore / 1024 / 1024).toFixed(2)} MB → ${(totalAfter / 1024).toFixed(1)} KB`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
