/**
 * Optimiza el video de intro del juego para carga web rápida.
 * Uso: node scripts/optimize-game-intro.mjs
 */
import {
  copyFileSync,
  existsSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ffmpeg = ffmpegInstaller.path;
const introDir = join(root, 'public', 'intro');
const output = join(introDir, 'game-intro.mp4');
const poster = join(introDir, 'game-intro-poster.jpg');
const temp = join(introDir, 'game-intro.tmp.mp4');

const sources = [
  join(root, 'INTRO2.mp4'),
  join(introDir, 'game-intro.mp4'),
];

function pickSource() {
  for (const path of sources) {
    if (existsSync(path)) return path;
  }
  throw new Error('No se encontró INTRO2.mp4 ni public/intro/game-intro.mp4');
}

function run(args) {
  const result = spawnSync(ffmpeg, args, { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout);
    throw new Error(`ffmpeg falló: ${args.join(' ')}`);
  }
}

function fmt(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function replaceFile(from, to) {
  try {
    if (existsSync(to)) unlinkSync(to);
    copyFileSync(from, to);
    unlinkSync(from);
  } catch {
    copyFileSync(from, to);
    unlinkSync(from);
  }
}

async function optimizePoster() {
  if (!existsSync(poster)) return;
  const sharp = (await import('sharp')).default;
  const before = statSync(poster).size;
  const buffer = await sharp(poster)
    .resize({ width: 1280, withoutEnlargement: true })
    .jpeg({ quality: 78, mozjpeg: true })
    .toBuffer();
  writeFileSync(poster, buffer);
  console.log(`Poster: ${fmt(before)} → ${fmt(buffer.length)}`);
}

async function main() {
  const input = pickSource();
  const before = statSync(input).size;
  console.log(`Origen: ${input.replace(root + '\\', '').replace(root + '/', '')} (${fmt(before)})`);

  run([
    '-y',
    '-i',
    input,
    '-analyzeduration',
    '0',
    '-probesize',
    '32M',
    '-vf',
    'scale=-2:720:flags=lanczos',
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '26',
    '-profile:v',
    'main',
    '-level',
    '4.0',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '96k',
    '-ac',
    '1',
    '-movflags',
    '+faststart',
    temp,
  ]);

  replaceFile(temp, output);

  run(['-y', '-ss', '0.4', '-i', output, '-vframes', '1', '-q:v', '3', poster]);

  const after = statSync(output).size;
  console.log(`Video: ${fmt(before)} → ${fmt(after)} (${Math.round((1 - after / before) * 100)}% menos)`);
  await optimizePoster();
  console.log('Salida: public/intro/game-intro.mp4 (+ poster)');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
