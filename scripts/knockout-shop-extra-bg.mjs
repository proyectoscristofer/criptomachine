/**
 * Quita fondos oscuros / checkerboard de iconos de extras de tienda → PNG con alpha real.
 * Uso: node scripts/knockout-shop-extra-bg.mjs
 */
import { writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const TARGETS = [
  { path: 'src/assets/shop/storm-shield.png', aggressive: true },
  { path: 'src/assets/shop/structural-reinforcement.png', aggressive: false },
];

function isCheckerboard(r, g, b) {
  const spread = Math.max(r, g, b) - Math.min(r, g, b);
  if (spread > 18) return false;
  return (r >= 170 && r <= 245) || (r >= 245 && r <= 255);
}

function alphaFromPixel(r, g, b, aggressive) {
  if (isCheckerboard(r, g, b)) return 0;

  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max - min;

  const hardCut = aggressive ? 42 : 22;
  const softCut = aggressive ? 110 : 55;

  if (max <= hardCut) return 0;
  if (max <= softCut) return Math.round(((max - hardCut) / (softCut - hardCut)) * 255);

  if (aggressive && sat < 28 && lum < 130) {
    return Math.round(Math.min(255, ((lum - hardCut) / (130 - hardCut)) * 255));
  }

  if (!aggressive && sat < 14 && lum < 95) {
    return Math.round(Math.min(255, ((lum - 22) / 73) * 255));
  }

  return 255;
}

async function knockout({ path: relPath, aggressive }) {
  const input = join(root, relPath);
  const sharp = (await import('sharp')).default;
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    data[i + 3] = Math.min(data[i + 3], alphaFromPixel(r, g, b, aggressive));
  }

  const out = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png({ compressionLevel: 9, adaptiveFiltering: true, effort: 10 })
    .toBuffer();

  writeFileSync(input, out);
  console.log(`OK ${relPath} (${info.width}x${info.height}, aggressive=${aggressive})`);
}

for (const target of TARGETS) {
  await knockout(target);
}
