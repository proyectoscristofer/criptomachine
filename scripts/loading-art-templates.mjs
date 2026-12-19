/** Localized SVG infographics for GTA loading screens (cinematic 2.46:1 — letterbox-safe).
 * Typography and info panels only — no CTA buttons or fake progress bars. */

/** Matches visible band on mobile landscape + top/bottom letterbox UI */
export const ART_W = 1280;
export const ART_H = 520;
const LB = 52;

export const COPY = {
  es: {
    flujo: {
      title: 'CICLO DE TESORERÍA MCM',
      subtitle: 'ECONOMÍA DEL JUEGO · MINERÍA REAL',
      tagline: 'Depósitos reales → hardware → pool → liquidez MCM',
      steps: ['Granja ASIC', 'Energía', 'Pool 2Miners', 'Tesorería', 'Refill MCM'],
    },
    socios: {
      title: 'SOCIOS OPERATIVOS',
      subtitle: 'PROYECTO SECUNDARIO DE MINERÍA',
      tagline: 'Infraestructura real que respalda la economía del universo MCM',
      partners: [
        { name: '2MINERS', role: 'POOL DE MINERÍA', phase: 'FASE 3', x: 72, y: 118, w: 320, stroke: '#22d3ee' },
        { name: 'BITRIVER', role: 'HOSTING E INFRAESTRUCTURA', phase: 'FASE 2', x: 888, y: 118, w: 320, stroke: '#e879f9' },
        { name: 'ULTRAMINING', role: 'COLABORACIÓN COMPLEMENTARIA', phase: '', x: 490, y: 300, w: 300, stroke: '#2dd4bf' },
      ],
      flow: ['Tesorería MCM', 'Hardware', 'Pool 2Miners', 'Refill MCM'],
    },
    jugador: {
      title: 'JUGADOR vs SISTEMA INTERNO',
      tagline: 'Tu granja en pantalla · la tesorería conecta con minería real',
      left: { label: 'CAPA JUGADOR', sub: 'UI del juego', items: ['Granja ASIC', 'Tienda', 'MCM · Energía', 'Marketplace'] },
      right: { label: 'CAPA INTERNA', sub: 'Backend + minería', items: ['Firestore', 'Tesorería MCM', 'Pool 2Miners', 'NOWPayments'] },
      bridge: 'TESORERÍA MCM',
    },
    deposito: {
      title: 'FLUJO DEL JUGADOR',
      subtitle: 'DEPOSITA · MINA · RETIRA',
      tagline: 'USDT o BTC → ASIC en tu granja → MCM retirable',
      steps: ['Deposita USDT/BTC', 'Compra ASIC', 'Produce MCM', 'Retira ganancias'],
    },
    referidos: {
      title: 'PROGRAMA DE REFERIDOS',
      subtitle: 'INVITA AMIGOS · GANA MCM EXTRA',
      tagline: 'Bonus del 10% sobre producción de invitados · 60 días · sin penalizar su granja',
      steps: ['Comparte enlace', 'Ellos juegan', '+10% producción'],
      badge: '+10%',
    },
    metaBot: {
      title: 'META BOT',
      subtitle: 'OPERADOR AUTÓNOMO DE GRANJA',
      tagline: 'Reclama, paga energía y repara mientras tú descansas',
      steps: ['Activa Meta Bot', 'Paga energía', 'Reclama MCM', 'Repara ASIC'],
    },
    fusion: {
      title: 'LABORATORIO DE FUSIÓN',
      subtitle: 'EVOLUCIONA TU FLOTA ASIC',
      tagline: 'Combina dos máquinas iguales y multiplica producción',
      left: '2× misma ASIC',
      right: 'Nivel superior',
    },
    marketplace: {
      title: 'MARKETPLACE P2P',
      subtitle: 'COMPRA Y VENDE MÁQUINAS',
      tagline: 'Intercambio directo entre jugadores · precio en MCM',
      steps: ['Lista tu ASIC', 'Compra jugador', 'Recibes MCM'],
    },
  },
  pl: {
    socios: {
      title: 'PARTNERZY OPERACYJNI',
      subtitle: 'WTÓRNY PROJEKT KOPANIA',
      tagline: 'Prawdziwa infrastruktura ekonomii MCM',
      partners: [
        { name: '2MINERS', role: 'POOL KOPANIA', phase: 'FAZA 3', x: 72, y: 118, w: 320, stroke: '#22d3ee' },
        { name: 'BITRIVER', role: 'HOSTING I INFRASTRUKTURA', phase: 'FAZA 2', x: 888, y: 118, w: 320, stroke: '#e879f9' },
        { name: 'ULTRAMINING', role: 'UZUPEŁNIAJĄCA WSPÓŁPRACA', phase: '', x: 490, y: 300, w: 300, stroke: '#2dd4bf' },
      ],
      flow: ['Skarbiec MCM', 'Sprzęt', 'Pool 2Miners', 'Uzupełnienie'],
    },
    jugador: {
      title: 'GRACZ vs SYSTEM WEWNĘTRZNY',
      tagline: 'Farma na ekranie · skarbiec MCM łączy z kopaniem',
      left: { label: 'WARSTWA GRACZA', sub: 'UI gry', items: ['Farma ASIC', 'Sklep', 'MCM · Energia', 'Marketplace'] },
      right: { label: 'WARSTWA WEWNĘTRZNA', sub: 'Backend + kopanie', items: ['Firestore', 'Skarbiec MCM', 'Pool 2Miners', 'NOWPayments'] },
      bridge: 'SKARBIEC MCM',
    },
    deposito: {
      title: 'PRZEPŁYW GRACZA',
      subtitle: 'WPŁATA · KOP · WYPŁATA',
      tagline: 'USDT lub BTC → ASIC na farmie → wypłata MCM',
      steps: ['Wpłać USDT/BTC', 'Kup ASIC', 'Produkuj MCM', 'Wypłać zyski'],
    },
    referidos: {
      title: 'PROGRAM POLECEŃ',
      subtitle: 'ZAPROŚ · ZARABIAJ MCM',
      tagline: '+10% produkcji zaproszonych · 60 dni · bez kary dla ich farmy',
      steps: ['Udostępnij link', 'Oni grają', '+10% produkcji'],
      badge: '+10%',
    },
    metaBot: {
      title: 'META BOT',
      subtitle: 'AUTONOMICZNY OPERATOR FARMY',
      tagline: 'Odbiera, płaci energię i naprawia, gdy ty odpoczywasz',
      steps: ['Aktywuj Meta Bot', 'Płać energię', 'Odbierz MCM', 'Napraw ASIC'],
    },
    fusion: {
      title: 'LABORATORIUM FUZJI',
      subtitle: 'EWOLUUJ SWOJĄ FLOTĘ',
      tagline: 'Połącz dwie identyczne maszyny i zwiększ produkcję',
      left: '2× ta sama ASIC',
      right: 'Wyższy poziom',
    },
    marketplace: {
      title: 'MARKETPLACE P2P',
      subtitle: 'KUPUJ I SPRZEDAWAJ MASZYNY',
      tagline: 'Wymiana między graczami · cena w MCM',
      steps: ['Wystaw ASIC', 'Kupuje gracz', 'Otrzymujesz MCM'],
    },
  },
  ru: {
    flujo: {
      title: 'ЦИКЛ КАЗНЫ MCM',
      subtitle: 'ЭКОНОМИКА ИГРЫ · РЕАЛЬНЫЙ МАЙНИНГ',
      tagline: 'Депозиты → оборудование → пул → ликвидность MCM',
      steps: ['Ферма ASIC', 'Энергия', 'Пул 2Miners', 'Казна', 'Пополнение'],
    },
    socios: {
      title: 'ОПЕРАЦИОННЫЕ ПАРТНЁРЫ',
      subtitle: 'ВТОРИЧНЫЙ МАЙНИНГ-ПРОЕКТ',
      tagline: 'Реальная инфраструктура экономики MCM',
      partners: [
        { name: '2MINERS', role: 'МАЙНИНГ-ПУЛ', phase: 'ФАЗА 3', x: 72, y: 118, w: 320, stroke: '#22d3ee' },
        { name: 'BITRIVER', role: 'ХОСТИНГ И ИНФРАСТРУКТУРА', phase: 'ФАЗА 2', x: 888, y: 118, w: 320, stroke: '#e879f9' },
        { name: 'ULTRAMINING', role: 'ДОП. СОТРУДНИЧЕСТВО', phase: '', x: 490, y: 300, w: 300, stroke: '#2dd4bf' },
      ],
      flow: ['Казна MCM', 'Оборудование', 'Пул 2Miners', 'Пополнение'],
    },
    jugador: {
      title: 'ИГРОК vs ВНУТРЕННЯЯ СИСТЕМА',
      tagline: 'Ферма на экране · казна MCM связана с реальным майнингом',
      left: { label: 'СЛОЙ ИГРОКА', sub: 'UI игры', items: ['Ферма ASIC', 'Магазин', 'MCM · Энергия', 'Маркетплейс'] },
      right: { label: 'ВНУТРЕННИЙ СЛОЙ', sub: 'Бэкенд + майнинг', items: ['Firestore', 'Казна MCM', 'Пул 2Miners', 'NOWPayments'] },
      bridge: 'КАЗНА MCM',
    },
    deposito: {
      title: 'ПОТОК ИГРОКА',
      subtitle: 'ДЕПОЗИТ · МАЙНИНГ · ВЫВОД',
      tagline: 'USDT/BTC → ASIC → вывод MCM',
      steps: ['Депозит USDT/BTC', 'Купи ASIC', 'Добывай MCM', 'Вывод прибыли'],
    },
    referidos: {
      title: 'РЕФЕРАЛЬНАЯ ПРОГРАММА',
      subtitle: 'ПРИГЛАШАЙ · ЗАРАБАТЫВАЙ MCM',
      tagline: '+10% к добыче приглашённых · 60 дней · без штрафа для их фермы',
      steps: ['Поделись ссылкой', 'Они играют', '+10% к добыче'],
      badge: '+10%',
    },
    metaBot: {
      title: 'META BOT',
      subtitle: 'АВТООПЕРАТОР ФЕРМЫ',
      tagline: 'Собирает, платит энергию и чинит, пока вы offline',
      steps: ['Включи Meta Bot', 'Оплати энергию', 'Забери MCM', 'Ремонт ASIC'],
    },
    fusion: {
      title: 'ЛАБОРАТОРИЯ СЛИЯНИЯ',
      subtitle: 'УЛУЧШАЙ ФЛОТ ASIC',
      tagline: 'Две одинаковые машины → больше производства',
      left: '2× одинаковые ASIC',
      right: 'Следующий уровень',
    },
    marketplace: {
      title: 'P2P МАРКЕТПЛЕЙС',
      subtitle: 'ПОКУПКА И ПРОДАЖА МАШИН',
      tagline: 'Сделки между игроками · цена в MCM',
      steps: ['Выставь ASIC', 'Покупает игрок', 'Получи MCM'],
    },
  },
  zh: {
    flujo: {
      title: 'MCM 金库循环',
      subtitle: '游戏经济 · 真实挖矿',
      tagline: '充值 → 硬件 → 矿池 → MCM 流动性',
      steps: ['ASIC 矿场', '能源', '2Miners 矿池', '金库', '补充流动性'],
    },
    socios: {
      title: '运营合作伙伴',
      subtitle: '次要挖矿项目',
      tagline: '支撑 MCM 经济的真实基础设施',
      partners: [
        { name: '2MINERS', role: '矿池', phase: '第3阶段', x: 72, y: 118, w: 320, stroke: '#22d3ee' },
        { name: 'BITRIVER', role: '托管与基础设施', phase: '第2阶段', x: 888, y: 118, w: 320, stroke: '#e879f9' },
        { name: 'ULTRAMINING', role: '补充合作', phase: '', x: 490, y: 300, w: 300, stroke: '#2dd4bf' },
      ],
      flow: ['MCM 金库', '硬件', '2Miners 矿池', '补充流动性'],
    },
    jugador: {
      title: '玩家 vs 内部系统',
      tagline: '屏幕上的矿场 · MCM 金库连接真实挖矿',
      left: { label: '玩家层', sub: '游戏界面', items: ['ASIC 矿场', '商店', 'MCM · 能源', '市场'] },
      right: { label: '内部层', sub: '后端 + 挖矿', items: ['Firestore', 'MCM 金库', '2Miners 矿池', 'NOWPayments'] },
      bridge: 'MCM 金库',
    },
    deposito: {
      title: '玩家流程',
      subtitle: '充值 · 挖矿 · 提现',
      tagline: 'USDT/BTC → 购买 ASIC → 提现 MCM',
      steps: ['充值 USDT/BTC', '购买 ASIC', '产出 MCM', '提现收益'],
    },
    referidos: {
      title: '推荐计划',
      subtitle: '邀请好友 · 赚取 MCM',
      tagline: '受邀者产量 +10% · 60 天 · 不减少其收益',
      steps: ['分享链接', '好友游玩', '+10% 产量'],
      badge: '+10%',
    },
    metaBot: {
      title: 'META BOT',
      subtitle: '矿场自动运营',
      tagline: '离线时自动领取、付能源并维修',
      steps: ['启用 Meta Bot', '支付能源', '领取 MCM', '修复 ASIC'],
    },
    fusion: {
      title: '融合实验室',
      subtitle: '升级 ASIC 舰队',
      tagline: '合并两台相同矿机 · 倍增产量',
      left: '2× 相同 ASIC',
      right: '更高等级',
    },
    marketplace: {
      title: 'P2P 市场',
      subtitle: '买卖矿机',
      tagline: '玩家间直接交易 · MCM 定价',
      steps: ['上架 ASIC', '玩家购买', '收到 MCM'],
    },
  },
};

function esc(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function svgOpen() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ART_W}" height="${ART_H}" viewBox="0 0 ${ART_W} ${ART_H}">`;
}

function gridBg() {
  return `
  <defs>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(34,211,238,0.07)" stroke-width="1"/>
    </pattern>
    <radialGradient id="glow" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="rgba(34,211,238,0.16)"/>
      <stop offset="100%" stop-color="rgba(3,7,18,0)"/>
    </radialGradient>
    <radialGradient id="glowPurple" cx="80%" cy="30%" r="45%">
      <stop offset="0%" stop-color="rgba(232,121,249,0.12)"/>
      <stop offset="100%" stop-color="rgba(3,7,18,0)"/>
    </radialGradient>
    <linearGradient id="lbTop" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="lbBottom" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.95"/>
    </linearGradient>
  </defs>
  <rect width="${ART_W}" height="${ART_H}" fill="#030712"/>
  <rect width="${ART_W}" height="${ART_H}" fill="url(#grid)"/>
  <rect width="${ART_W}" height="${ART_H}" fill="url(#glow)"/>
  <rect width="${ART_W}" height="${ART_H}" fill="url(#glowPurple)"/>
  <circle cx="200" cy="380" r="90" fill="rgba(34,211,238,0.05)"/>
  <circle cx="1080" cy="150" r="70" fill="rgba(232,121,249,0.06)"/>
  <circle cx="920" cy="390" r="45" fill="rgba(52,211,153,0.05)"/>
  <rect x="0" y="0" width="${ART_W}" height="${LB}" fill="url(#lbTop)"/>
  <rect x="0" y="${ART_H - LB}" width="${ART_W}" height="${LB}" fill="url(#lbBottom)"/>
  <rect x="2" y="2" width="${ART_W - 4}" height="${ART_H - 4}" fill="none" stroke="rgba(34,211,238,0.28)" stroke-width="1.5"/>`;
}

function brandMark() {
  return `<text x="88" y="468" fill="rgba(255,255,255,0.22)" font-family="Segoe UI, sans-serif" font-size="9" font-weight="700" letter-spacing="4">CRIPTO MACHINE</text>`;
}

function header(title, subtitle = '', tagline = '', yTitle = 72) {
  const sub =
    subtitle.trim() !== ''
      ? `<text x="${ART_W / 2}" y="${yTitle + 22}" fill="rgba(255,255,255,0.5)" font-family="Segoe UI, sans-serif" font-size="11" text-anchor="middle" letter-spacing="3">${esc(subtitle)}</text>`
      : '';
  const tag =
    tagline.trim() !== ''
      ? `<text x="${ART_W / 2}" y="${yTitle + 40}" fill="rgba(167,243,208,0.72)" font-family="Segoe UI, sans-serif" font-size="10" text-anchor="middle">${esc(tagline)}</text>`
      : '';
  return `
  <text x="${ART_W / 2}" y="${yTitle}" fill="#67e8f9" font-family="Segoe UI, sans-serif" font-size="24" font-weight="800" text-anchor="middle" letter-spacing="2.5">${esc(title)}</text>
  ${sub}
  ${tag}`;
}

/** Text-only caption row — no pill/button shapes */
function captionStrip(steps, y = 448) {
  const text = steps.join('   ·   ');
  return `<text x="${ART_W / 2}" y="${y}" fill="rgba(255,255,255,0.52)" font-family="Segoe UI, sans-serif" font-size="10" text-anchor="middle" letter-spacing="1">${esc(text)}</text>`;
}

function footerTagline(text, y = 468) {
  if (!text?.trim()) return '';
  return `<text x="${ART_W / 2}" y="${y}" fill="rgba(255,255,255,0.38)" font-family="Segoe UI, sans-serif" font-size="9" text-anchor="middle">${esc(text)}</text>`;
}

function flujoSvg(locale) {
  const c = COPY[locale].flujo;
  const steps = c.steps;
  const n = steps.length;
  const nodeW = 140;
  const gap = 36;
  const totalW = n * nodeW + (n - 1) * gap;
  let x = (ART_W - totalW) / 2;
  const y = 248;
  const nodes = [];

  for (let i = 0; i < n; i++) {
    const cx = x + nodeW / 2;
    nodes.push(`
      <rect x="${x}" y="${y - 44}" width="${nodeW}" height="88" rx="12" fill="rgba(15,23,42,0.92)" stroke="rgba(34,211,238,0.45)" stroke-width="1.5"/>
      <circle cx="${cx}" cy="${y - 8}" r="18" fill="rgba(34,211,238,0.15)" stroke="#22d3ee" stroke-width="1.5"/>
      <text x="${cx}" y="${y - 3}" fill="#67e8f9" font-family="Segoe UI, sans-serif" font-size="14" font-weight="800" text-anchor="middle">${i + 1}</text>
      <text x="${cx}" y="${y + 28}" fill="#e2e8f0" font-family="Segoe UI, sans-serif" font-size="11" text-anchor="middle">${esc(steps[i])}</text>`);
    x += nodeW + gap;
    if (i < n - 1) {
      const ax = x - gap + 8;
      nodes.push(`<text x="${ax}" y="${y + 4}" fill="#fbbf24" font-family="Segoe UI, sans-serif" font-size="18" text-anchor="middle">›</text>`);
    }
  }

  return `${svgOpen()}
  ${gridBg()}
  ${header(c.title, c.subtitle, c.tagline ?? '')}
  ${nodes.join('')}
  ${captionStrip(steps, 456)}
  ${brandMark()}
  <circle cx="${ART_W / 2}" cy="${y}" r="120" fill="none" stroke="rgba(34,211,238,0.08)" stroke-width="1" stroke-dasharray="6 8"/>
</svg>`;
}

function sociosSvg(locale) {
  const c = COPY[locale].socios;
  const panels = c.partners
    .map(
      (p) => `
    <rect x="${p.x}" y="${p.y}" width="${p.w}" height="96" rx="10" fill="rgba(15,23,42,0.92)" stroke="${p.stroke}" stroke-width="1.5"/>
    <text x="${p.x + 18}" y="${p.y + 32}" fill="#f8fafc" font-family="Segoe UI, sans-serif" font-size="20" font-weight="800">${esc(p.name)}</text>
    <text x="${p.x + 18}" y="${p.y + 54}" fill="rgba(255,255,255,0.72)" font-family="Segoe UI, sans-serif" font-size="11">${esc(p.role)}</text>
    ${p.phase ? `<text x="${p.x + 18}" y="${p.y + 78}" fill="#67e8f9" font-family="Segoe UI, sans-serif" font-size="10" font-weight="700" letter-spacing="2">${esc(p.phase)}</text>` : ''}`
    )
    .join('');

  return `${svgOpen()}
  ${gridBg()}
  ${header(c.title, c.subtitle, c.tagline ?? '')}
  ${panels}
  <circle cx="${ART_W / 2}" cy="248" r="38" fill="#b45309" stroke="#fbbf24" stroke-width="2.5"/>
  <text x="${ART_W / 2}" y="256" fill="#1c1917" font-family="Segoe UI, sans-serif" font-size="30" font-weight="900" text-anchor="middle">M</text>
  ${captionStrip(c.flow, 448)}
  ${brandMark()}
</svg>`;
}

function jugadorSvg(locale) {
  const c = COPY[locale].jugador;
  const panelH = 340;
  const panelY = 112;
  const itemStep = 44;

  const side = (data, x, stroke, labelColor) => {
    const items = data.items
      .map(
        (item, i) => `
      <rect x="${x + 14}" y="${panelY + 58 + i * itemStep}" width="468" height="34" rx="7" fill="rgba(0,0,0,0.35)"/>
      <rect x="${x + 14}" y="${panelY + 58 + i * itemStep}" width="3" height="34" fill="${stroke}"/>
      <text x="${x + 28}" y="${panelY + 80 + i * itemStep}" fill="#e2e8f0" font-family="Segoe UI, sans-serif" font-size="12">${esc(item)}</text>`
      )
      .join('');
    return `
    <rect x="${x}" y="${panelY}" width="496" height="${panelH}" rx="12" fill="rgba(15,23,42,0.9)" stroke="${stroke}" stroke-width="1.5"/>
    <text x="${x + 20}" y="${panelY + 32}" fill="${labelColor}" font-family="Segoe UI, sans-serif" font-size="16" font-weight="800" letter-spacing="1.5">${esc(data.label)}</text>
    <text x="${x + 20}" y="${panelY + 50}" fill="rgba(255,255,255,0.48)" font-family="Segoe UI, sans-serif" font-size="11">${esc(data.sub)}</text>
    ${items}`;
  };

  const pipeY = panelY + 40;
  const pipeH = panelH - 80;

  return `${svgOpen()}
  <defs>
    <linearGradient id="pipeGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="100%" stop-color="#e879f9"/>
    </linearGradient>
  </defs>
  ${gridBg()}
  ${header(c.title, '', c.tagline ?? '')}
  ${side(c.left, 56, '#22d3ee', '#67e8f9')}
  ${side(c.right, 728, '#e879f9', '#f0abfc')}
  <rect x="628" y="${pipeY}" width="24" height="${pipeH}" rx="4" fill="url(#pipeGrad)"/>
  <text transform="rotate(-90 ${ART_W / 2} ${pipeY + pipeH / 2})" x="${ART_W / 2}" y="${pipeY + pipeH / 2}" fill="#fbbf24" font-family="Segoe UI, sans-serif" font-size="11" font-weight="800" text-anchor="middle" letter-spacing="2">${esc(c.bridge)}</text>
  ${brandMark()}
</svg>`;
}

function stepFlowSvg(locale, key, accent = '#22d3ee', y = 248) {
  const c = COPY[locale][key];
  const steps = c.steps;
  const n = steps.length;
  const nodeW = Math.min(200, Math.floor((ART_W - 100) / n) - 24);
  const gap = 28;
  const totalW = n * nodeW + (n - 1) * gap;
  let x = (ART_W - totalW) / 2;
  const nodes = [];

  for (let i = 0; i < n; i++) {
    const cx = x + nodeW / 2;
    nodes.push(`
      <rect x="${x}" y="${y - 44}" width="${nodeW}" height="88" rx="12" fill="rgba(15,23,42,0.92)" stroke="${accent}" stroke-width="1.5" stroke-opacity="0.55"/>
      <circle cx="${cx}" cy="${y - 8}" r="18" fill="rgba(34,211,238,0.12)" stroke="${accent}" stroke-width="1.5"/>
      <text x="${cx}" y="${y - 3}" fill="#67e8f9" font-family="Segoe UI, sans-serif" font-size="14" font-weight="800" text-anchor="middle">${i + 1}</text>
      <text x="${cx}" y="${y + 28}" fill="#e2e8f0" font-family="Segoe UI, sans-serif" font-size="${steps[i].length > 16 ? 9 : 10}" text-anchor="middle">${esc(steps[i])}</text>`);
    x += nodeW + gap;
    if (i < n - 1) {
      const ax = x - gap + 8;
      nodes.push(`<text x="${ax}" y="${y + 4}" fill="#fbbf24" font-family="Segoe UI, sans-serif" font-size="18" text-anchor="middle">›</text>`);
    }
  }

  return `${svgOpen()}
  ${gridBg()}
  ${header(c.title, c.subtitle, c.tagline ?? '', 68)}
  ${nodes.join('')}
  ${brandMark()}
  <circle cx="${ART_W / 2}" cy="${y}" r="118" fill="none" stroke="${accent}" stroke-width="1" stroke-opacity="0.12" stroke-dasharray="6 8"/>
</svg>`;
}

function depositoSvg(locale) {
  return stepFlowSvg(locale, 'deposito', '#34d399');
}

function metaBotSvg(locale) {
  const inner = stepFlowSvg(locale, 'metaBot', '#a78bfa', 252);
  return inner.replace(
    '</svg>',
    `<circle cx="1040" cy="168" r="34" fill="rgba(167,139,250,0.2)" stroke="#a78bfa" stroke-width="2"/>
  <text x="1040" y="175" fill="#e9d5ff" font-family="Segoe UI, sans-serif" font-size="14" font-weight="900" text-anchor="middle">BOT</text>
</svg>`
  );
}

function referidosSvg(locale) {
  const c = COPY[locale].referidos;
  const steps = c.steps;
  const y = 278;
  const nodeW = 220;
  const gap = 48;
  const totalW = steps.length * nodeW + (steps.length - 1) * gap;
  let x = (ART_W - totalW) / 2;
  const nodes = [];

  for (let i = 0; i < steps.length; i++) {
    const cx = x + nodeW / 2;
    const stroke = i === 2 ? '#fbbf24' : '#22d3ee';
    nodes.push(`
      <rect x="${x}" y="${y - 48}" width="${nodeW}" height="96" rx="12" fill="rgba(15,23,42,0.92)" stroke="${stroke}" stroke-width="1.5"/>
      <text x="${cx}" y="${y - 6}" fill="#67e8f9" font-family="Segoe UI, sans-serif" font-size="13" font-weight="800" text-anchor="middle">${esc(steps[i])}</text>`);
    x += nodeW + gap;
    if (i < steps.length - 1) {
      nodes.push(`<text x="${x - gap + 8}" y="${y + 4}" fill="#e879f9" font-family="Segoe UI, sans-serif" font-size="20" text-anchor="middle">→</text>`);
    }
  }

  return `${svgOpen()}
  ${gridBg()}
  ${header(c.title, c.subtitle, c.tagline ?? '', 68)}
  <circle cx="${ART_W / 2}" cy="188" r="44" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="2.5"/>
  <text x="${ART_W / 2}" y="196" fill="#fde68a" font-family="Segoe UI, sans-serif" font-size="28" font-weight="900" text-anchor="middle">${esc(c.badge)}</text>
  ${nodes.join('')}
  ${brandMark()}
</svg>`;
}

function fusionSvg(locale) {
  const c = COPY[locale].fusion;
  const y = 248;
  const boxW = 180;
  const boxH = 96;
  const leftX = 220;
  const rightX = 880;

  return `${svgOpen()}
  ${gridBg()}
  ${header(c.title, c.subtitle, c.tagline ?? '')}
  <rect x="${leftX}" y="${y - boxH / 2}" width="${boxW}" height="${boxH}" rx="8" fill="rgba(15,23,42,0.75)" stroke="#22d3ee" stroke-width="1.5"/>
  <text x="${leftX + boxW / 2}" y="${y + 6}" fill="#e2e8f0" font-family="Segoe UI, sans-serif" font-size="12" text-anchor="middle">${esc(c.left)}</text>
  <rect x="${leftX + 24}" y="${y - 28}" width="56" height="40" rx="6" fill="rgba(34,211,238,0.12)" stroke="#22d3ee"/>
  <rect x="${leftX + 100}" y="${y - 28}" width="56" height="40" rx="6" fill="rgba(34,211,238,0.12)" stroke="#22d3ee"/>
  <text x="${ART_W / 2}" y="${y + 8}" fill="#fbbf24" font-family="Segoe UI, sans-serif" font-size="36" text-anchor="middle">⚡</text>
  <text x="${ART_W / 2 - 80}" y="${y + 8}" fill="#e879f9" font-family="Segoe UI, sans-serif" font-size="28" text-anchor="middle">→</text>
  <text x="${ART_W / 2 + 80}" y="${y + 8}" fill="#e879f9" font-family="Segoe UI, sans-serif" font-size="28" text-anchor="middle">→</text>
  <rect x="${rightX}" y="${y - boxH / 2}" width="${boxW}" height="${boxH}" rx="12" fill="rgba(15,23,42,0.92)" stroke="#e879f9" stroke-width="2"/>
  <text x="${rightX + boxW / 2}" y="${y + 6}" fill="#f0abfc" font-family="Segoe UI, sans-serif" font-size="13" font-weight="700" text-anchor="middle">${esc(c.right)}</text>
  <rect x="${rightX + 52}" y="${y - 32}" width="76" height="48" rx="8" fill="rgba(232,121,249,0.15)" stroke="#e879f9" stroke-width="1.5"/>
  ${brandMark()}
</svg>`;
}

function marketplaceSvg(locale) {
  const c = COPY[locale].marketplace;
  const y = 240;
  const sellerX = 180;
  const buyerX = 820;
  const centerX = ART_W / 2;

  return `${svgOpen()}
  ${gridBg()}
  ${header(c.title, c.subtitle, c.tagline ?? '')}
  <rect x="${sellerX}" y="${y - 60}" width="240" height="120" rx="8" fill="rgba(15,23,42,0.75)" stroke="#22d3ee" stroke-width="1.5"/>
  <text x="${sellerX + 120}" y="${y - 28}" fill="#67e8f9" font-family="Segoe UI, sans-serif" font-size="12" font-weight="800" text-anchor="middle">${esc(c.steps[0])}</text>
  <rect x="${sellerX + 72}" y="${y - 8}" width="96" height="48" rx="8" fill="rgba(34,211,238,0.12)" stroke="#22d3ee"/>
  <rect x="${buyerX}" y="${y - 60}" width="240" height="120" rx="12" fill="rgba(15,23,42,0.92)" stroke="#34d399" stroke-width="1.5"/>
  <text x="${buyerX + 120}" y="${y - 28}" fill="#6ee7b7" font-family="Segoe UI, sans-serif" font-size="12" font-weight="800" text-anchor="middle">${esc(c.steps[1])}</text>
  <circle cx="${buyerX + 120}" cy="${y + 16}" r="28" fill="rgba(52,211,153,0.15)" stroke="#34d399" stroke-width="1.5"/>
  <text x="${buyerX + 120}" y="${y + 22}" fill="#a7f3d0" font-family="Segoe UI, sans-serif" font-size="18" text-anchor="middle">P2P</text>
  <path d="M ${sellerX + 240} ${y} L ${centerX - 56} ${y}" stroke="#fbbf24" stroke-width="2" marker-end="url(#arrow)"/>
  <path d="M ${centerX + 56} ${y} L ${buyerX} ${y}" stroke="#fbbf24" stroke-width="2"/>
  <defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#fbbf24"/></marker></defs>
  <rect x="${centerX - 72}" y="${y - 36}" width="144" height="72" rx="10" fill="rgba(180,83,9,0.35)" stroke="#fbbf24" stroke-width="2"/>
  <text x="${centerX}" y="${y + 6}" fill="#fde68a" font-family="Segoe UI, sans-serif" font-size="14" font-weight="800" text-anchor="middle">MCM</text>
  ${captionStrip(c.steps, 448)}
  ${brandMark()}
</svg>`;
}

/** @returns {Record<string, string>} name → svg */
export function buildLoadingArtSvgs() {
  const svgs = {};
  svgs.flujo = flujoSvg('es');
  svgs['flujo-ru'] = flujoSvg('ru');
  svgs['flujo-zh'] = flujoSvg('zh');

  for (const locale of Object.keys(COPY)) {
    const suffix = locale === 'es' ? '' : `-${locale}`;
    svgs[`socios-operativos${suffix}`] = sociosSvg(locale);
    svgs[`jugador-vs-backend${suffix}`] = jugadorSvg(locale);
    svgs[`deposito-ciclo${suffix}`] = depositoSvg(locale);
    svgs[`referidos${suffix}`] = referidosSvg(locale);
    svgs[`meta-bot${suffix}`] = metaBotSvg(locale);
    svgs[`fusion-lab${suffix}`] = fusionSvg(locale);
    svgs[`marketplace${suffix}`] = marketplaceSvg(locale);
  }
  return svgs;
}
