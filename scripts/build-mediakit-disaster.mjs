import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const entry = resolve(root, 'src/mediakit/disasterFieldBundle.ts');
const outfile = resolve(root, 'public/mediakit/assets/mk-disaster-field.js');

const cmd = [
  'npx -y esbuild',
  `"${entry}"`,
  '--bundle',
  '--format=iife',
  '--global-name=MkDisasterFieldBundle',
  '--platform=browser',
  '--target=es2020',
  `--outfile="${outfile}"`,
].join(' ');

const result = spawnSync(cmd, { stdio: 'inherit', cwd: root, shell: true });

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log('Built public/mediakit/assets/mk-disaster-field.js');
