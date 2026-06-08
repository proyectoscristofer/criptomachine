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
const LOGO_SIZE = 260;
const LOGO_Y = 48;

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
          <stop offset="0%" stop-color="#030712" stop-opacity="0.88"/>
          <stop offset="45%" stop-color="#030712" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#030712" stop-opacity="0.15"/>
        </linearGradient>
        <linearGradient id="bottomFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#030712" stop-opacity="0"/>
          <stop offset="55%" stop-color="#030712" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#030712" stop-opacity="0.92"/>
        </linearGradient>
      </defs>
      <rect width="${SIZE}" height="${SIZE}" fill="url(#topFade)"/>
      <rect width="${SIZE}" height="${SIZE}" fill="url(#bottomFade)"/>
      ${content}
    </svg>`
  );
}

function title(text, y, size = 48) {
  return `<text x="540" y="${y}" text-anchor="middle" fill="${WHITE}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="800" letter-spacing="2">${esc(text)}</text>`;
}

function sub(text, y, size = 26, color = SLATE) {
  return `<text x="540" y="${y}" text-anchor="middle" fill="${color}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="500">${esc(text)}</text>`;
}

function pill(text, y, color = CYAN) {
  return `
    <rect x="240" y="${y - 42}" width="600" height="56" rx="28" fill="${color}" opacity="0.12" stroke="${color}" stroke-width="2"/>
    <text x="540" y="${y}" text-anchor="middle" fill="${color}" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="800">${esc(text)}</text>`;
}

const POSTS = [
  {
    bg: 'ig-bg-01-farm.png',
    out: 'ig-01-hero-granja.png',
    svg: `
      ${title('CONSTRUYE TU GRANJA MINERA', 420)}
      ${sub('Economía real · Progreso en la nube', 472, 28)}
      ${sub('Compra ASICs · Evoluciona · Fusiona', 518, 24, DIM)}
      ${pill('criptomachine.com', 980)}
    `,
  },
  {
    bg: 'ig-bg-02-evolution.png',
    out: 'ig-02-gameplay-loop.png',
    svg: `
      ${title('COMPRA · EVOLUCIONA · FUSIONA', 400, 42)}
      ${sub('Cada máquina produce MCM cada día', 448, 26)}
      <g font-family="Segoe UI, Arial, sans-serif" font-size="22" fill="${WHITE}">
        <circle cx="540" cy="540" r="28" fill="${CYAN}" opacity="0.2" stroke="${CYAN}" stroke-width="2"/>
        <text x="540" y="548" text-anchor="middle" font-weight="700">1</text>
        <text x="540" y="590" text-anchor="middle" fill="${SLATE}">Compra tu máquina</text>
        <circle cx="540" cy="660" r="28" fill="${PURPLE}" opacity="0.2" stroke="${PURPLE}" stroke-width="2"/>
        <text x="540" y="668" text-anchor="middle" font-weight="700">2</text>
        <text x="540" y="710" text-anchor="middle" fill="${SLATE}">Evoluciona con fragmentos</text>
        <circle cx="540" cy="780" r="28" fill="${GREEN}" opacity="0.2" stroke="${GREEN}" stroke-width="2"/>
        <text x="540" y="788" text-anchor="middle" font-weight="700">3</text>
        <text x="540" y="830" text-anchor="middle" fill="${SLATE}">Fusiona y multiplica</text>
      </g>
      ${pill('criptomachine.com', 980)}
    `,
  },
  {
    bg: 'ig-bg-03-energy.png',
    out: 'ig-03-gestion-diaria.png',
    svg: `
      ${title('GESTIONA TU GRANJA', 400)}
      ${sub('Estrategia diaria que marca la diferencia', 448, 26)}
      <rect x="140" y="520" width="800" height="100" rx="18" fill="#0a0f1e" fill-opacity="0.75" stroke="${CYAN}" stroke-width="1.5"/>
      <text x="540" y="565" text-anchor="middle" fill="${CYAN}" font-family="Segoe UI, Arial, sans-serif" font-size="28" font-weight="700">Energía cada 24 h</text>
      <text x="540" y="600" text-anchor="middle" fill="${SLATE}" font-family="Segoe UI, Arial, sans-serif" font-size="22">Sin energía, tus ASICs se apagan</text>
      <rect x="140" y="650" width="800" height="100" rx="18" fill="#0a0f1e" fill-opacity="0.75" stroke="${GREEN}" stroke-width="1.5"/>
      <text x="540" y="695" text-anchor="middle" fill="${GREEN}" font-family="Segoe UI, Arial, sans-serif" font-size="28" font-weight="700">Repara · Reclama MCM</text>
      <text x="540" y="730" text-anchor="middle" fill="${SLATE}" font-family="Segoe UI, Arial, sans-serif" font-size="22">Meta Bot automatiza por ti</text>
      ${pill('criptomachine.com', 980)}
    `,
  },
  {
    bg: 'ig-bg-04-community.png',
    out: 'ig-04-comunidad-referidos.png',
    svg: `
      ${title('VISITA · INVITA · GANA', 400, 44)}
      ${sub('Explora granjas por nickname', 448, 28)}
      <rect x="120" y="520" width="840" height="180" rx="22" fill="#0a0f1e" fill-opacity="0.8" stroke="${PURPLE}" stroke-width="1.5"/>
      <text x="540" y="580" text-anchor="middle" fill="${WHITE}" font-family="Segoe UI, Arial, sans-serif" font-size="28" font-weight="700">Invita amigos con tu enlace</text>
      <text x="540" y="630" text-anchor="middle" fill="${GREEN}" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="600">+3 cupones de energía por referido</text>
      <text x="540" y="672" text-anchor="middle" fill="${SLATE}" font-family="Segoe UI, Arial, sans-serif" font-size="22">Cuando compren su primera máquina</text>
      ${pill('criptomachine.com', 980)}
    `,
  },
  {
    bg: 'ig-bg-05-cta.png',
    out: 'ig-05-cta-jugar.png',
    svg: `
      ${title('EMPIEZA HOY', 400, 54)}
      ${sub('Gratis · En el navegador · Sin complicaciones', 452, 28)}
      ${pill('criptomachine.com', 880, CYAN)}
      ${sub('Crea tu cuenta y empieza a minar', 960, 24, DIM)}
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

  const logoShadow = await sharp(logoPng)
    .blur(12)
    .modulate({ brightness: 0.4 })
    .png()
    .toBuffer();

  const textLayer = overlaySvg(post.svg);

  await sharp(bgPath)
    .resize(SIZE, SIZE, { fit: 'cover', position: 'centre' })
    .composite([
      { input: logoShadow, top: LOGO_Y + 6, left: logoX + 4, blend: 'over' },
      { input: logoPng, top: LOGO_Y, left: logoX },
      { input: textLayer, top: 0, left: 0 },
    ])
    .png({ compressionLevel: 9 })
    .toFile(join(OUT, post.out));
}

await mkdir(OUT, { recursive: true });

for (const post of POSTS) {
  await compose(post);
  const meta = await sharp(join(OUT, post.out)).metadata();
  console.log(`✓ ${post.out} → ${meta.width}×${meta.height}`);
}

console.log('\nListo:', OUT);
