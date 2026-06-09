/**
 * Generate PWA install guide screenshots for player manual.
 * Usage: node scripts/capture-install-guide.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { INSTALL_MOCKS } from './install-guide-templates.mjs';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'public/docs/gitbook/install');

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  for (const [name, html] of Object.entries(INSTALL_MOCKS)) {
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

  // Optional: capture live mobile login from production
  const prodUrl = process.env.DOCS_CAPTURE_URL ?? 'https://criptomachine.com';
  for (const [deviceName, device] of [
    ['mobile-login-android', 'Pixel 7'],
    ['mobile-login-ios', 'iPhone 14'],
  ]) {
    try {
      const context = await browser.newContext({
        ...chromium.devices[device],
        locale: 'es-ES',
      });
      const page = await context.newPage();
      await page.goto(prodUrl, { waitUntil: 'networkidle', timeout: 60_000 });
      await page.waitForTimeout(3000);
      const pngPath = join(OUT, `${deviceName}.png`);
      await page.screenshot({ path: pngPath, fullPage: false });
      console.log(`→ ${pngPath} (${device})`);
      await context.close();
    } catch (err) {
      console.warn(`Skip ${deviceName}:`, err.message);
    }
  }

  await browser.close();
  console.log('Install guide screenshots ready in public/docs/gitbook/install/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
