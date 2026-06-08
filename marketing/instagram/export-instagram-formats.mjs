import sharp from 'sharp';
import { readdir, mkdir } from 'fs/promises';
import { join } from 'path';

const SRC = join(import.meta.dirname);
const OUT = join(SRC, 'export');

/** Instagram official safe zones */
const FORMATS = {
  'feed-4x5': { width: 1080, height: 1350, label: 'Feed 4:5' },
  'feed-1x1': { width: 1080, height: 1080, label: 'Feed 1:1' },
  'story-9x16': { width: 1080, height: 1920, label: 'Story/Reels 9:16' },
};

const SOURCE_FILES = [
  'instagram-01-hero-granja.png',
  'instagram-02-gameplay-loop.png',
  'instagram-03-gestion-diaria.png',
  'instagram-04-comunidad-referidos.png',
  'instagram-05-cta-jugar.png',
];

async function exportOne(srcPath, outPath, w, h) {
  const bg = { r: 3, g: 7, b: 18, alpha: 1 }; // #030712

  await sharp(srcPath)
    .resize(w, h, {
      fit: 'contain',
      background: bg,
      position: 'centre',
    })
    .png({ compressionLevel: 9 })
    .toFile(outPath);
}

await mkdir(OUT, { recursive: true });

for (const file of SOURCE_FILES) {
  const src = join(SRC, file);
  const base = file.replace(/\.png$/i, '');

  for (const [key, { width, height }] of Object.entries(FORMATS)) {
    const dir = join(OUT, key);
    await mkdir(dir, { recursive: true });
    const dest = join(dir, `${base}.png`);
    await exportOne(src, dest, width, height);
    console.log(`OK ${key}/${base}.png (${width}x${height})`);
  }
}

console.log('Done:', OUT);
