/**
 * Copia un GLB externo a public/farm/3d/ y lo optimiza al instante.
 * Uso: npm run add:farm-glb -- "C:\ruta\modelo.glb" rack-nebula-v5.glb
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const glbDir = join(root, 'public', 'farm', '3d');

const [sourceArg, destNameArg] = process.argv.slice(2);
if (!sourceArg || !destNameArg) {
  console.error('Uso: npm run add:farm-glb -- "<ruta/origen.glb>" <nombre-destino.glb>');
  process.exit(1);
}

if (!destNameArg.endsWith('.glb')) {
  console.error('El destino debe terminar en .glb');
  process.exit(1);
}

const source = resolve(sourceArg);
const dest = join(glbDir, destNameArg);

if (!existsSync(source)) {
  console.error(`No existe: ${source}`);
  process.exit(1);
}

copyFileSync(source, dest);
console.log(`Copiado → public/farm/3d/${destNameArg}`);

const result = spawnSync(process.execPath, ['scripts/optimize-farm-glb.mjs', destNameArg], {
  cwd: root,
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
