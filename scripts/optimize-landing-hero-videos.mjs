/**
 * Optimiza videos 360° del hero de la landing para carga web rápida.
 * Origen por defecto: Desktop/META CRYPTO MACHINE/maquinas/360
 * Uso: node scripts/optimize-landing-hero-videos.mjs
 */
import { copyFileSync, existsSync, mkdirSync, statSync, unlinkSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ffmpeg = ffmpegInstaller.path;
const outDir = join(root, 'public', 'landing', 'hero');
const defaultSourceDir = join(
  process.env.USERPROFILE || process.env.HOME || '',
  'Desktop',
  'META CRYPTO MACHINE',
  'maquinas',
  '360'
);
const sourceDir = process.env.LANDING_HERO_SOURCE?.trim() || defaultSourceDir;

function run(args) {
  const result = spawnSync(ffmpeg, args, { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout);
    throw new Error(`ffmpeg falló: ${args.join(' ')}`);
  }
}

function fmt(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function listSources() {
  if (!existsSync(sourceDir)) {
    throw new Error(`No existe la carpeta origen: ${sourceDir}`);
  }
  const files = [];
  for (let i = 1; i <= 24; i++) {
    const name = `${i}.mp4`;
    const path = join(sourceDir, name);
    if (existsSync(path)) files.push({ index: i, path, name });
  }
  if (!files.length) {
    throw new Error(`No hay .mp4 numerados en ${sourceDir}`);
  }
  return files;
}

function optimizeOne(input, output) {
  const before = statSync(input).size;
  const temp = `${output}.tmp.mp4`;

  run([
    '-y',
    '-i',
    input,
    '-an',
    '-vf',
    'scale=1280:720:force_original_aspect_ratio=increase:flags=lanczos,crop=1280:720,setsar=1,fps=24',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '28',
    '-profile:v',
    'main',
    '-level',
    '4.0',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    temp,
  ]);

  try {
    if (existsSync(output)) unlinkSync(output);
    copyFileSync(temp, output);
    unlinkSync(temp);
  } catch {
    copyFileSync(temp, output);
    unlinkSync(temp);
  }

  const after = statSync(output).size;
  console.log(`  ${fmt(before)} → ${fmt(after)} (${Math.round((1 - after / before) * 100)}% menos)`);
  return after;
}

async function writePoster(firstOutput) {
  const poster = join(outDir, 'poster.jpg');
  run(['-y', '-ss', '0.2', '-i', firstOutput, '-vframes', '1', '-q:v', '4', poster]);
  try {
    const sharp = (await import('sharp')).default;
    const before = statSync(poster).size;
    const buffer = await sharp(poster)
      .resize({ width: 1280, withoutEnlargement: true })
      .jpeg({ quality: 72, mozjpeg: true })
      .toBuffer();
    writeFileSync(poster, buffer);
    console.log(`Poster: ${fmt(before)} → ${fmt(buffer.length)}`);
  } catch {
    console.log('Poster generado (sin recompresión sharp)');
  }
}

async function main() {
  mkdirSync(outDir, { recursive: true });
  const sources = listSources();
  console.log(`Origen: ${sourceDir}`);
  console.log(`Destino: public/landing/hero/\n`);

  let totalBefore = 0;
  let totalAfter = 0;
  const manifest = [];

  for (const { index, path, name } of sources) {
    console.log(`${name}`);
    totalBefore += statSync(path).size;
    const output = join(outDir, name);
    totalAfter += optimizeOne(path, output);
    manifest.push(`/landing/hero/${name}`);
  }

  await writePoster(join(outDir, '1.mp4'));

  const configPath = join(root, 'src', 'config', 'landingHeroVideos.ts');
  const config = `/** Generado por scripts/optimize-landing-hero-videos.mjs — no editar a mano */
export const LANDING_HERO_POSTER = '/landing/hero/poster.jpg';

export const LANDING_HERO_VIDEOS = ${JSON.stringify(manifest, null, 2)} as const;
`;
  writeFileSync(configPath, config, 'utf8');

  console.log(`\nTotal: ${fmt(totalBefore)} → ${fmt(totalAfter)}`);
  console.log(`Manifest: src/config/landingHeroVideos.ts (${manifest.length} videos)`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
