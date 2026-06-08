import { chromium } from 'playwright';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const promoDir = __dirname;
const htmlPath = path.join(promoDir, 'cripto-machines-15s.html');
const fileUrl = 'file:///' + htmlPath.replace(/\\/g, '/');
const FFMPEG = ffmpegInstaller.path;

async function recordOne({ portrait, outName }) {
  const width = portrait ? 1080 : 1920;
  const height = portrait ? 1920 : 1080;
  const url = portrait ? fileUrl : `${fileUrl}?h=1`;
  const tmpDir = path.join(promoDir, '.record-tmp');
  fs.mkdirSync(tmpDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width, height },
    recordVideo: { dir: tmpDir, size: { width, height } },
    deviceScaleFactor: 1,
    colorScheme: 'dark',
  });
  const page = await context.newPage();

  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(800);

  await page.addStyleTag({
    content: `
      .controls { display: none !important; }
      body { padding: 0 !important; margin: 0 !important; gap: 0 !important; min-height: ${height}px !important; }
      .viewport { width: ${width}px !important; height: ${height}px !important; }
    `,
  });
  await page.evaluate(({ width, height }) => {
    const stage = document.getElementById('stage');
    if (stage) stage.style.transform = 'scale(1)';
    document.body.style.overflow = 'hidden';
    const vp = document.getElementById('viewport');
    if (vp) {
      vp.style.width = width + 'px';
      vp.style.height = height + 'px';
    }
  }, { width, height });

  await page.evaluate(() => document.getElementById('playBtn').click());
  await page.waitForTimeout(16500);

  const video = page.video();
  await page.close();
  await context.close();
  await browser.close();

  const webmPath = await video.path();
  const outMp4 = path.join(promoDir, outName);

  const r = spawnSync(
    FFMPEG,
    ['-y', '-i', webmPath, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outMp4],
    { stdio: 'inherit' }
  );
  if (r.status !== 0) throw new Error('ffmpeg failed for ' + outName);
  try { fs.unlinkSync(webmPath); } catch {}
  console.log('Saved:', outMp4);
  return outMp4;
}

console.log('HTML:', fileUrl);
console.log('FFmpeg:', FFMPEG);
const reels = await recordOne({ portrait: true, outName: 'cripto-machines-15s-reels.mp4' });
const yt = await recordOne({ portrait: false, outName: 'cripto-machines-15s-youtube.mp4' });
console.log('Done:', reels, yt);
