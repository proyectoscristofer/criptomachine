/**
 * Convierte imágenes editoriales de noticias a WebP en public/news-images/
 * (CDN de Firebase Hosting — carga rápida sin depender de Storage).
 */
import sharp from 'sharp';
import { mkdir, readdir } from 'node:fs/promises';
import { join, extname, basename } from 'node:path';

const SRC_DIR = 'public/docs/editorial';
const OUT_DIR = 'public/news-images/editorial';

const SOURCES = [
  { name: 'alianza-socios-1', file: 'alianza-socios-1.png' },
  { name: 'alianza-socios-2', file: 'alianza-socios-2.jpeg' },
];

await mkdir(OUT_DIR, { recursive: true });

for (const { name, file } of SOURCES) {
  const input = join(SRC_DIR, file);
  const output = join(OUT_DIR, `${name}.webp`);
  await sharp(input)
    .rotate()
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 })
    .toFile(output);
  console.log(`✓ ${file} → news-images/editorial/${name}.webp`);
}

// Limpia webp huérfanos si cambian los nombres
const expected = new Set(SOURCES.map((s) => `${s.name}.webp`));
for (const entry of await readdir(OUT_DIR)) {
  if (entry.endsWith('.webp') && !expected.has(entry)) {
    console.log(`(skip orphan ${entry})`);
  }
}
