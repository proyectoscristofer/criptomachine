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
const OUT = join(import.meta.dirname, 'export/feed-4x5');

const W = 1080;
const H = 1350;
const LOGO_SIZE = 200;
const LOGO_Y = 36;

const CYAN = '#22d3ee';
const PURPLE = '#a855f7';
const GREEN = '#34d399';
const WHITE = '#f8fafc';
const SLATE = '#94a3b8';
const DIM = '#64748b';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function overlaySvg(content) {
  return Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#030712" stop-opacity="0.95"/>
          <stop offset="35%" stop-color="#030712" stop-opacity="0.75"/>
          <stop offset="100%" stop-color="#030712" stop-opacity="0.25"/>
        </linearGradient>
        <linearGradient id="bottomFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#030712" stop-opacity="0"/>
          <stop offset="45%" stop-color="#030712" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#030712" stop-opacity="0.92"/>
        </linearGradient>
        <linearGradient id="cyanPurple" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${CYAN}"/>
          <stop offset="100%" stop-color="${PURPLE}"/>
        </linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#topFade)"/>
      <rect width="${W}" height="${H}" fill="url(#bottomFade)"/>
      ${content}
    </svg>`);
}

function brandTitle(y = 268) {
  return `
    <text x="540" y="${y}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="38" font-weight="800" letter-spacing="6">
      <tspan fill="${CYAN}">CRIPTO</tspan><tspan fill="${PURPLE}">MACHINE</tspan>
    </text>`;
}

function stepBadge(num, accent) {
  return `
    <rect x="430" y="300" width="220" height="44" rx="22" fill="${accent}" opacity="0.15" stroke="${accent}" stroke-width="2"/>
    <text x="540" y="330" text-anchor="middle" fill="${accent}" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="800" letter-spacing="4">PASO ${num}</text>`;
}

function headline(text, y, size = 52) {
  return `<text x="540" y="${y}" text-anchor="middle" fill="${WHITE}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="800" letter-spacing="1">${esc(text)}</text>`;
}

function headlineGradient(text, y, size = 52) {
  return `<text x="540" y="${y}" text-anchor="middle" fill="url(#cyanPurple)" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="800" letter-spacing="1">${esc(text)}</text>`;
}

function sub(text, y, size = 26, color = SLATE) {
  return `<text x="540" y="${y}" text-anchor="middle" fill="${color}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="500">${esc(text)}</text>`;
}

function panel(y, h, stroke, lines) {
  const inner = lines
    .map(
      (l, i) =>
        `<text x="540" y="${y + 56 + i * 42}" text-anchor="middle" fill="${l.color ?? SLATE}" font-family="Segoe UI, Arial, sans-serif" font-size="${l.size ?? 24}" font-weight="${l.bold ? 800 : 500}">${esc(l.text)}</text>`
    )
    .join('');
  return `
    <rect x="80" y="${y}" width="920" height="${h}" rx="16" fill="#0a0f1e" fill-opacity="0.85" stroke="${stroke}" stroke-width="2"/>
    ${inner}`;
}

function footer(text) {
  return `
    <line x1="120" y1="1280" x2="960" y2="1280" stroke="${CYAN}" stroke-width="1" opacity="0.4"/>
    <text x="540" y="1318" text-anchor="middle" fill="${DIM}" font-family="Segoe UI, Arial, sans-serif" font-size="20" font-weight="600" letter-spacing="2">${esc(text.toUpperCase())}</text>`;
}

function progressBar(current, total) {
  const startX = 180;
  const gap = 140;
  let out = '';
  for (let i = 1; i <= total; i++) {
    const x = startX + (i - 1) * gap;
    const active = i <= current;
    const color = active ? CYAN : '#1e293b';
    const stroke = active ? CYAN : '#334155';
    out += `<circle cx="${x + 30}" cy="1180" r="28" fill="${color}" fill-opacity="${active ? 0.25 : 0.5}" stroke="${stroke}" stroke-width="2"/>`;
    out += `<text x="${x + 30}" y="1188" text-anchor="middle" fill="${active ? WHITE : DIM}" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700">${i}</text>`;
    if (i < total) {
      out += `<line x1="${x + 58}" y1="1180" x2="${x + gap - 28}" y2="1180" stroke="${i < current ? CYAN : '#334155'}" stroke-width="2" opacity="0.6"/>`;
    }
  }
  return out;
}

const POSTS = [
  {
    bg: 'step-bg-01-registro.png',
    out: 'paso-01-registro.png',
    step: 1,
    accent: CYAN,
    svg: `
      ${brandTitle()}
      ${stepBadge(1, CYAN)}
      ${headline('REGÍSTRATE GRATIS', 420, 48)}
      ${sub('Crea tu cuenta en criptomachine.com', 472, 28)}
      ${panel(520, 200, CYAN, [
        { text: 'Correo electrónico o acceso rápido', bold: true, color: WHITE, size: 26 },
        { text: 'Elige tablet o smartphone', size: 22 },
        { text: 'Completa tu perfil con nickname', size: 22 },
      ])}
      ${progressBar(1, 6)}
      ${footer('Un juego de estrategia · Economía real · Progreso en la nube')}
    `,
  },
  {
    bg: 'step-bg-02-compra.png',
    out: 'paso-02-compra-spark.png',
    step: 2,
    accent: PURPLE,
    svg: `
      ${brandTitle()}
      ${stepBadge(2, PURPLE)}
      ${headline('COMPRA TU SPARK', 420, 50)}
      ${sub('Tu primera máquina te espera en la tienda', 472, 28)}
      ${panel(520, 200, PURPLE, [
        { text: 'Entra en Tienda → Serie SPARK', bold: true, color: WHITE, size: 26 },
        { text: 'Confirma la compra con tu balance MCM', size: 22 },
        { text: 'La máquina aparece en tu granja', size: 22 },
      ])}
      ${progressBar(2, 6)}
      ${footer('Compra · Evoluciona · Fusiona')}
    `,
  },
  {
    bg: 'step-bg-03-energia.png',
    out: 'paso-03-paga-energia.png',
    step: 3,
    accent: CYAN,
    svg: `
      ${brandTitle()}
      ${stepBadge(3, CYAN)}
      ${headlineGradient('PAGA ENERGÍA', 420, 50)}
      ${sub('Activa tus ASICs cada 24 horas', 472, 28)}
      ${panel(520, 220, CYAN, [
        { text: 'Selecciona máquinas en Granja', bold: true, color: WHITE, size: 26 },
        { text: 'Pulsa «Pagar energía»', size: 22 },
        { text: 'Usa cupones si los tienes', size: 22, color: GREEN },
        { text: 'Sin energía, tus máquinas se apagan', size: 22, color: DIM },
      ])}
      ${progressBar(3, 6)}
      ${footer('Gestiona tu granja · Meta Bot te ayuda')}
    `,
  },
  {
    bg: 'step-bg-04-reclamar.png',
    out: 'paso-04-reclama-mcm.png',
    step: 4,
    accent: GREEN,
    svg: `
      ${brandTitle()}
      ${stepBadge(4, GREEN)}
      ${headline('RECLAMA TU MCM', 420, 50)}
      ${sub('Cobra la producción de tus máquinas', 472, 28)}
      ${panel(520, 200, GREEN, [
        { text: 'El hash se acumula mientras minan', bold: true, color: WHITE, size: 26 },
        { text: 'Pulsa «Reclamar» en Granja', size: 22 },
        { text: 'MCM se suma a tu balance en Banco', size: 22 },
      ])}
      ${progressBar(4, 6)}
      ${footer('Economía MCM · Transacciones en servidor')}
    `,
  },
  {
    bg: 'step-bg-05-evolucion.png',
    out: 'paso-05-evoluciona-fusiona.png',
    step: 5,
    accent: PURPLE,
    svg: `
      ${brandTitle()}
      ${stepBadge(5, PURPLE)}
      ${headline('EVOLUCIONA Y FUSIONA', 420, 46)}
      ${sub('Multiplica tu producción por tier', 472, 28)}
      ${panel(520, 220, PURPLE, [
        { text: 'Consigue fragmentos en cajas sorpresa', bold: true, color: WHITE, size: 26 },
        { text: 'Fusiona 2 máquinas + 10 fragmentos', size: 22 },
        { text: '+5% producción vs tier anterior', size: 22, color: GREEN },
      ])}
      ${progressBar(5, 6)}
      ${footer('Compra · Evoluciona · Fusiona')}
    `,
  },
  {
    bg: 'step-bg-06-produccion.png',
    out: 'paso-06-produccion-activa.png',
    step: 6,
    accent: CYAN,
    svg: `
      ${brandTitle()}
      ${stepBadge(6, CYAN)}
      ${headlineGradient('PRODUCCIÓN ACTIVA', 420, 48)}
      ${sub('Tu granja genera MCM mientras juegas', 472, 28)}
      ${panel(520, 220, CYAN, [
        { text: 'Escala con más máquinas y espacios', bold: true, color: WHITE, size: 26 },
        { text: 'Vende en Marketplace · Invita referidos', size: 22 },
        { text: 'Depósitos y retiros en Banco', size: 22 },
      ])}
      <rect x="240" y="820" width="600" height="56" rx="28" fill="${CYAN}" opacity="0.14" stroke="${CYAN}" stroke-width="2"/>
      <text x="540" y="858" text-anchor="middle" fill="${CYAN}" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="800">criptomachine.com</text>
      ${progressBar(6, 6)}
      ${footer('Empieza hoy · Gratis en el navegador')}
    `,
  },
];

async function compose(post) {
  const logoX = Math.round((W - LOGO_SIZE) / 2);
  const logoPng = await sharp(LOGO).resize(LOGO_SIZE, LOGO_SIZE, { fit: 'cover' }).png().toBuffer();
  const logoGlow = await sharp(logoPng).blur(12).modulate({ brightness: 0.35 }).png().toBuffer();

  await sharp(join(ASSETS, post.bg))
    .resize(W, H, { fit: 'cover', position: 'centre' })
    .composite([
      { input: logoGlow, top: LOGO_Y + 4, left: logoX + 3 },
      { input: logoPng, top: LOGO_Y, left: logoX },
      { input: overlaySvg(post.svg), top: 0, left: 0 },
    ])
    .png({ compressionLevel: 9 })
    .toFile(join(OUT, post.out));
}

await mkdir(OUT, { recursive: true });

for (const post of POSTS) {
  await compose(post);
  console.log(`✓ ${post.out} → 1080×1350`);
}

console.log('\nSerie paso a paso:', OUT);
