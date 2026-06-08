import sharp from 'sharp';
import { readdir, mkdir, copyFile } from 'fs/promises';
import { join } from 'path';

const PROJECT = join(import.meta.dirname);
const ASSETS = join(
  'C:',
  'Users',
  'cristofer',
  '.cursor',
  'projects',
  'c-Users-cristofer-Desktop-meta-crypto-machine',
  'assets'
);

const FORMATS = {
  'feed-4x5': { width: 1080, height: 1350 },
  'feed-1x1': { width: 1080, height: 1080 },
  'story-9x16': { width: 1080, height: 1920 },
};

const FEED_SOURCES = [
  'ig-feed-01-hero-granja.png',
  'ig-feed-02-gameplay-loop.png',
  'ig-feed-03-gestion-diaria.png',
  'ig-feed-04-comunidad-referidos.png',
  'ig-feed-05-cta-jugar.png',
];

const bg = { r: 3, g: 7, b: 18, alpha: 1 };

async function exportExact(srcPath, outPath, w, h) {
  await sharp(srcPath)
    .resize(w, h, { fit: 'cover', position: 'centre' })
    .png({ compressionLevel: 9 })
    .toFile(outPath);
}

const exportRoot = join(PROJECT, 'export');
await mkdir(exportRoot, { recursive: true });

for (const file of FEED_SOURCES) {
  const src = join(ASSETS, file);
  const base = file.replace(/\.png$/i, '');

  for (const [key, { width, height }] of Object.entries(FORMATS)) {
    const dir = join(exportRoot, key);
    await mkdir(dir, { recursive: true });
    await exportExact(src, join(dir, `${base}.png`), width, height);
    console.log(`${key}/${base}.png → ${width}×${height}`);
  }
}

console.log('\nListo:', exportRoot);
