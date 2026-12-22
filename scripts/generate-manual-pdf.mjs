import { chromium } from 'playwright';
import path from 'node:path';

// Genera el PDF COMPLETO del manual del jugador.
// Recorre todas las secciones del manual (desde el SUMMARY) y concatena
// cada página en un solo PDF.
// Uso: node scripts/generate-manual-pdf.mjs [url] [output]
//   url    (opcional) URL de la página del manual. Default http://localhost:5199/game/manual
//   output (opcional) Ruta del PDF. Default Manual-Cripto-Machine.pdf

const baseUrl = process.argv[2] || 'http://localhost:5199/game/manual';
const output = process.argv[3] || path.resolve(process.cwd(), 'Manual-Cripto-Machine.pdf');

async function main() {
    const browser = await chromium.launch();
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
      deviceScaleFactor: 1,
    });

    await page.goto(baseUrl, { waitUntil: 'networkidle' });

    // Omitir gates (idioma/dispositivo) si aparecen
    for (let i = 0; i < 5; i++) {
      const cont = page.locator('button', { hasText: 'Continuar' }).first();
      if (await cont.count()) {
        await cont.click();
        await page.waitForTimeout(1200);
      }
      const sel = page.locator('select, .mcm-manual-prose, .mcm-manual-page-main');
      if (await sel.count()) break;
      await page.waitForTimeout(500);
    }

    await page.waitForSelector('.mcm-manual-page-main, .mcm-manual-prose', { timeout: 15000 });

    // Navegar por secciones usando los botones del sidebar (.mcm-manual-nav-item)
    const navButtons = await page.locator('.mcm-manual-page-sidebar .mcm-manual-nav-item').all();

    if (navButtons.length === 0) {
      throw new Error('No se encontraron secciones del manual en el sidebar');
    }

    // Obtener los títulos de las secciones desde los botones del sidebar
    const labels = await Promise.all(
      navButtons.map(async (b) => (await b.innerText()).trim())
    );
    const valid = labels.filter(Boolean);
    console.log(`Secciones detectadas: ${valid.length}`);

    const sections = [];
    for (let i = 0; i < navButtons.length; i++) {
      const label = labels[i];
      await navButtons[i].click();
      await page.waitForTimeout(800);

      // Extraer el HTML interno de la sección (texto real, no imagen)
      const mainEl = page.locator('.mcm-manual-page-main .mcm-manual-prose');
      if (await mainEl.count()) {
        const html = await mainEl.first().innerHTML();
        sections.push({ label, html });
      }
      console.log(`  [${i + 1}/${navButtons.length}] ${label}`);
    }

    // Construir un documento HTML con todo el contenido (texto seleccionable)
    await page.emulateMedia({ media: 'print' });
    await page.setContent(htmlFromSections(sections), { waitUntil: 'load' });
    // Esperar a que las imágenes internas carguen
    await page.waitForTimeout(2500);

    await page.pdf({
      path: output,
      format: 'A4',
      margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<div style="font-size:8px; color:#94a3b8; padding-left:16mm; width:100%;">Cripto Machine · Manual del jugador</div>',
      footerTemplate:
        '<div style="font-size:8px; color:#94a3b8; width:100%; text-align:center;">Página <span class="pageNumber"></span> de <span class="totalPages"></span></div>',
    });

    await browser.close();
    console.log(`PDF generado: ${output}`);
}

    function htmlFromSections(sections) {
    const parts = sections
      .map(
        (s, i) => `<section>
          <h1 style="font-size:20px;color:#0e7490;border-bottom:2px solid #0e7490;padding-bottom:8px;margin:28px 0 16px;">${i + 1}. ${s.label}</h1>
          ${s.html}
        </section>`
      )
      .join('');
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      * { box-sizing: border-box; }
      body { font-family: -apple-system, "Segoe UI", Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; line-height: 1.6; font-size: 13px; }
      section { page-break-after: always; }
      section:last-child { page-break-after: auto; }
      img { max-width: 100%; height: auto; }
      h1 { font-size: 20px; }
      h2 { font-size: 17px; margin-top: 1.4em; color: #155e75; }
      h3 { font-size: 15px; margin-top: 1.2em; color: #155e75; }
      table { border-collapse: collapse; width: 100%; margin: 12px 0; font-size: 12px; }
      th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
      th { background: #e0f2fe; }
      code { background: #f1f5f9; padding: 1px 4px; border-radius: 4px; font-family: "SFMono-Regular", Consolas, monospace; }
      pre { background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px; border-radius: 6px; overflow-x: auto; }
      blockquote { border-left: 3px solid #22d3ee; margin: 12px 0; padding: 4px 12px; background: #f0fdff; color: #334155; }
      a { color: #0e7490; }
    </style></head><body>${parts}</body></html>`;
    }

main().catch((err) => {
    console.error('Error generando PDF:', err);
    process.exit(1);
});