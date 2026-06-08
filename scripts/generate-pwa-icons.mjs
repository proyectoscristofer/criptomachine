/**
 * Genera iconos PNG 192/512 desde mcm-icon.png (requiere: npm install sharp --save-dev)
 */
import { existsSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = join(root, 'public', 'icons', 'mcm-icon.png');
const outDir = join(root, 'public', 'icons');

async function main() {
  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch {
    console.error('Instala sharp: npm install sharp --save-dev');
    process.exit(1);
  }

  if (!existsSync(sourcePath)) {
    console.error('Falta public/icons/mcm-icon.png');
    process.exit(1);
  }

  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

  await sharp(sourcePath).resize(192, 192).png().toFile(join(outDir, 'pwa-192.png'));
  await sharp(sourcePath).resize(512, 512).png().toFile(join(outDir, 'pwa-512.png'));
  await sharp(sourcePath).resize(32, 32).png().toFile(join(outDir, 'favicon-32.png'));
  console.log('Iconos PWA generados desde mcm-icon.png');
}

main();
