import type { DisasterVisualType } from './maskedDisasterDraw';
import { fillWindowSky } from './maskedDisasterDraw';
import { getCoverTransform, type ParticleMaskGrid } from './particleMask';

/** Agrupa celdas verdes contiguas por fila → menos rects en el clip */
export function buildMaskPath2D(
  mask: ParticleMaskGrid,
  w: number,
  h: number
): Path2D {
  const path = new Path2D();
  const { ox, oy, dw, dh } = getCoverTransform(mask.imgW, mask.imgH, w, h);
  const cellW = dw / mask.cols;
  const cellH = dh / mask.rows;

  for (let my = 0; my < mask.rows; my++) {
    let spanStart = -1;
    for (let mx = 0; mx <= mask.cols; mx++) {
      const isGreen = mx < mask.cols && mask.cells[my * mask.cols + mx] === 1;
      if (isGreen && spanStart < 0) spanStart = mx;
      if (!isGreen && spanStart >= 0) {
        path.rect(
          ox + spanStart * cellW,
          oy + my * cellH,
          (mx - spanStart) * cellW + 0.5,
          cellH + 0.5
        );
        spanStart = -1;
      }
    }
  }
  return path;
}

export function buildSkyLayerCanvas(
  mask: ParticleMaskGrid,
  w: number,
  h: number,
  type: DisasterVisualType,
  dpr: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(w * dpr));
  canvas.height = Math.max(1, Math.floor(h * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const path = buildMaskPath2D(mask, w, h);
  ctx.save();
  ctx.clip(path);
  fillWindowSky(ctx, mask, w, h, type);
  ctx.restore();
  return canvas;
}

export function farmSceneCacheKey(
  w: number,
  h: number,
  type: DisasterVisualType,
  dpr: number
): string {
  return `${w}x${h}@${dpr}:${type}`;
}
