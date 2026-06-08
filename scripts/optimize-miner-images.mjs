/**
 * Optimiza sprites de miners en public/machines, public/box y public/fragments.
 * Mantiene rutas y nombres PNG. Uso: node scripts/optimize-miner-images.mjs
 */
import { existsSync, readdirSync, renameSync, statSync, unlinkSync } from 'fs';
import { dirname, join, relative } from 'path';
import { fileURLToPath } from 'url';
import { tmpdir } from 'os';
import { randomBytes } from 'crypto';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const TARGETS = [
  { dir: join(root, 'public', 'machines'), maxWidth: 640, group: (rel) => rel.split(/[/\\]/)[1] ?? 'machines' },
  { dir: join(root, 'public', 'box', 'fondos'), maxWidth: 900, group: () => 'box-fondos' },
  { dir: join(root, 'public', 'box', 'icons'), maxHeight: 400, group: () => 'box-icons' },
  { dir: join(root, 'public', 'fragments'), maxWidth: 560, group: () => 'fragments' },
];

function walkPng(dir, files = []) {
  if (!existsSync(dir)) return files;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkPng(full, files);
    else if (/\.png$/i.test(entry.name)) files.push(full);
  }
  return files;
}

function tmpPath() {
  return join(tmpdir(), `mcm-opt-${randomBytes(8).toString('hex')}.png`);
}

async function renderVariant(sharp, file, resizeOpts, needsResize, pngOpts) {
  const out = tmpPath();
  let pipeline = sharp(file);
  if (needsResize) pipeline = pipeline.resize(resizeOpts);
  await pipeline.png(pngOpts).toFile(out);
  return { out, size: statSync(out).size };
}

async function optimizeOne(sharp, file, opts) {
  const before = statSync(file).size;
  const meta = await sharp(file).metadata();
  const needsResize =
    (opts.maxWidth != null && meta.width > opts.maxWidth) ||
    (opts.maxHeight != null && meta.height > opts.maxHeight);

  const resizeOpts = {
    fit: 'inside',
    withoutEnlargement: true,
    ...(opts.maxWidth != null ? { width: opts.maxWidth } : {}),
    ...(opts.maxHeight != null ? { height: opts.maxHeight } : {}),
  };

  const candidates = [];
  const variants = [
    { compressionLevel: 9, palette: true, quality: 82, effort: 10 },
    { compressionLevel: 9, adaptiveFiltering: true },
  ];

  for (const pngOpts of variants) {
    try {
      candidates.push(await renderVariant(sharp, file, resizeOpts, needsResize, pngOpts));
    } catch {
      // palette mode can fail on some PNGs; skip variant
    }
  }

  if (candidates.length === 0) {
    return { before, after: before, applied: 'error', needsResize };
  }

  candidates.sort((a, b) => a.size - b.size);
  const best = candidates[0];
  let after = before;

  if (best.size < before) {
    renameSync(best.out, file);
    after = best.size;
    for (let i = 1; i < candidates.length; i++) unlinkSync(candidates[i].out);
  } else {
    for (const c of candidates) unlinkSync(c.out);
  }

  return { before, after, applied: after < before ? 'optimized' : 'skipped', needsResize };
}

async function main() {
  const sharp = (await import('sharp')).default;
  const groups = new Map();
  let totalBefore = 0;
  let totalAfter = 0;
  let optimized = 0;
  let skipped = 0;
  let errors = 0;
  const errorFiles = [];

  for (const target of TARGETS) {
    const files = walkPng(target.dir);
    for (const file of files) {
      const rel = relative(join(root, 'public'), file);
      const group = target.group(rel);
      let result;
      try {
        result = await optimizeOne(sharp, file, target);
      } catch (err) {
        errors += 1;
        errorFiles.push(`${rel}: ${err.message}`);
        result = { before: statSync(file).size, after: statSync(file).size, applied: 'error' };
      }

      totalBefore += result.before;
      totalAfter += result.after;

      if (!groups.has(group)) groups.set(group, { before: 0, after: 0, count: 0, optimized: 0 });
      const g = groups.get(group);
      g.before += result.before;
      g.after += result.after;
      g.count += 1;
      if (result.after < result.before) {
        g.optimized += 1;
        optimized += 1;
      } else if (result.applied !== 'error') {
        skipped += 1;
      }
    }
  }

  console.log('\n=== Miner image optimization ===\n');
  for (const [name, g] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const saved = g.before - g.after;
    const pct = g.before ? ((saved / g.before) * 100).toFixed(1) : '0.0';
    console.log(
      `${name}: ${g.optimized}/${g.count} files | ${(g.before / 1024).toFixed(0)} KB → ${(g.after / 1024).toFixed(0)} KB (−${pct}%)`
    );
  }

  const totalSaved = totalBefore - totalAfter;
  const totalPct = totalBefore ? ((totalSaved / totalBefore) * 100).toFixed(1) : '0.0';
  console.log(
    `\nTotal: ${optimized} optimized, ${skipped} skipped, ${errors} errors | ${(totalBefore / 1024 / 1024).toFixed(2)} MB → ${(totalAfter / 1024 / 1024).toFixed(2)} MB (−${totalPct}%, saved ${(totalSaved / 1024 / 1024).toFixed(2)} MB)`
  );
  if (errorFiles.length) {
    console.log('\nErrors:');
    for (const line of errorFiles) console.log(`  ${line}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
