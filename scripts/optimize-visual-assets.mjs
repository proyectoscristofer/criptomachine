/**
 * Optimiza todo el contenido visual de la app (PNG/WebP).
 * Uso: node scripts/optimize-visual-assets.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PNG_OPTS = { compressionLevel: 9, adaptiveFiltering: true, effort: 10 };
const MIN_SAVINGS = 0.05;

const PNG_DIRS = [
  { dir: 'public/machines', maxWidth: 560 },
  { dir: 'public/box/fondos', maxWidth: 640 },
  { dir: 'public/box/icons', maxWidth: 400 },
  { dir: 'public/fragments', maxWidth: 400 },
  { dir: 'promo/assets/box-fondos', maxWidth: 640 },
  { dir: 'promo/assets/machines/andromeda', maxWidth: 560 },
  { dir: 'promo/assets/machines/nebula', maxWidth: 560 },
  { dir: 'promo/assets/machines/spark', maxWidth: 560 },
  { dir: 'promo/assets/machines/titan-grid', maxWidth: 560 },
  { dir: 'promo/assets/machines/void-runner', maxWidth: 560 },
  { dir: 'promo/assets/machines/genesis-prime', maxWidth: 560 },
];

const PNG_FILES = [
  { rel: 'public/icons/mcm-icon.png', maxWidth: 512, sync: ['src/assets/mcm-icon.png', 'promo/assets/mcm-icon.png'] },
  { rel: 'src/assets/meta-bot.png', maxWidth: 560, sync: ['public/assets/meta-bot.png', 'promo/assets/meta-bot.png'] },
  { rel: 'promo/assets/miner-andromeda.png', maxWidth: 560 },
  { rel: 'src/assets/hero.png', maxWidth: 800 },
  { rel: 'src/assets/crypto/bitcoin.png', maxWidth: 96 },
  { rel: 'src/assets/crypto/tron.png', maxWidth: 96 },
  { rel: 'src/assets/crypto/binance.png', maxWidth: 96 },
];

function collectPngs(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectPngs(full));
    else if (entry.name.toLowerCase().endsWith('.png')) out.push(full);
  }
  return out;
}

async function optimizePngFile(sharp, input, maxWidth) {
  const before = statSync(input).size;
  const meta = await sharp(input).metadata();
  let pipeline = sharp(input).rotate();
  if ((meta.width ?? 0) > maxWidth) {
    pipeline = pipeline.resize({ width: maxWidth, withoutEnlargement: true });
  }
  const buffer = await pipeline.png(PNG_OPTS).toBuffer();
  const saved = buffer.length < before * (1 - MIN_SAVINGS);
  if (saved) writeFileSync(input, buffer);
  return { before, after: saved ? buffer.length : before, saved };
}

async function optimizeFondo(sharp, relPng, relWebp, webpQuality = 82) {
  const input = join(root, relPng);
  const output = join(root, relWebp);
  if (!existsSync(input)) return null;

  const before = statSync(input).size;
  await sharp(input)
    .rotate()
    .resize({ width: 1280, withoutEnlargement: true })
    .webp({ quality: webpQuality, effort: 6 })
    .toFile(output);

  const after = statSync(output).size;
  if (after < before * (1 - MIN_SAVINGS)) unlinkSync(input);
  return { before, after, output: relWebp };
}

async function main() {
  const sharp = (await import('sharp')).default;
  let totalBefore = 0;
  let totalAfter = 0;
  const log = (rel, before, after) => {
    totalBefore += before;
    totalAfter += after;
    if (before > after * 1.05) {
      console.log(`${rel}: ${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(1)} KB`);
    }
  };

  for (const { dir, maxWidth } of PNG_DIRS) {
    const abs = join(root, dir);
    for (const file of collectPngs(abs)) {
      const { before, after } = await optimizePngFile(sharp, file, maxWidth);
      log(file.replace(root + '\\', '').replace(root + '/', ''), before, after);
    }
  }

  for (const { rel, maxWidth, sync = [] } of PNG_FILES) {
    const input = join(root, rel);
    if (!existsSync(input)) continue;
    const { before, after, saved } = await optimizePngFile(sharp, input, maxWidth);
    log(rel, before, after);
    if (saved) {
      const buf = readFileSync(input);
      for (const target of sync) {
        const dest = join(root, target);
        writeFileSync(dest, buf);
      }
    }
  }

  const fondoApp = await optimizeFondo(
    sharp,
    'src/assets/backgrounds/fondo.png',
    'src/assets/backgrounds/fondo.webp'
  );
  if (fondoApp) log('src/assets/backgrounds/fondo.webp', fondoApp.before, fondoApp.after);

  const fondoPromo = await optimizeFondo(sharp, 'promo/assets/fondo.png', 'promo/assets/fondo.webp');
  if (fondoPromo) log('promo/assets/fondo.webp', fondoPromo.before, fondoPromo.after);

  const promoHtml = join(root, 'promo', 'cripto-machines-15s.html');
  if (existsSync(promoHtml) && fondoPromo) {
    const html = readFileSync(promoHtml, 'utf8');
    if (html.includes("assets/fondo.png")) {
      writeFileSync(promoHtml, html.replaceAll("assets/fondo.png", "assets/fondo.webp"));
      console.log('promo/cripto-machines-15s.html: fondo.png → fondo.webp');
    }
  }

  console.log(
    `\nTotal ahorrado: ${((totalBefore - totalAfter) / 1024 / 1024).toFixed(2)} MB` +
      ` (${(totalBefore / 1024 / 1024).toFixed(2)} MB → ${(totalAfter / 1024 / 1024).toFixed(2)} MB)`
  );
  console.log('\nEjecuta: npm run pwa:icons  (regenera iconos PWA desde mcm-icon optimizado)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
