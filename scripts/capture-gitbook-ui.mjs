/**
 * Capture UI screenshots for GitBook docs (farm, shop, bank, fusion, marketplace).
 * Requires: dev server on port 5173 with VITE_SKIP_AUTH=true
 *
 * Usage:
 *   npm run dev -- --host 127.0.0.1 --port 5173
 *   node scripts/capture-gitbook-ui.mjs
 */
import { chromium } from 'playwright';
import { mkdir, copyFile } from 'fs/promises';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..');
const OUT_ES = join(ROOT, 'docs/assets/ui');
const OUT_EN = join(ROOT, 'docs/en/assets/ui');
const BASE = process.env.DOCS_CAPTURE_URL ?? 'http://127.0.0.1:5173';

const TABS = [
  { id: 'farm', file: 'tab-farm.png', labelEs: 'Granja', labelEn: 'Farm' },
  { id: 'shop', file: 'tab-shop.png', labelEs: 'Tienda', labelEn: 'Shop' },
  { id: 'bank', file: 'tab-bank.png', labelEs: 'Banco', labelEn: 'Bank' },
  { id: 'fusion', file: 'tab-fusion.png', labelEs: 'Fusión', labelEn: 'Fusion' },
  { id: 'marketplace', file: 'tab-marketplace.png', labelEs: 'Marketplace', labelEn: 'Marketplace' },
];

function buildDevSave() {
  const now = Date.now();
  const mkAsic = (id, type, level) => ({
    id,
    type,
    level,
    status: 'active',
    durability: 92,
    maxDurability: 100,
    energyCost: type.startsWith('Spark') ? 1 : 2,
    production: type.startsWith('Spark') ? 0.51 : 1.2,
    lastClaim: now - 3600_000,
    lastEnergyPaid: now,
    profitMultiplier: 1,
    createdAt: now - 86400_000 * 3,
    boughtAt: now - 86400_000 * 3,
    nextRepairDue: now + 86400_000 * 5,
    totalEarned: 12.5,
  });

  return {
    simulatedDayOffset: 0,
    withdrawalHistory: [],
    devDeposits: [],
    userTransactions: [],
    user: {
      uid: 'dev-docs-screenshot',
      email: 'docs@mcm.local',
      nickname: 'DocFarmer',
      nicknameLower: 'docfarmer',
      balance: 248.75,
      coupons: 6,
      hasRecharged: true,
      welcomeBonusClaimed: true,
      fragments: { 'spark-evo-1': 4, 'spark-evo-2': 2 },
      tutorialAreasSeen: { bank: true, shop: true, farm: true, fusion: true, marketplace: true },
      referralPoints: 2,
      createdAt: now,
      updatedAt: now,
    },
    farm: {
      uid: 'dev-docs-screenshot',
      asics: [
        mkAsic('asic-1', 'Spark-V1', 1),
        mkAsic('asic-2', 'Spark-V2', 2),
        mkAsic('asic-3', 'Andromeda-V0', 1),
      ],
      totalProduction: 2.43,
      totalEnergyCost: 4,
      createdAt: now,
      updatedAt: now,
    },
    marketplaceListings: [],
  };
}

function bootstrapStorageScript(save) {
  return `(() => {
    const save = ${JSON.stringify(save)};
    localStorage.setItem('mcm-dev-save', JSON.stringify(save));
    localStorage.setItem('mcm-language', 'es');
    localStorage.setItem('mcm-language-ready', '1');
    localStorage.setItem('mcm-device-mode', 'tablet');
    localStorage.setItem('mcm-device-mode-ready', '1');
    sessionStorage.setItem('mcm-local-session', '1');
  })();`;
}

async function dismissOverlays(page) {
  for (const sel of [
    'button:has-text("Continuar")',
    'button:has-text("Continue")',
    'button:has-text("Entendido")',
    'button:has-text("Got it")',
    '[aria-label="Cerrar"]',
  ]) {
    const btn = page.locator(sel).first();
    if (await btn.isVisible({ timeout: 500 }).catch(() => false)) {
      await btn.click().catch(() => {});
      await page.waitForTimeout(400);
    }
  }
}

async function captureTab(page, tabId, outPath) {
  const tab = page.locator(`.mcm-tab-nav--horizontal [data-mcm-tutorial-target="tab-${tabId}"]`).first();
  if (await tab.count() === 0) {
    await page.locator(`[data-mcm-tutorial-target="tab-${tabId}"]`).first().click({ force: true });
  } else {
    await tab.click();
  }
  await page.waitForTimeout(900);
  await dismissOverlays(page);
  await page.locator('.mcm-dash-tab-panel').first().waitFor({ state: 'attached', timeout: 15000 });
  const shell = page.locator('.mcm-app-root').first();
  await shell.screenshot({ path: outPath });
}

async function main() {
  await mkdir(OUT_ES, { recursive: true });
  await mkdir(OUT_EN, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    deviceScaleFactor: 1,
    locale: 'es-ES',
  });
  const save = buildDevSave();
  await context.addInitScript(bootstrapStorageScript(save));
  const page = await context.newPage();

  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForTimeout(4000);
  await dismissOverlays(page);
  await page.waitForSelector('[data-mcm-tutorial-target="tab-farm"]', { state: 'attached', timeout: 90_000 });
  await page.waitForTimeout(800);

  for (const tab of TABS) {
    const esPath = join(OUT_ES, tab.file);
    console.log(`Capture ES ${tab.labelEs} → ${esPath}`);
    await captureTab(page, tab.id, esPath);
    await copyFile(esPath, join(OUT_EN, tab.file));
  }

  // Login screen for registration doc
  await context.clearCookies();
  const loginPage = await context.newPage();
  await loginPage.addInitScript(`(() => {
    localStorage.setItem('mcm-language', 'es');
    localStorage.setItem('mcm-language-ready', '1');
    localStorage.setItem('mcm-device-mode', 'tablet');
    localStorage.setItem('mcm-device-mode-ready', '1');
    localStorage.removeItem('mcm-dev-save');
    sessionStorage.removeItem('mcm-local-session');
  })();`);
  await loginPage.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await loginPage.waitForTimeout(5000);
  const loginPath = join(OUT_ES, 'screen-login.png');
  if (await loginPage.locator('input[type="email"], form').count()) {
    await loginPage.locator('.mcm-app-root').first().screenshot({ path: loginPath });
    await copyFile(loginPath, join(OUT_EN, 'screen-login.png'));
    console.log(`Capture login → ${loginPath}`);
  }
  await loginPage.close();

  await browser.close();
  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
