import sharp from 'sharp';
import { mkdir } from 'fs/promises';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '../..');
const LOGO = join(ROOT, 'src/assets/mcm-icon.png');
const OUT = join(import.meta.dirname, 'export/profile');

const SIZE = 1080;
const CYAN = '#22d3ee';
const PURPLE = '#a855f7';
const GREEN = '#34d399';
const AMBER = '#fbbf24';
const WHITE = '#f8fafc';
const SLATE = '#64748b';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function coverSvg(label, accent, iconPath) {
  return Buffer.from(`
    <svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="g" cx="50%" cy="42%" r="55%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#030712" stop-opacity="1"/>
        </radialGradient>
      </defs>
      <rect width="${SIZE}" height="${SIZE}" fill="#030712"/>
      <rect width="${SIZE}" height="${SIZE}" fill="url(#g)"/>
      <circle cx="540" cy="540" r="420" fill="none" stroke="${accent}" stroke-width="3" opacity="0.35"/>
      <circle cx="540" cy="540" r="340" fill="#0a0f1e" fill-opacity="0.6" stroke="${accent}" stroke-width="2" opacity="0.5"/>
      ${iconPath}
      <text x="540" y="920" text-anchor="middle" fill="${WHITE}" font-family="Segoe UI, Arial, sans-serif" font-size="52" font-weight="800" letter-spacing="3">${esc(label.toUpperCase())}</text>
    </svg>`);
}

const HIGHLIGHTS = [
  {
    file: 'highlight-01-empezar.png',
    label: 'Empezar',
    accent: CYAN,
    icon: `<text x="540" y="580" text-anchor="middle" fill="${CYAN}" font-size="180" font-family="Segoe UI, Arial, sans-serif">▶</text>`,
  },
  {
    file: 'highlight-02-granja.png',
    label: 'Granja',
    accent: CYAN,
    icon: `<rect x="420" y="420" width="240" height="160" rx="12" fill="none" stroke="${CYAN}" stroke-width="8"/><rect x="460" y="460" width="60" height="60" rx="6" fill="${CYAN}" opacity="0.3"/><rect x="560" y="460" width="60" height="60" rx="6" fill="${CYAN}" opacity="0.3"/>`,
  },
  {
    file: 'highlight-03-tienda.png',
    label: 'Tienda',
    accent: PURPLE,
    icon: `<path d="M380 520 L540 380 L700 520 L660 680 L420 680 Z" fill="none" stroke="${PURPLE}" stroke-width="8" stroke-linejoin="round"/><circle cx="540" cy="560" r="40" fill="${PURPLE}" opacity="0.35"/>`,
  },
  {
    file: 'highlight-04-market.png',
    label: 'Market',
    accent: PURPLE,
    icon: `<path d="M400 620 L400 460 L520 460 L520 380 L560 380 L560 460 L680 460 L680 620 Z" fill="none" stroke="${PURPLE}" stroke-width="8"/><line x1="480" y1="520" x2="600" y2="520" stroke="${PURPLE}" stroke-width="6"/>`,
  },
  {
    file: 'highlight-05-referidos.png',
    label: 'Referidos',
    accent: GREEN,
    icon: `<circle cx="460" cy="520" r="70" fill="none" stroke="${GREEN}" stroke-width="8"/><circle cx="620" cy="520" r="70" fill="none" stroke="${GREEN}" stroke-width="8"/><line x1="530" y1="520" x2="550" y2="520" stroke="${GREEN}" stroke-width="8"/>`,
  },
  {
    file: 'highlight-06-economia.png',
    label: 'Economía',
    accent: GREEN,
    icon: `<rect x="400" y="440" width="280" height="180" rx="20" fill="none" stroke="${GREEN}" stroke-width="8"/><text x="540" y="560" text-anchor="middle" fill="${GREEN}" font-size="100" font-family="Segoe UI, Arial, sans-serif" font-weight="800">$</text>`,
  },
  {
    file: 'highlight-07-cajas.png',
    label: 'Cajas',
    accent: AMBER,
    icon: `<rect x="420" y="420" width="240" height="200" rx="16" fill="none" stroke="${AMBER}" stroke-width="8"/><line x1="420" y1="500" x2="660" y2="500" stroke="${AMBER}" stroke-width="6"/><circle cx="540" cy="460" r="24" fill="${AMBER}" opacity="0.5"/>`,
  },
  {
    file: 'highlight-08-faq.png',
    label: 'FAQ',
    accent: SLATE,
    icon: `<circle cx="540" cy="520" r="100" fill="none" stroke="${SLATE}" stroke-width="8"/><text x="540" y="560" text-anchor="middle" fill="${SLATE}" font-size="120" font-family="Segoe UI, Arial, sans-serif" font-weight="800">?</text>`,
  },
];

await mkdir(OUT, { recursive: true });

for (const h of HIGHLIGHTS) {
  const svg = coverSvg(h.label, h.accent, h.icon);
  await sharp(svg).png({ compressionLevel: 9 }).toFile(join(OUT, h.file));
  console.log(`✓ ${h.file}`);
}

// Foto de perfil 1080x1080 (Instagram la recorta en círculo)
const profileSize = 1080;
const logoSize = 780;
const logoBuf = await sharp(LOGO).resize(logoSize, logoSize, { fit: 'cover' }).png().toBuffer();
const profileSvg = Buffer.from(`
  <svg width="${profileSize}" height="${profileSize}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="pg" cx="50%" cy="45%" r="60%">
        <stop offset="0%" stop-color="#0a0f1e"/>
        <stop offset="100%" stop-color="#030712"/>
      </radialGradient>
    </defs>
    <rect width="${profileSize}" height="${profileSize}" fill="url(#pg)"/>
    <circle cx="540" cy="540" r="500" fill="none" stroke="${CYAN}" stroke-width="4" opacity="0.4"/>
  </svg>`);

await sharp(profileSvg)
  .composite([{ input: logoBuf, top: 150, left: 150 }])
  .png({ compressionLevel: 9 })
  .toFile(join(OUT, 'profile-picture.png'));

console.log('✓ profile-picture.png → 1080×1080');

// Banner de presentación del grid (opcional, 1080x1080 preview)
const bannerSvg = Buffer.from(`
  <svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${SIZE}" height="${SIZE}" fill="#030712"/>
    <text x="540" y="120" text-anchor="middle" fill="${CYAN}" font-family="Segoe UI, Arial, sans-serif" font-size="36" font-weight="700" letter-spacing="6">CRIPTOMACHINE</text>
    <text x="540" y="180" text-anchor="middle" fill="${SLATE}" font-family="Segoe UI, Arial, sans-serif" font-size="28">Granja ASIC · Economía real · Juega gratis</text>
    ${Array.from({ length: 9 }, (_, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 90 + col * 320;
      const y = 240 + row * 280;
      return `<rect x="${x}" y="${y}" width="280" height="260" rx="16" fill="#0a0f1e" stroke="${CYAN}" stroke-width="1.5" opacity="0.85"/>`;
    }).join('')}
    <text x="540" y="1020" text-anchor="middle" fill="${WHITE}" font-family="Segoe UI, Arial, sans-serif" font-size="32" font-weight="600">Grid 3×3 · Formato 1:1 · Sin recortes</text>
  </svg>`);

await sharp(bannerSvg).png().toFile(join(OUT, 'grid-preview.png'));
console.log('✓ grid-preview.png');

console.log('\nPerfil exportado:', OUT);
