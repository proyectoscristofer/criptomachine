/**
 * Optimize GTA loading screen art → WebP in src/assets/loading/.
 * Usage: npm run optimize:loading
 * Source PNGs: public/loading/*.png (promotional art from EDICIONES)
 */
import sharp from 'sharp';
import { statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const TARGET_W = 1280;
const TARGET_H = 520;
const WEBP_QUALITY = 78;

const LOCALES = ['', '-pl', '-ru', '-zh'];

const BASES = [
  { name: 'deposito-ciclo', label: 'Deposita · Compra · Retira' },
  { name: 'referidos', label: 'Referidos +10%' },
  { name: 'meta-bot', label: 'Meta Bot' },
  { name: 'fusion-lab', label: 'Laboratorio de Fusión' },
  { name: 'marketplace', label: 'Marketplace P2P' },
  { name: 'inventory-update', label: 'Inventario' },
];

const SOURCES = BASES.flatMap(({ name, label }) =>
  LOCALES.map((suffix) => ({
    input: join(ROOT, `public/loading/${name}${suffix}.png`),
    output: join(ROOT, `src/assets/loading/${name}${suffix}.webp`),
    label: `${label} ${suffix || 'ES'}`,
  }))
);

for (const { input, output, label } of SOURCES) {
  const info = await sharp(input)
    .rotate()
    .resize(TARGET_W, TARGET_H, { fit: 'cover', position: 'centre' })
    .webp({ quality: WEBP_QUALITY, effort: 6, smartSubsample: true })
    .toFile(output);

  const originalBytes = statSync(input).size;
  const saved = Math.round((1 - info.size / originalBytes) * 100);
  console.log(`→ [${label}] ${output}`);
  console.log(`  ${info.width}×${info.height} — ${(info.size / 1024).toFixed(1)} KB (−${saved}%)`);
}
