/**
 * Optimiza «video inicio .mp4» (raíz del repo) para el hero de la landing.
 * Uso: node scripts/optimize-landing-hero-inicio.mjs
 */
import { copyFileSync, existsSync, mkdirSync, statSync, unlinkSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ffmpeg = ffmpegInstaller.path;
const outDir = join(root, 'public', 'landing', 'hero');
const source = join(root, 'video inicio .mp4');
const output = join(outDir, 'hero.mp4');
const poster = join(outDir, 'poster.jpg');

function run(args) {
  const result = spawnSync(ffmpeg, args, { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout);
    throw new Error(`ffmpeg falló: ${args.join(' ')}`);
  }
}

function fmt(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function main() {
  if (!existsSync(source)) {
    throw new Error(`Falta el archivo origen: ${source}`);
  }

  mkdirSync(outDir, { recursive: true });
  const before = statSync(source).size;
  const temp = `${output}.tmp.mp4`;

  console.log(`Origen: ${source} (${fmt(before)})`);

  run([
    '-y',
    '-i',
    source,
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

  if (existsSync(output)) unlinkSync(output);
  copyFileSync(temp, output);
  unlinkSync(temp);

  const after = statSync(output).size;
  console.log(`Video: ${fmt(after)} (${Math.round((1 - after / before) * 100)}% menos)`);

  run(['-y', '-ss', '0.5', '-i', output, '-vframes', '1', '-q:v', '4', poster]);

  try {
    const sharp = (await import('sharp')).default;
    const buffer = await sharp(poster)
      .resize({ width: 1280, withoutEnlargement: true })
      .jpeg({ quality: 72, mozjpeg: true })
      .toBuffer();
    writeFileSync(poster, buffer);
    console.log(`Poster: ${fmt(buffer.length)}`);
  } catch {
    console.log('Poster generado (sin sharp)');
  }

  const configPath = join(root, 'src', 'config', 'landingHeroVideos.ts');
  writeFileSync(
    configPath,
    `/** Hero landing — video optimizado desde «video inicio .mp4» (scripts/optimize-landing-hero-inicio.mjs) */
export const LANDING_HERO_POSTER = '/landing/hero/poster.jpg';

export const LANDING_HERO_VIDEOS = ['/landing/hero/hero.mp4'] as const;
`,
    'utf8'
  );

  console.log('Listo: public/landing/hero/hero.mp4 + poster.jpg');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
