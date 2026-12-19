import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const source = process.argv[2];
if (!source) {
  console.error('Usage: node scripts/split-ios-install-image.mjs <source-image>');
  process.exit(1);
}

const outDir = path.join(root, 'public/docs/gitbook/install');
const steps = ['ios-01-menu', 'ios-02-share', 'ios-03-add-home', 'ios-04-confirm'];

const meta = await sharp(source).metadata();
const { width, height } = meta;
const sliceWidth = Math.floor(width / steps.length);

for (let i = 0; i < steps.length; i += 1) {
  const left = i * sliceWidth;
  const w = i === steps.length - 1 ? width - left : sliceWidth;
  await sharp(source)
    .extract({ left, top: 0, width: w, height })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, `${steps[i]}.png`));
  console.log(`Wrote ${steps[i]}.png (${w}x${height})`);
}
