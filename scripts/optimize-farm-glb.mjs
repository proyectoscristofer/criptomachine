/**
 * Optimiza GLB de la granja 3D y genera variantes low / medium / high.
 * Uso: npm run optimize:farm-glb
 *      npm run optimize:farm-glb -- --inspect public/farm/3d/base.glb
 *
 * Fuentes en public/farm/3d/_originals/ (copia automática la primera vez).
 */
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  unlinkSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const glbDir = join(root, 'public', 'farm', '3d');
const backupDir = join(glbDir, '_originals');
const cli = join(root, 'node_modules', '@gltf-transform', 'cli', 'bin', 'cli.js');

const DETAIL_TIERS = ['low', 'medium', 'high'];

const ROOM_TIER_PRESETS = {
  low: { simplifyRatio: 0.05, simplifyError: 0.002, textureSize: 512 },
  medium: { simplifyRatio: 0.15, simplifyError: 0.001, textureSize: 1024 },
  high: { simplifyRatio: 0.35, simplifyError: 0.0004, textureSize: 2048 },
};

const RACK_TIER_PRESETS = {
  low: { simplifyRatio: 0.04, simplifyError: 0.002, textureSize: 256 },
  medium: { simplifyRatio: 0.12, simplifyError: 0.001, textureSize: 512 },
  high: { simplifyRatio: 0.25, simplifyError: 0.0004, textureSize: 1024 },
};

function mb(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function runNode(args) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    stdio: 'inherit',
    cwd: root,
  });
  if (result.status !== 0) {
    throw new Error(`gltf-transform failed: ${args.join(' ')}`);
  }
}

function isAlreadyOptimized(filePath) {
  const head = readFileSync(filePath).subarray(0, Math.min(8192, statSync(filePath).size));
  const text = head.toString('utf8');
  return text.includes('EXT_meshopt_compression') || text.includes('gltf-transform');
}

function tierPreset(sourceName, tier) {
  const presets = sourceName === 'base.glb' ? ROOM_TIER_PRESETS : RACK_TIER_PRESETS;
  return presets[tier];
}

function outputName(sourceName, tier) {
  if (tier === 'medium') return sourceName;
  return sourceName.replace(/\.glb$/i, `-${tier}.glb`);
}

function ensureOriginal(sourceName) {
  const backupPath = join(backupDir, sourceName);
  if (existsSync(backupPath)) return backupPath;

  const currentPath = join(glbDir, sourceName);
  if (!existsSync(currentPath)) return null;

  if (!existsSync(backupDir)) mkdirSync(backupDir, { recursive: true });
  copyFileSync(currentPath, backupPath);
  if (!existsSync(join(backupDir, sourceName))) return null;
  console.log(`  backup → _originals/${sourceName}`);
  return backupPath;
}

function listSourceFiles() {
  if (!existsSync(backupDir)) return [];
  return readdirSync(backupDir).filter((name) => name.endsWith('.glb') && !name.includes('-low') && !name.includes('-high'));
}

function optimizeTier(sourceName, tier, { quiet = false, force = false } = {}) {
  const sourcePath = ensureOriginal(sourceName);
  if (!sourcePath) return null;

  const outName = outputName(sourceName, tier);
  const outPath = join(glbDir, outName);
  const tempOut = join(glbDir, `_opt-${outName}`);

  if (existsSync(outPath) && isAlreadyOptimized(outPath) && !force) {
    if (!quiet) console.log(`skip ${outName} (ya optimizado)`);
    return null;
  }

  const preset = tierPreset(sourceName, tier);
  if (!quiet) {
    console.log(
      `\n→ ${outName} ← ${sourceName} [${tier}] simplify ${Math.round(preset.simplifyRatio * 100)}% · tex ${preset.textureSize}px`
    );
  }

  if (existsSync(tempOut)) unlinkSync(tempOut);

  runNode([
    'optimize',
    sourcePath,
    tempOut,
    '--texture-compress',
    'webp',
    '--texture-size',
    String(preset.textureSize),
    '--compress',
    'meshopt',
    '--simplify',
    'true',
    '--simplify-ratio',
    String(preset.simplifyRatio),
    '--simplify-error',
    String(preset.simplifyError),
  ]);

  const after = statSync(tempOut).size;
  if (existsSync(outPath)) unlinkSync(outPath);
  copyFileSync(tempOut, outPath);
  unlinkSync(tempOut);

  if (!quiet) console.log(`  ✓ ${outName} (${mb(after)})`);
  return { outName, bytes: after };
}

function inspectTarget(targetArg) {
  const rel = targetArg.replace(/^public[/\\]/, '');
  const path = join(root, rel.startsWith('public') ? rel : join('public', 'farm', '3d', rel));
  runNode(['inspect', path]);
}

const args = process.argv.slice(2);
if (args[0] === '--inspect') {
  inspectTarget(args[1] ?? 'public/farm/3d/base.glb');
  process.exit(0);
}

const dryRun = args.includes('--dry-run');
const quiet = args.includes('--quiet');
const force = args.includes('--force');
const only = args.find((a) => a.endsWith('.glb') && !a.includes('-low') && !a.includes('-high'));

if (!quiet) console.log('Generando variantes GLB (low / medium / high) en public/farm/3d/ …');

const sources = only ? [only.replace(/-(low|high)\.glb$/i, '.glb')] : listSourceFiles();

if (sources.length === 0) {
  for (const candidate of ['base.glb', 'rack-andromeda.glb', 'rack-nebula-v4.glb']) {
    if (ensureOriginal(candidate)) sources.push(candidate);
  }
}

if (dryRun) {
  for (const source of sources) {
    for (const tier of DETAIL_TIERS) {
      console.log(`would build ${outputName(source, tier)} from ${source} (${tier})`);
    }
  }
  process.exit(0);
}

const results = [];
for (const source of sources) {
  for (const tier of DETAIL_TIERS) {
    const result = optimizeTier(source, tier, { quiet, force });
    if (result) results.push(result);
  }
}

if (results.length === 0) {
  if (!quiet) console.log('\nNada que generar (variantes ya presentes; usa --force para regenerar).');
} else if (!quiet) {
  const total = results.reduce((s, r) => s + r.bytes, 0);
  console.log(`\nGenerados ${results.length} archivo(s) · total ${mb(total)}`);
}
