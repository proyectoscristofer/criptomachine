import sharp from 'sharp';
import { readFile, mkdir } from 'fs/promises';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '../..');
const LOGO_PATH = join(ROOT, 'src/assets/mcm-icon.png');
const OUT_DIR = join(import.meta.dirname, 'export/feed-1x1');

const BG = '#030712';
const CYAN = '#22d3ee';
const PURPLE = '#a855f7';
const GREEN = '#34d399';
const SLATE = '#94a3b8';
const WHITE = '#f1f5f9';

async function logoBase64(size = 320) {
  const buf = await sharp(LOGO_PATH)
    .resize(size, size, { fit: 'cover' })
    .png()
    .toBuffer();
  return `data:image/png;base64,${buf.toString('base64')}`;
}

function esc(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function baseDefs(logoDataUrl) {
  return `
  <defs>
    <linearGradient id="glowCyan" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${CYAN}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="${PURPLE}" stop-opacity="0.15"/>
    </linearGradient>
    <filter id="softGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="8" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="1080" height="1080" fill="${BG}"/>
  <circle cx="540" cy="420" r="420" fill="url(#glowCyan)" opacity="0.45"/>
  <g opacity="0.08" stroke="${CYAN}" stroke-width="1" fill="none">
    ${Array.from({ length: 12 }, (_, i) => {
      const y = 80 + i * 80;
      return `<line x1="0" y1="${y}" x2="1080" y2="${y}"/>`;
    }).join('')}
    ${Array.from({ length: 12 }, (_, i) => {
      const x = 80 + i * 80;
      return `<line x1="${x}" y1="0" x2="${x}" y2="1080"/>`;
    }).join('')}
  </g>
  <image href="${logoDataUrl}" x="380" y="88" width="320" height="320" rx="32"/>
  `;
}

function title(text, y = 460, size = 52) {
  return `
  <text x="540" y="${y}" text-anchor="middle" fill="${WHITE}" font-family="'Segoe UI', Arial, sans-serif" font-size="${size}" font-weight="800" letter-spacing="3">${esc(text)}</text>`;
}

function subtitle(text, y, size = 28, color = SLATE) {
  return `
  <text x="540" y="${y}" text-anchor="middle" fill="${color}" font-family="'Segoe UI', Arial, sans-serif" font-size="${size}" font-weight="500">${esc(text)}</text>`;
}

function accentLine(y = 1020) {
  return `<rect x="340" y="${y}" width="400" height="4" rx="2" fill="${CYAN}" opacity="0.7"/>`;
}

function brandFooter() {
  return subtitle('criptomachine.com', 1000, 24, CYAN);
}

const POSTS = [
  {
    file: 'ig-01-hero-granja.png',
    body: (logo) => `
      <svg width="1080" height="1080" xmlns="http://www.w3.org/2000/svg">
        ${baseDefs(logo)}
        ${title('CONSTRUYE TU GRANJA MINERA', 500, 46)}
        ${subtitle('Economía real · Progreso en la nube', 560, 30)}
        ${subtitle('Compra ASICs · Evoluciona · Fusiona', 610, 26, '#64748b')}
        ${brandFooter()}
        ${accentLine()}
      </svg>`,
  },
  {
    file: 'ig-02-gameplay-loop.png',
    body: (logo) => `
      <svg width="1080" height="1080" xmlns="http://www.w3.org/2000/svg">
        ${baseDefs(logo)}
        ${title('COMPRA · EVOLUCIONA · FUSIONA', 480, 40)}
        <g font-family="'Segoe UI', Arial, sans-serif" font-size="26" fill="${WHITE}">
          <circle cx="540" cy="620" r="36" fill="${CYAN}" opacity="0.15" stroke="${CYAN}" stroke-width="2"/>
          <text x="540" y="628" text-anchor="middle" font-weight="700">1</text>
          <text x="540" y="680" text-anchor="middle" fill="${SLATE}">Compra tu primera máquina</text>
          <circle cx="540" cy="760" r="36" fill="${PURPLE}" opacity="0.15" stroke="${PURPLE}" stroke-width="2"/>
          <text x="540" y="768" text-anchor="middle" font-weight="700">2</text>
          <text x="540" y="820" text-anchor="middle" fill="${SLATE}">Evoluciona con fragmentos</text>
          <circle cx="540" cy="900" r="36" fill="${GREEN}" opacity="0.15" stroke="${GREEN}" stroke-width="2"/>
          <text x="540" y="908" text-anchor="middle" font-weight="700">3</text>
          <text x="540" y="960" text-anchor="middle" fill="${SLATE}">Fusiona y multiplica MCM</text>
        </g>
        ${accentLine()}
      </svg>`,
  },
  {
    file: 'ig-03-gestion-diaria.png',
    body: (logo) => `
      <svg width="1080" height="1080" xmlns="http://www.w3.org/2000/svg">
        ${baseDefs(logo)}
        ${title('GESTIONA TU GRANJA', 490, 46)}
        ${subtitle('Estrategia diaria que marca la diferencia', 548, 26)}
        <rect x="180" y="610" width="720" height="120" rx="20" fill="#0a0f1e" stroke="${CYAN}" stroke-width="1.5" opacity="0.95"/>
        <text x="540" y="665" text-anchor="middle" fill="${CYAN}" font-family="'Segoe UI', Arial, sans-serif" font-size="32" font-weight="700">Energía cada 24 h</text>
        <text x="540" y="705" text-anchor="middle" fill="${SLATE}" font-family="'Segoe UI', Arial, sans-serif" font-size="24">Sin energía, tus ASICs se apagan</text>
        <rect x="180" y="760" width="720" height="120" rx="20" fill="#0a0f1e" stroke="${GREEN}" stroke-width="1.5" opacity="0.95"/>
        <text x="540" y="815" text-anchor="middle" fill="${GREEN}" font-family="'Segoe UI', Arial, sans-serif" font-size="32" font-weight="700">Repara · Reclama MCM</text>
        <text x="540" y="855" text-anchor="middle" fill="${SLATE}" font-family="'Segoe UI', Arial, sans-serif" font-size="24">Meta Bot automatiza por ti</text>
        ${brandFooter()}
        ${accentLine()}
      </svg>`,
  },
  {
    file: 'ig-04-comunidad-referidos.png',
    body: (logo) => `
      <svg width="1080" height="1080" xmlns="http://www.w3.org/2000/svg">
        ${baseDefs(logo)}
        ${title('VISITA · INVITA · GANA', 490, 44)}
        ${subtitle('Explora granjas por nickname', 548, 28)}
        <rect x="160" y="610" width="760" height="200" rx="24" fill="#0a0f1e" stroke="${PURPLE}" stroke-width="1.5"/>
        <text x="540" y="680" text-anchor="middle" fill="${WHITE}" font-family="'Segoe UI', Arial, sans-serif" font-size="30" font-weight="700">Invita amigos con tu enlace</text>
        <text x="540" y="730" text-anchor="middle" fill="${GREEN}" font-family="'Segoe UI', Arial, sans-serif" font-size="28" font-weight="600">+3 cupones de energía por referido</text>
        <text x="540" y="775" text-anchor="middle" fill="${SLATE}" font-family="'Segoe UI', Arial, sans-serif" font-size="24">Cuando compren su primera máquina</text>
        ${brandFooter()}
        ${accentLine()}
      </svg>`,
  },
  {
    file: 'ig-05-cta-jugar.png',
    body: (logo) => `
      <svg width="1080" height="1080" xmlns="http://www.w3.org/2000/svg">
        ${baseDefs(logo)}
        ${title('EMPIEZA HOY', 500, 58)}
        ${subtitle('Gratis · En el navegador · Sin complicaciones', 560, 28)}
        <rect x="290" y="640" width="500" height="72" rx="36" fill="${CYAN}" opacity="0.12" stroke="${CYAN}" stroke-width="2"/>
        <text x="540" y="688" text-anchor="middle" fill="${CYAN}" font-family="'Segoe UI', Arial, sans-serif" font-size="34" font-weight="800">criptomachine.com</text>
        ${subtitle('Crea tu cuenta y empieza a minar', 780, 26, SLATE)}
        ${accentLine()}
      </svg>`,
  },
];

await mkdir(OUT_DIR, { recursive: true });
const logo = await logoBase64(320);

for (const post of POSTS) {
  const svg = post.body(logo);
  const out = join(OUT_DIR, post.file);
  await sharp(Buffer.from(svg)).resize(1080, 1080).png({ compressionLevel: 9 }).toFile(out);
  const meta = await sharp(out).metadata();
  console.log(`✓ ${post.file} → ${meta.width}×${meta.height}`);
}

console.log('\nExportado en:', OUT_DIR);
