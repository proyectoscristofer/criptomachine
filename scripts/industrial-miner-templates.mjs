/**
 * SVG sprites for industrial ASIC series (Gen 6–11).
 * Rendered to public/machines/{slug}/v1–v5.png (+ dirty/)
 */

export const INDUSTRIAL_SERIES = [
  { slug: 'iron-foundry', label: 'IRON', primary: '#f97316', secondary: '#dc2626', accent: '#fbbf24', motif: 'foundry' },
  { slug: 'core-drill', label: 'DRILL', primary: '#78716c', secondary: '#ea580c', accent: '#fcd34d', motif: 'drill' },
  { slug: 'flux-reactor', label: 'FLUX', primary: '#3b82f6', secondary: '#f97316', accent: '#22d3ee', motif: 'reactor' },
  { slug: 'steel-forge', label: 'FORGE', primary: '#64748b', secondary: '#f59e0b', accent: '#fef3c7', motif: 'forge' },
  { slug: 'grid-master', label: 'GRID', primary: '#8b5cf6', secondary: '#22d3ee', accent: '#c4b5fd', motif: 'grid' },
  { slug: 'mega-hash', label: 'MEGA', primary: '#eab308', secondary: '#f97316', accent: '#ffffff', motif: 'rack' },
];

export const SIZE = 560;

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

function defs(series, dirty) {
  const glow = dirty ? 0.35 : 0.85;
  return `
  <defs>
    <linearGradient id="body" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="55%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#020617"/>
    </linearGradient>
    <linearGradient id="edge" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${series.primary}"/>
      <stop offset="100%" stop-color="${series.secondary}"/>
    </linearGradient>
    <linearGradient id="hash" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${series.accent}" stop-opacity="${dirty ? 0.45 : 0.95}"/>
      <stop offset="100%" stop-color="${series.primary}" stop-opacity="${dirty ? 0.25 : 0.75}"/>
    </linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="${dirty ? 2 : 5}" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <radialGradient id="floor" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${series.primary}" stop-opacity="${0.22 * glow}"/>
      <stop offset="100%" stop-color="${series.primary}" stop-opacity="0"/>
    </radialGradient>
  </defs>`;
}

function hashBoards(tier, x, y, w, h, gap, dirty) {
  const count = tier + 1;
  const boards = [];
  for (let i = 0; i < count; i++) {
    const bx = x + i * (w + gap);
    boards.push(`
      <rect x="${bx}" y="${y}" width="${w}" height="${h}" rx="3"
        fill="url(#hash)" stroke="${dirty ? '#57534e' : seriesStroke(i, tier)}" stroke-width="1.2"/>
      <line x1="${bx + 4}" y1="${y + 8}" x2="${bx + w - 4}" y2="${y + 8}" stroke="rgba(255,255,255,0.15)" stroke-width="1"/>
      <line x1="${bx + 4}" y1="${y + h - 8}" x2="${bx + w - 4}" y2="${y + h - 8}" stroke="rgba(0,0,0,0.35)" stroke-width="1"/>
    `);
  }
  return { svg: boards.join(''), width: count * w + (count - 1) * gap };
}

function seriesStroke(i, tier) {
  const t = i / Math.max(tier, 1);
  return `rgba(34,211,238,${0.25 + t * 0.45})`;
}

function leds(cx, cy, tier, color, dirty) {
  const n = Math.min(5, tier + 1);
  const parts = [];
  for (let i = 0; i < n; i++) {
    const on = dirty ? i % 3 !== 0 : true;
    parts.push(`
      <circle cx="${cx + i * 14}" cy="${cy}" r="4"
        fill="${on ? color : '#334155'}" opacity="${on ? (dirty ? 0.5 : 0.95) : 0.35}"
        filter="${on && !dirty ? 'url(#glow)' : ''}"/>
    `);
  }
  return parts.join('');
}

function dirtyOverlay() {
  return `
  <g opacity="0.55">
    <ellipse cx="180" cy="420" rx="90" ry="18" fill="#78350f" opacity="0.35"/>
    <ellipse cx="380" cy="430" rx="70" ry="14" fill="#57534e" opacity="0.4"/>
    <path d="M120 280 Q140 260 160 285 T200 275" stroke="#92400e" stroke-width="3" fill="none" opacity="0.5"/>
    <path d="M360 300 Q390 280 410 305" stroke="#78716c" stroke-width="2.5" fill="none" opacity="0.45"/>
    <circle cx="250" cy="350" r="6" fill="#44403c" opacity="0.6"/>
    <circle cx="310" cy="370" r="4" fill="#57534e" opacity="0.5"/>
  </g>`;
}

function motifFoundry(series, tier, dirty) {
  const h = 28 + tier * 6;
  return `
    <rect x="248" y="${120 - h}" width="64" height="${h}" rx="4" fill="#292524" stroke="url(#edge)" stroke-width="2"/>
    <rect x="258" y="${128 - h}" width="44" height="${h - 16}" rx="2" fill="${dirty ? '#44403c' : seriesColor('#f97316', dirty)}"/>
    ${tier >= 3 ? `<ellipse cx="280" cy="${110 - h}" rx="18" ry="8" fill="${dirty ? '#57534e' : series.primary}" opacity="0.7"/>` : ''}
  `;
}

function motifDrill(series, tier, dirty) {
  const depth = 40 + tier * 8;
  return `
    <rect x="272" y="${200 - depth}" width="16" height="${depth}" rx="2" fill="#44403c" stroke="#78716c"/>
    <polygon points="280,${200 - depth - 20} 292,${200 - depth} 268,${200 - depth}" fill="${dirty ? '#57534e' : '#eab308'}"/>
    ${tier >= 2 ? `<rect x="240" y="160" width="80" height="12" rx="2" fill="#292524" stroke="#ea580c" stroke-width="1.5"/>` : ''}
  `;
}

function motifReactor(series, tier, dirty) {
  const r = 36 + tier * 4;
  return `
    <circle cx="280" cy="170" r="${r}" fill="none" stroke="url(#edge)" stroke-width="3" opacity="${dirty ? 0.5 : 0.9}"/>
    <circle cx="280" cy="170" r="${r - 12}" fill="${dirty ? '#1e293b' : '#172554'}" stroke="${series.accent}" stroke-width="1.5" opacity="0.85"/>
    ${tier >= 4 ? `<circle cx="280" cy="170" r="8" fill="${dirty ? '#64748b' : series.accent}" filter="url(#glow)"/>` : ''}
  `;
}

function motifForge(series, tier, dirty) {
  return `
    <path d="M200 360 L360 360 L340 390 L220 390 Z" fill="#334155" stroke="url(#edge)" stroke-width="2"/>
    <rect x="230" y="330" width="100" height="30" rx="3" fill="#475569"/>
    ${tier >= 3 ? `<rect x="265" y="300" width="30" height="35" rx="2" fill="${dirty ? '#57534e' : '#f59e0b'}"/>` : ''}
  `;
}

function motifGrid(series, tier, dirty) {
  const cells = Math.min(4, tier);
  let g = '';
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const on = !dirty || (r + c) % 2 === 0;
      g += `<rect x="${220 + c * 28}" y="${130 + r * 22}" width="22" height="16" rx="2"
        fill="${on ? series.primary : '#334155'}" opacity="${on ? 0.75 : 0.4}"/>`;
    }
  }
  return g;
}

function motifRack(series, tier, dirty) {
  let racks = '';
  const cols = Math.min(3, 1 + Math.floor(tier / 2));
  for (let c = 0; c < cols; c++) {
    racks += `
      <rect x="${210 + c * 46}" y="120" width="38" height="200" rx="3"
        fill="#0f172a" stroke="url(#edge)" stroke-width="1.5"/>
    `;
    for (let r = 0; r < tier + 2; r++) {
      racks += `<rect x="${214 + c * 46}" y="${128 + r * 22}" width="30" height="14" rx="1"
        fill="${dirty && r % 2 ? '#334155' : 'url(#hash)'}" opacity="0.9"/>`;
    }
  }
  return racks;
}

function seriesColor(hex, dirty) {
  return dirty ? '#78716c' : hex;
}

function motif(series, tier, dirty) {
  switch (series.motif) {
    case 'foundry':
      return motifFoundry(series, tier, dirty);
    case 'drill':
      return motifDrill(series, tier, dirty);
    case 'reactor':
      return motifReactor(series, tier, dirty);
    case 'forge':
      return motifForge(series, tier, dirty);
    case 'grid':
      return motifGrid(series, tier, dirty);
    case 'rack':
      return motifRack(series, tier, dirty);
    default:
      return '';
  }
}

/**
 * @param {typeof INDUSTRIAL_SERIES[number]} series
 * @param {1|2|3|4|5} tier
 * @param {{ dirty?: boolean }} opts
 */
export function buildIndustrialMinerSvg(series, tier, opts = {}) {
  const dirty = opts.dirty ?? false;
  const scale = 0.82 + tier * 0.045;
  const cx = SIZE / 2;
  const cy = SIZE / 2 + 20;
  const chassisW = 280 * scale;
  const chassisH = 160 * scale;
  const x = cx - chassisW / 2;
  const y = cy - chassisH / 2 + 20;
  const boardW = Math.round(28 * scale);
  const boardH = Math.round(72 * scale);
  const gap = Math.round(6 * scale);
  const boards = hashBoards(tier, x + 24, y + 36, boardW, boardH, gap, dirty);

  const svg = `
${defs(series, dirty)}
<rect width="${SIZE}" height="${SIZE}" fill="none"/>
<ellipse cx="${cx}" cy="${cy + 120}" rx="${140 * scale}" ry="28" fill="url(#floor)"/>
<g filter="${dirty ? '' : 'url(#glow)'}">
  <rect x="${x}" y="${y}" width="${chassisW}" height="${chassisH}" rx="10"
    fill="url(#body)" stroke="url(#edge)" stroke-width="${dirty ? 2 : 3}"/>
  <rect x="${x + 8}" y="${y + 8}" width="${chassisW - 16}" height="18" rx="4"
    fill="#0f172a" stroke="${series.primary}" stroke-width="1" opacity="0.9"/>
  <text x="${x + 16}" y="${y + 22}" fill="${series.accent}" font-family="Consolas, monospace" font-size="11" font-weight="700" opacity="${dirty ? 0.55 : 0.95}">${esc(series.label)} · V${tier}</text>
  ${boards.svg}
  ${motif(series, tier, dirty)}
  ${leds(x + chassisW - 80, y + chassisH - 18, tier, series.accent, dirty)}
</g>
${tier >= 5 && !dirty ? `<polygon points="${cx},${y - 8} ${cx + 12},${y + 14} ${cx - 12},${y + 14}" fill="${series.accent}" filter="url(#glow)"/>` : ''}
${dirty ? dirtyOverlay() : ''}
`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${svg}</svg>`;
}

export function allIndustrialMinerJobs() {
  const jobs = [];
  for (const series of INDUSTRIAL_SERIES) {
    for (let tier = 1; tier <= 5; tier++) {
      jobs.push({ series, tier, dirty: false, name: `v${tier}.png` });
      jobs.push({ series, tier, dirty: true, name: `v${tier}.png`, subdir: 'dirty' });
    }
  }
  return jobs;
}
