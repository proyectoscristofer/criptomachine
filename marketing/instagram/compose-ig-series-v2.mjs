import sharp from 'sharp';
import { mkdir } from 'fs/promises';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '../..');
const LOGO = join(ROOT, 'src/assets/mcm-icon.png');
const ASSETS = join(
  'C:',
  'Users',
  'cristofer',
  '.cursor',
  'projects',
  'c-Users-cristofer-Desktop-meta-crypto-machine',
  'assets'
);
const OUT = join(import.meta.dirname, 'export/feed-1x1');

const SIZE = 1080;
const LOGO_SIZE = 240;
const LOGO_Y = 56;

const CYAN = '#22d3ee';
const PURPLE = '#a855f7';
const GREEN = '#34d399';
const WHITE = '#f8fafc';
const SLATE = '#94a3b8';
const DIM = '#64748b';

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function overlaySvg(content) {
  return Buffer.from(
    `<svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#030712" stop-opacity="0.92"/>
          <stop offset="50%" stop-color="#030712" stop-opacity="0.6"/>
          <stop offset="100%" stop-color="#030712" stop-opacity="0.2"/>
        </linearGradient>
        <linearGradient id="bottomFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#030712" stop-opacity="0"/>
          <stop offset="50%" stop-color="#030712" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="#030712" stop-opacity="0.95"/>
        </linearGradient>
      </defs>
      <rect width="${SIZE}" height="${SIZE}" fill="url(#topFade)"/>
      <rect width="${SIZE}" height="${SIZE}" fill="url(#bottomFade)"/>
      ${content}
    </svg>`
  );
}

function title(text, y, size = 46) {
  return `<text x="540" y="${y}" text-anchor="middle" fill="${WHITE}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="800" letter-spacing="1.5">${esc(text)}</text>`;
}

function sub(text, y, size = 25, color = SLATE) {
  return `<text x="540" y="${y}" text-anchor="middle" fill="${color}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="500">${esc(text)}</text>`;
}

function pill(text, y, color = CYAN) {
  return `
    <rect x="220" y="${y - 40}" width="640" height="52" rx="26" fill="${color}" opacity="0.14" stroke="${color}" stroke-width="2"/>
    <text x="540" y="${y}" text-anchor="middle" fill="${color}" font-family="Segoe UI, Arial, sans-serif" font-size="28" font-weight="800">${esc(text)}</text>`;
}

function card(y, h, stroke, lines) {
  const body = lines
    .map(
      (l, i) =>
        `<text x="540" y="${y + 48 + i * 38}" text-anchor="middle" fill="${l.color ?? SLATE}" font-family="Segoe UI, Arial, sans-serif" font-size="${l.size ?? 24}" font-weight="${l.bold ? 700 : 500}">${esc(l.text)}</text>`
    )
    .join('');
  return `<rect x="100" y="${y}" width="880" height="${h}" rx="20" fill="#0a0f1e" fill-opacity="0.82" stroke="${stroke}" stroke-width="1.5"/>${body}`;
}

const POSTS = [
  {
    bg: 'ig-v2-bg-01-spark.png',
    out: 'ig-v2-01-empieza-spark.png',
    svg: `
      ${title('EMPIEZA CON UNA SPARK', 390, 44)}
      ${sub('Tu primera máquina te espera en la tienda', 438, 26)}
      ${sub('Compra, enciéndela y empieza a producir MCM', 478, 23, DIM)}
      ${card(530, 130, CYAN, [
        { text: 'Producción diaria desde el día 1', bold: true, color: WHITE, size: 26 },
        { text: 'Sin instalaciones · Juega en el navegador', size: 22 },
      ])}
      ${pill('criptomachine.com', 980)}
    `,
  },
  {
    bg: 'ig-v2-bg-02-marketplace.png',
    out: 'ig-v2-02-marketplace.png',
    svg: `
      ${title('COMPRA Y VENDE MÁQUINAS', 390, 42)}
      ${sub('Marketplace entre jugadores reales', 438, 26)}
      ${card(500, 200, PURPLE, [
        { text: 'Publica tus ASICs en venta', bold: true, color: WHITE, size: 26 },
        { text: 'Encuentra ofertas con mejor rentabilidad', size: 22 },
        { text: 'Mismo formato que la tienda oficial', size: 22 },
      ])}
      ${pill('criptomachine.com', 980)}
    `,
  },
  {
    bg: 'ig-v2-bg-03-economy.png',
    out: 'ig-v2-03-economia-real.png',
    svg: `
      ${title('ECONOMÍA MCM REAL', 390, 44)}
      ${sub('Depósitos, retiros y balance en tu cuenta', 438, 26)}
      ${card(500, 200, GREEN, [
        { text: 'Historial de transacciones en Banco', bold: true, color: WHITE, size: 26 },
        { text: 'Transacciones validadas en servidor', size: 22 },
        { text: 'Juego serio, sin promesas vacías', size: 22, color: DIM },
      ])}
      ${pill('criptomachine.com', 980)}
    `,
  },
  {
    bg: 'ig-v2-bg-04-boxes.png',
    out: 'ig-v2-04-cajas-sorpresa.png',
    svg: `
      ${title('CAJAS SORPRESA', 390, 48)}
      ${sub('3 fragmentos por caja · Evoluciona más rápido', 438, 26)}
      ${card(500, 180, PURPLE, [
        { text: 'Una caja por cada serie de máquinas', bold: true, color: WHITE, size: 26 },
        { text: 'Fragmentos raros para tiers avanzados', size: 22 },
      ])}
      ${pill('criptomachine.com', 980)}
    `,
  },
  {
    bg: 'ig-v2-bg-05-scale.png',
    out: 'ig-v2-05-escala-granja.png',
    svg: `
      ${title('ESCALA TU IMPERIO MINERO', 390, 42)}
      ${sub('Más máquinas · Más espacios · Más MCM', 438, 26)}
      ${card(500, 200, CYAN, [
        { text: 'Evoluciona y fusiona para multiplicar', bold: true, color: WHITE, size: 26 },
        { text: 'Gestiona energía y reparación cada 24 h', size: 22 },
        { text: 'Meta Bot te ayuda a no perder ritmo', size: 22 },
      ])}
      ${pill('criptomachine.com', 980)}
    `,
  },
  {
    bg: 'ig-v2-bg-06-cta.png',
    out: 'ig-v2-06-juega-ahora.png',
    svg: `
      ${title('TU GRANJA TE ESPERA', 390, 50)}
      ${sub('Gratis · En el navegador · Empieza en minutos', 442, 26)}
      ${pill('criptomachine.com', 820, CYAN)}
      ${sub('Crea tu cuenta y compra tu primera Spark', 920, 24, DIM)}
    `,
  },
];

async function compose(post) {
  const bgPath = join(ASSETS, post.bg);
  const logoX = Math.round((SIZE - LOGO_SIZE) / 2);

  const logoPng = await sharp(LOGO)
    .resize(LOGO_SIZE, LOGO_SIZE, { fit: 'cover' })
    .png()
    .toBuffer();

  const logoGlow = await sharp(logoPng).blur(14).modulate({ brightness: 0.35 }).png().toBuffer();
  const textLayer = overlaySvg(post.svg);

  await sharp(bgPath)
    .resize(SIZE, SIZE, { fit: 'cover', position: 'centre' })
    .composite([
      { input: logoGlow, top: LOGO_Y + 5, left: logoX + 3 },
      { input: logoPng, top: LOGO_Y, left: logoX },
      { input: textLayer, top: 0, left: 0 },
    ])
    .png({ compressionLevel: 9 })
    .toFile(join(OUT, post.out));
}

await mkdir(OUT, { recursive: true });

for (const post of POSTS) {
  await compose(post);
  console.log(`✓ ${post.out} → 1080×1080`);
}

console.log('\nSerie v2 exportada:', OUT);
