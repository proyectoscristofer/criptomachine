/** HTML mockups for PWA install guide screenshots (Android Chrome + iOS Safari). */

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
  .status {
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 20px;
    font-size: 14px;
    font-weight: 600;
    color: #fff;
  }
  .chrome-bar {
    background: #1f2937;
    padding: 8px 10px;
    display: flex;
    align-items: center;
    gap: 8px;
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
  .safari-bar {
    background: #1c1c1e;
    padding: 6px 12px 10px;
    text-align: center;
    font-size: 13px;
    color: #fff;
    border-bottom: 1px solid #333;
  }
  .safari-url { color: #8e8e93; font-size: 12px; margin-top: 2px; }
  .content {
    flex: 1;
    background: linear-gradient(180deg, #030712 0%, #0f172a 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 24px;
    text-align: center;
    min-height: 520px;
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
  }
  .content h1 { color: #fff; font-size: 22px; margin-bottom: 8px; }
  .content p { color: #94a3b8; font-size: 14px; line-height: 1.5; }
  .sheet {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    background: #1e293b;
    border-radius: 16px 16px 0 0;
    padding: 12px 0 28px;
    box-shadow: 0 -8px 32px rgba(0,0,0,.4);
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
  .safari-toolbar {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 52px;
    background: #1c1c1e;
    border-top: 1px solid #333;
    display: flex;
    align-items: center;
    justify-content: space-around;
    color: #0a84ff;
    font-size: 22px;
  }
  .safari-share-ring {
    position: absolute;
    bottom: 58px;
    left: 50%;
    transform: translateX(-50%);
    width: 56px;
    height: 56px;
    border: 3px solid #22d3ee;
    border-radius: 50%;
    box-shadow: 0 0 0 4px rgba(34,211,238,.25);
  }
  .ios-sheet {
    position: absolute;
    bottom: 52px;
    left: 0;
    right: 0;
    background: #2c2c2e;
    border-radius: 14px 14px 0 0;
    padding: 16px;
    max-height: 340px;
  }
  .ios-sheet h3 { color: #fff; text-align: center; font-size: 13px; margin-bottom: 12px; font-weight: 600; }
  .ios-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    background: #3a3a3c;
    border-radius: 12px;
    color: #fff;
    font-size: 16px;
    margin-bottom: 8px;
  }
  .ios-row.highlight { outline: 2px solid #22d3ee; }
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
    z-index: 5;
  }
  .home-icons {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
    padding: 40px 24px;
    min-height: 520px;
    align-content: start;
  }
  .app-icon { text-align: center; }
  .app-icon .icon {
    width: 60px;
    height: 60px;
    border-radius: 14px;
    background: linear-gradient(135deg, #06b6d4, #0891b2);
    margin: 0 auto 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    box-shadow: 0 4px 12px rgba(34,211,238,.3);
  }
  .app-icon span { color: #fff; font-size: 11px; }
  .flex-col { display: flex; flex-direction: column; height: 100%; }
  .arrow {
    position: absolute;
    color: #22d3ee;
    font-size: 28px;
    font-weight: bold;
    z-index: 6;
    text-shadow: 0 2px 8px rgba(0,0,0,.8);
  }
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

export const INSTALL_MOCKS = {
  'android-01-open': shell('Android 1', `
    <div class="badge">Paso 1</div>
    <div class="flex-col">
      <div class="status"><span>9:41</span><span>📶 🔋</span></div>
      <div class="chrome-bar">
        <div class="chrome-url"><span class="lock">🔒</span> ${URL}</div>
        <div class="chrome-menu"><span></span><span></span><span></span></div>
      </div>
      <div class="content">
        <div class="logo">⛏️</div>
        <h1>${BRAND}</h1>
        <p>Granja ASIC · Inicia sesión o crea cuenta</p>
      </div>
    </div>
  `),
  'android-02-menu': shell('Android 2', `
    <div class="badge">Paso 2</div>
    <div class="flex-col">
      <div class="status"><span>9:41</span><span>📶 🔋</span></div>
      <div class="chrome-bar">
        <div class="chrome-url"><span class="lock">🔒</span> ${URL}</div>
        <div class="chrome-menu" style="outline:2px solid #22d3ee;border-radius:6px"><span></span><span></span><span></span></div>
      </div>
      <div class="content" style="opacity:.35;min-height:280px"></div>
      <div class="sheet">
        <div class="sheet-item"><span class="sheet-icon">🔄</span> Actualizar</div>
        <div class="sheet-item"><span class="sheet-icon">📤</span> Compartir</div>
        <div class="sheet-item highlight"><span class="sheet-icon">📲</span> Instalar aplicación</div>
        <div class="sheet-item"><span class="sheet-icon">⭐</span> Añadir a pantalla de inicio</div>
      </div>
    </div>
    <span class="arrow" style="top:52px;right:18px">↓</span>
  `),
  'android-03-confirm': shell('Android 3', `
    <div class="badge">Paso 3</div>
    <div class="flex-col">
      <div class="status"><span>9:41</span><span>📶 🔋</span></div>
      <div class="chrome-bar">
        <div class="chrome-url"><span class="lock">🔒</span> ${URL}</div>
        <div class="chrome-menu"><span></span><span></span><span></span></div>
      </div>
      <div class="content">
        <div class="logo">⛏️</div>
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
      <div class="app-icon"><div class="icon" style="outline:3px solid #22d3ee">⛏️</div><span>${BRAND}</span></div>
      <div class="app-icon"><div class="icon" style="background:#334155">📧</div><span>Correo</span></div>
      <div class="app-icon"><div class="icon" style="background:#334155">📷</div><span>Cámara</span></div>
      <div class="app-icon"><div class="icon" style="background:#334155">🌐</div><span>Chrome</span></div>
    </div>
  `),
  'ios-01-open': shell('iOS 1', `
    <div class="badge">Paso 1</div>
    <div class="flex-col">
      <div class="status"><span>9:41</span><span>📶 🔋</span></div>
      <div class="safari-bar">Safari<div class="safari-url">${URL}</div></div>
      <div class="content">
        <div class="logo">⛏️</div>
        <h1>${BRAND}</h1>
        <p>Granja ASIC · Inicia sesión o crea cuenta</p>
      </div>
      <div class="safari-toolbar"><span>←</span><span>→</span><span>□</span><span>📖</span><span>↑</span></div>
    </div>
  `),
  'ios-02-share': shell('iOS 2', `
    <div class="badge">Paso 2</div>
    <div class="flex-col">
      <div class="status"><span>9:41</span><span>📶 🔋</span></div>
      <div class="safari-bar">Safari<div class="safari-url">${URL}</div></div>
      <div class="content" style="opacity:.3;min-height:320px"></div>
      <div class="safari-share-ring"></div>
      <div class="safari-toolbar"><span>←</span><span>→</span><span>□</span><span>📖</span><span style="color:#22d3ee">↑</span></div>
    </div>
    <span class="arrow" style="bottom:64px;left:50%;transform:translateX(-50%)">↑</span>
  `),
  'ios-03-add-home': shell('iOS 3', `
    <div class="badge">Paso 3</div>
    <div class="flex-col">
      <div class="status"><span>9:41</span><span>📶 🔋</span></div>
      <div class="safari-bar">Safari<div class="safari-url">${URL}</div></div>
      <div class="content" style="opacity:.25;min-height:200px"></div>
      <div class="ios-sheet">
        <h3>Compartir</h3>
        <div class="ios-row"><span>📋</span> Copiar</div>
        <div class="ios-row highlight"><span>➕</span> Añadir a pantalla de inicio</div>
        <div class="ios-row"><span>🔖</span> Añadir marcador</div>
      </div>
      <div class="safari-toolbar"><span>←</span><span>→</span><span>□</span><span>📖</span><span>↑</span></div>
    </div>
  `),
  'ios-04-confirm': shell('iOS 4', `
    <div class="badge">Paso 4</div>
    <div class="flex-col">
      <div class="status"><span>9:41</span><span>📶 🔋</span></div>
      <div style="background:#1c1c1e;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;color:#0a84ff;font-size:17px">
        <span>Cancelar</span>
        <span style="color:#fff;font-weight:600">Añadir a inicio</span>
        <span style="font-weight:600">Añadir</span>
      </div>
      <div class="content">
        <div class="logo">⛏️</div>
        <h1>${BRAND}</h1>
        <p style="margin-top:16px;color:#64748b">Nombre del icono</p>
        <p style="color:#fff;font-size:18px;margin-top:4px">${BRAND}</p>
      </div>
    </div>
    <span class="arrow" style="top:56px;right:20px">← Añadir</span>
  `),
  'ios-05-home': shell('iOS 5', `
    <div class="badge">Paso 5</div>
    <div class="status"><span>9:41</span><span>📶 🔋</span></div>
    <div class="home-icons">
      <div class="app-icon"><div class="icon" style="outline:3px solid #22d3ee">⛏️</div><span>${BRAND}</span></div>
      <div class="app-icon"><div class="icon" style="background:#334155">💬</div><span>Mensajes</span></div>
      <div class="app-icon"><div class="icon" style="background:#334155">📞</div><span>Teléfono</span></div>
      <div class="app-icon"><div class="icon" style="background:#334155">⚙️</div><span>Ajustes</span></div>
    </div>
  `),
};
