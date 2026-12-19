/**
 * HTML mockups for PWA install guide screenshots (Android Chrome + iOS Safari).
 * Uses live game screenshots as phone backgrounds when available.
 */

const BRAND = 'Cripto Machine';
const URL = 'criptomachine.com';

function shell(title, body) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    background: #0a0f1a;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: 12px;
  }
  .phone {
    width: 390px;
    height: 844px;
    border-radius: 36px;
    overflow: hidden;
    border: 3px solid #1e293b;
    box-shadow: 0 24px 60px rgba(0,0,0,.55);
    background: #000;
    position: relative;
  }
  .flex-col { display: flex; flex-direction: column; height: 100%; position: relative; }
  .status {
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 20px;
    font-size: 14px;
    font-weight: 600;
    color: #fff;
    position: relative;
    z-index: 4;
    background: rgba(0,0,0,.35);
  }
  .game-bg {
    position: absolute;
    inset: 44px 0 56px;
    background-size: cover;
    background-position: top center;
    background-repeat: no-repeat;
    z-index: 0;
  }
  .game-bg--android { inset: 88px 0 0; }
  .dim { position: absolute; inset: 0; background: rgba(0,0,0,.45); z-index: 1; }
  .chrome-bar {
    background: #1f2937;
    padding: 8px 10px;
    display: flex;
    align-items: center;
    gap: 8px;
    position: relative;
    z-index: 4;
  }
  .chrome-url {
    flex: 1;
    background: #111827;
    border-radius: 20px;
    padding: 8px 14px;
    font-size: 13px;
    color: #94a3b8;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .lock { color: #22c55e; font-size: 11px; }
  .chrome-menu {
    width: 28px;
    height: 28px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    align-items: center;
  }
  .chrome-menu span {
    display: block;
    width: 4px;
    height: 4px;
    background: #e2e8f0;
    border-radius: 50%;
  }
  .ios-chrome {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 56px;
    background: #1c1c1e;
    border-top: 1px solid #333;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 10px;
    z-index: 4;
  }
  .ios-back { color: #0a84ff; font-size: 28px; line-height: 1; padding: 0 4px; }
  .ios-url {
    flex: 1;
    background: #2c2c2e;
    border-radius: 12px;
    padding: 8px 12px;
    font-size: 13px;
    color: #ebebf5;
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    overflow: hidden;
  }
  .ios-url small { color: #8e8e93; font-size: 11px; }
  .ios-menu {
    color: #0a84ff;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 1px;
    padding: 4px 8px;
    line-height: 1;
  }
  .hl {
    outline: 3px solid #ef4444;
    outline-offset: 2px;
    border-radius: 8px;
  }
  .ios-popup {
    position: absolute;
    right: 12px;
    bottom: 64px;
    width: 240px;
    background: rgba(44,44,46,.96);
    backdrop-filter: blur(12px);
    border-radius: 14px;
    overflow: hidden;
    z-index: 5;
    box-shadow: 0 12px 40px rgba(0,0,0,.5);
  }
  .ios-popup-item {
    padding: 14px 16px;
    color: #fff;
    font-size: 17px;
    border-bottom: 1px solid rgba(255,255,255,.08);
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .ios-popup-item:last-child { border-bottom: none; }
  .ios-popup-item.hl { background: rgba(239,68,68,.15); }
  .share-sheet {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    top: 120px;
    background: #1c1c1e;
    border-radius: 14px 14px 0 0;
    z-index: 5;
    padding: 12px 0 24px;
    overflow: hidden;
  }
  .share-head {
    text-align: center;
    padding: 8px 16px 14px;
    border-bottom: 1px solid #333;
    color: #fff;
    font-size: 13px;
    font-weight: 600;
  }
  .share-head span { display: block; color: #8e8e93; font-size: 11px; font-weight: 400; margin-top: 2px; }
  .share-row {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 20px;
    color: #fff;
    font-size: 17px;
  }
  .share-row.hl { background: rgba(239,68,68,.12); outline: 2px solid #ef4444; outline-offset: -2px; }
  .confirm-nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    background: #1c1c1e;
    color: #0a84ff;
    font-size: 17px;
    position: relative;
    z-index: 4;
  }
  .confirm-nav strong { color: #fff; font-weight: 600; }
  .confirm-nav .add { font-weight: 700; }
  .confirm-nav .add.hl { outline: 3px solid #ef4444; border-radius: 8px; padding: 2px 6px; }
  .confirm-body {
    flex: 1;
    background: #000;
    padding: 24px 20px;
    position: relative;
    z-index: 2;
  }
  .confirm-row {
    display: flex;
    gap: 14px;
    align-items: center;
    background: #1c1c1e;
    border-radius: 12px;
    padding: 12px;
    margin-bottom: 16px;
  }
  .confirm-icon {
    width: 60px;
    height: 60px;
    border-radius: 14px;
    object-fit: cover;
    background: linear-gradient(135deg, #06b6d4, #0891b2);
  }
  .confirm-name { color: #fff; font-size: 17px; font-weight: 600; }
  .confirm-url { color: #8e8e93; font-size: 12px; margin-top: 4px; }
  .confirm-hint { color: #8e8e93; font-size: 13px; line-height: 1.45; }
  .sheet {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    background: #1e293b;
    border-radius: 16px 16px 0 0;
    padding: 12px 0 28px;
    box-shadow: 0 -8px 32px rgba(0,0,0,.4);
    z-index: 5;
  }
  .sheet-item {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 20px;
    color: #f1f5f9;
    font-size: 16px;
  }
  .sheet-item.highlight {
    background: rgba(34,211,238,.12);
    border-left: 3px solid #22d3ee;
  }
  .sheet-icon { font-size: 22px; width: 28px; text-align: center; }
  .home-icons {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
    padding: 40px 24px;
    min-height: 520px;
    align-content: start;
    position: relative;
    z-index: 2;
  }
  .app-icon { text-align: center; }
  .app-icon .icon {
    width: 60px;
    height: 60px;
    border-radius: 14px;
    margin: 0 auto 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    box-shadow: 0 4px 12px rgba(34,211,238,.3);
  }
  .app-icon .icon img { width: 100%; height: 100%; object-fit: cover; }
  .app-icon span { color: #fff; font-size: 11px; }
  .badge {
    position: absolute;
    top: 56px;
    left: 50%;
    transform: translateX(-50%);
    background: #22d3ee;
    color: #030712;
    font-size: 11px;
    font-weight: 700;
    padding: 4px 10px;
    border-radius: 999px;
    text-transform: uppercase;
    letter-spacing: .06em;
    z-index: 6;
  }
  .placeholder-content {
    flex: 1;
    background: linear-gradient(180deg, #030712 0%, #0f172a 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 24px;
    text-align: center;
  }
  .logo {
    width: 72px;
    height: 72px;
    border-radius: 18px;
    background: linear-gradient(135deg, #06b6d4, #0891b2);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 28px;
    margin-bottom: 16px;
    box-shadow: 0 0 24px rgba(34,211,238,.35);
    overflow: hidden;
  }
  .logo img { width: 100%; height: 100%; object-fit: cover; }
  .placeholder-content h1 { color: #fff; font-size: 22px; margin-bottom: 8px; }
  .placeholder-content p { color: #94a3b8; font-size: 14px; line-height: 1.5; }
</style>
<title>${title}</title>
</head>
<body>
<div class="phone">
${body}
</div>
</body>
</html>`;
}

function gameBg(file, android = false) {
  if (!file) return '';
  const cls = android ? 'game-bg game-bg--android' : 'game-bg';
  return `<div class="${cls}" style="background-image:url('${file}')"></div>`;
}

function iconImg(file) {
  if (file) return `<img src="${file}" alt="${BRAND}" />`;
  return '⛏️';
}

export function buildInstallMocks({ gameScreenIos, gameScreenAndroid, pwaIcon } = {}) {
  const iosBg = gameScreenIos ? gameBg(gameScreenIos) : '';
  const androidBg = gameScreenAndroid ? gameBg(gameScreenAndroid, true) : '';
  const icon = iconImg(pwaIcon);

  const fallbackContent = `
    <div class="placeholder-content">
      <div class="logo">${icon}</div>
      <h1>${BRAND}</h1>
      <p>Granja ASIC · Inicia sesión o crea cuenta</p>
    </div>`;

  return {
    'android-01-open': shell('Android 1', `
      <div class="badge">Paso 1</div>
      <div class="flex-col">
        <div class="status"><span>9:41</span><span>📶 🔋</span></div>
        <div class="chrome-bar">
          <div class="chrome-url"><span class="lock">🔒</span> ${URL}</div>
          <div class="chrome-menu"><span></span><span></span><span></span></div>
        </div>
        ${androidBg || fallbackContent}
      </div>
    `),
    'android-02-menu': shell('Android 2', `
      <div class="badge">Paso 2</div>
      <div class="flex-col">
        <div class="status"><span>9:41</span><span>📶 🔋</span></div>
        <div class="chrome-bar">
          <div class="chrome-url"><span class="lock">🔒</span> ${URL}</div>
          <div class="chrome-menu hl"><span></span><span></span><span></span></div>
        </div>
        ${androidBg}<div class="dim"></div>
        <div class="sheet">
          <div class="sheet-item"><span class="sheet-icon">🔄</span> Actualizar</div>
          <div class="sheet-item"><span class="sheet-icon">📤</span> Compartir</div>
          <div class="sheet-item highlight"><span class="sheet-icon">📲</span> Instalar aplicación</div>
          <div class="sheet-item"><span class="sheet-icon">⭐</span> Añadir a pantalla de inicio</div>
        </div>
      </div>
    `),
    'android-03-confirm': shell('Android 3', `
      <div class="badge">Paso 3</div>
      <div class="flex-col">
        <div class="status"><span>9:41</span><span>📶 🔋</span></div>
        <div class="chrome-bar">
          <div class="chrome-url"><span class="lock">🔒</span> ${URL}</div>
          <div class="chrome-menu"><span></span><span></span><span></span></div>
        </div>
        <div class="placeholder-content">
          <div class="logo">${icon}</div>
          <h1>¿Instalar ${BRAND}?</h1>
          <p style="margin-top:12px;padding:16px;background:#1e293b;border-radius:12px;text-align:left">
            Se añadirá un acceso directo a tu pantalla de inicio.<br/><br/>
            <strong style="color:#22d3ee">Instalar</strong> &nbsp; Cancelar
          </p>
        </div>
      </div>
    `),
    'android-04-home': shell('Android 4', `
      <div class="badge">Paso 4</div>
      <div class="status"><span>9:41</span><span>📶 🔋</span></div>
      <div class="home-icons">
        <div class="app-icon"><div class="icon hl">${icon}</div><span>${BRAND}</span></div>
        <div class="app-icon"><div class="icon" style="background:#334155">📧</div><span>Correo</span></div>
        <div class="app-icon"><div class="icon" style="background:#334155">📷</div><span>Cámara</span></div>
        <div class="app-icon"><div class="icon" style="background:#334155">🌐</div><span>Chrome</span></div>
      </div>
    `),
    'ios-01-menu': shell('iOS 1', `
      <div class="badge">Paso 1</div>
      <div class="flex-col">
        <div class="status"><span>9:41</span><span>📶 🔋</span></div>
        ${iosBg || fallbackContent}
        <div class="ios-chrome">
          <span class="ios-back">‹</span>
          <div class="ios-url"><span>🔒</span> ${URL} <small>⟳</small></div>
          <span class="ios-menu hl">⋯</span>
        </div>
      </div>
    `),
    'ios-02-share': shell('iOS 2', `
      <div class="badge">Paso 2</div>
      <div class="flex-col">
        <div class="status"><span>9:41</span><span>📶 🔋</span></div>
        ${iosBg}<div class="dim"></div>
        <div class="ios-popup">
          <div class="ios-popup-item hl"><span>↗</span> Compartir</div>
          <div class="ios-popup-item"><span>♡</span> Añadir a Favoritos</div>
          <div class="ios-popup-item"><span>🔖</span> Añadir marcador</div>
          <div class="ios-popup-item"><span>➕</span> Nueva pestaña</div>
        </div>
        <div class="ios-chrome">
          <span class="ios-back">‹</span>
          <div class="ios-url"><span>🔒</span> ${URL}</div>
          <span class="ios-menu">⋯</span>
        </div>
      </div>
    `),
    'ios-03-add-home': shell('iOS 3', `
      <div class="badge">Paso 3</div>
      <div class="flex-col">
        <div class="status"><span>9:41</span><span>📶 🔋</span></div>
        ${iosBg}<div class="dim"></div>
        <div class="share-sheet">
          <div class="share-head">${BRAND}<span>${URL}</span></div>
          <div class="share-row"><span>♡</span> Añadir a Favoritos</div>
          <div class="share-row"><span>📝</span> Añadir a Notas</div>
          <div class="share-row hl"><span>➕</span> Añadir a pantalla de inicio</div>
          <div class="share-row"><span>🖨</span> Imprimir</div>
        </div>
      </div>
    `),
    'ios-04-confirm': shell('iOS 4', `
      <div class="badge">Paso 4</div>
      <div class="flex-col">
        <div class="status"><span>9:41</span><span>📶 🔋</span></div>
        <div class="confirm-nav">
          <span>Cancelar</span>
          <strong>Añadir a inicio</strong>
          <span class="add hl">Añadir</span>
        </div>
        <div class="confirm-body">
          <div class="confirm-row">
            <div class="confirm-icon">${icon}</div>
            <div>
              <div class="confirm-name">${BRAND}</div>
              <div class="confirm-url">https://${URL}/</div>
            </div>
          </div>
          <p class="confirm-hint">Se añadirá un icono en tu pantalla de inicio para acceder rápidamente a este sitio web.</p>
        </div>
      </div>
    `),
  };
}

/** @deprecated use buildInstallMocks() */
export const INSTALL_MOCKS = buildInstallMocks();
