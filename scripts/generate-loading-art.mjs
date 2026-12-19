/**
 * Render localized loading infographics → public/loading/*.png
 * Usage: npm run generate:loading
 */
import sharp from 'sharp';
import { mkdir } from 'fs/promises';
import { join } from 'path';
import { buildLoadingArtSvgs } from './loading-art-templates.mjs';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'public/loading');

async function main() {
  await mkdir(OUT, { recursive: true });
  const svgs = buildLoadingArtSvgs();

  for (const [name, svg] of Object.entries(svgs)) {
    const pngPath = join(OUT, `${name}.png`);
    await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(pngPath);
    console.log(`→ ${pngPath}`);
  }

  console.log('Done. Run: npm run optimize:loading');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
