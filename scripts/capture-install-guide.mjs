/**
 * Generate PWA install guide screenshots using live game captures + HTML mockups.
 * Usage: npm run docs:capture-install
 * Env: DOCS_CAPTURE_URL (default https://criptomachine.com)
 */
import { chromium, devices } from 'playwright';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { buildInstallMocks } from './install-guide-templates.mjs';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'public/docs/gitbook/install');
const prodUrl = process.env.DOCS_CAPTURE_URL ?? 'https://criptomachine.com';

async function captureGameScreens(browser) {
  const assets = {
    gameScreenIos: null,
    gameScreenAndroid: null,
    pwaIcon: null,
  };

  for (const [key, deviceName, filename] of [
    ['gameScreenIos', 'iPhone 15', '_game-screen-ios.png'],
    ['gameScreenAndroid', 'Pixel 7', '_game-screen-android.png'],
  ]) {
    try {
      const context = await browser.newContext({
        ...devices[deviceName],
        locale: 'es-ES',
      });
      const page = await context.newPage();
      await page.goto(prodUrl, { waitUntil: 'networkidle', timeout: 90_000 });
      await page.waitForTimeout(4000);
      const pngPath = join(OUT, filename);
      await page.screenshot({ path: pngPath, fullPage: false });
      assets[key] = filename;
      console.log(`→ captured ${filename} (${deviceName})`);
      await context.close();
    } catch (err) {
      console.warn(`Skip ${filename}:`, err.message);
    }
  }

  try {
    const page = await browser.newPage();
    const iconUrl = `${prodUrl.replace(/\/$/, '')}/icons/pwa-192.png`;
    const res = await page.goto(iconUrl, { waitUntil: 'load', timeout: 30_000 });
    if (res?.ok()) {
      const buf = await page.screenshot({ type: 'png' });
      const iconPath = join(OUT, '_pwa-icon.png');
      await writeFile(iconPath, buf);
      assets.pwaIcon = '_pwa-icon.png';
      console.log('→ captured _pwa-icon.png');
    }
    await page.close();
  } catch (err) {
    console.warn('Skip PWA icon:', err.message);
  }

  return assets;
}

async function renderMocks(browser, mocks) {
  for (const [name, html] of Object.entries(mocks)) {
    const htmlPath = join(OUT, `${name}.html`);
    const pngPath = join(OUT, `${name}.png`);
    await writeFile(htmlPath, html, 'utf8');

    const page = await browser.newPage({
      viewport: { width: 430, height: 900 },
      deviceScaleFactor: 2,
    });
    await page.goto(`file:///${htmlPath.replace(/\\/g, '/')}`, { waitUntil: 'load' });
    await page.locator('.phone').screenshot({ path: pngPath });
    await page.close();
    console.log(`→ ${pngPath}`);
  }
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  console.log(`Capturing game screens from ${prodUrl}…`);
  const assets = await captureGameScreens(browser);
  const mocks = buildInstallMocks(assets);

  console.log('Rendering install guide mockups…');
  await renderMocks(browser, mocks);

  await browser.close();
  console.log('Install guide screenshots ready in public/docs/gitbook/install/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
