/**
 * Copia el logo de Polkan News desde la carpeta del proyecto (si existe).
 * Fuente por defecto: Desktop/META CRYPTO MACHINE/noticias/LOGO.png
 */
import { copyFile, mkdir, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';

const OUT = 'public/news/polkan-logo.png';
const DEFAULT_SRC = join(
  homedir(),
  'Desktop',
  'META CRYPTO MACHINE',
  'noticias',
  'LOGO.png'
);

const src = process.env.POLKAN_LOGO_SRC?.trim() || DEFAULT_SRC;

async function exists(path) {
  try {
    await access(path, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

if (await exists(src)) {
  await mkdir(dirname(OUT), { recursive: true });
  await copyFile(src, OUT);
  console.log(`✓ Logo Polkan → ${OUT}`);
} else if (await exists(OUT)) {
  console.log(`✓ Logo Polkan ya en ${OUT}`);
} else {
  console.warn(`⚠ Logo no encontrado (${src}). Añade public/news/polkan-logo.png manualmente.`);
}
