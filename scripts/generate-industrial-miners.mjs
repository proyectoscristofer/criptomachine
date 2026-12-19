/**
 * @deprecated Usa apply-industrial-miners (sprites 3D desde series de referencia).
 * Mantenido como alias para no regenerar SVG planos.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const script = join(dirname(fileURLToPath(import.meta.url)), 'apply-industrial-miner-images.mjs');
const result = spawnSync(process.execPath, [script], { stdio: 'inherit' });
process.exit(result.status ?? 1);
