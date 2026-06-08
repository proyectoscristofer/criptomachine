/** Detección de verde chroma (#00FF00 aprox.) para máscara de partículas */
export function isChromaGreen(r: number, g: number, b: number): boolean {
  return g > 90 && g > r + 40 && g > b + 40;
}

export interface ParticleMaskGrid {
  cols: number;
  rows: number;
  imgW: number;
  imgH: number;
  /** 1 = permitido, 0 = bloqueado */
  cells: Uint8Array;
  /** Celdas verdes cacheadas (índices lineales) */
  _greenCells?: number[];
}

export function getGreenCells(mask: ParticleMaskGrid): number[] {
  if (!mask._greenCells) {
    const list: number[] = [];
    for (let i = 0; i < mask.cells.length; i++) {
      if (mask.cells[i]) list.push(i);
    }
    mask._greenCells = list;
  }
  return mask._greenCells;
}

export function buildParticleMaskFromImage(
  img: HTMLImageElement,
  gridCols = 96
): ParticleMaskGrid {
  const imgW = img.naturalWidth;
  const imgH = img.naturalHeight;
  const cols = gridCols;
  const rows = Math.max(1, Math.round((imgH / imgW) * cols));

  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { cols, rows, imgW, imgH, cells: new Uint8Array(cols * rows) };
  }

  ctx.drawImage(img, 0, 0, cols, rows);
  const data = ctx.getImageData(0, 0, cols, rows).data;
  const cells = new Uint8Array(cols * rows);

  for (let i = 0; i < cols * rows; i++) {
    const o = i * 4;
    cells[i] = isChromaGreen(data[o], data[o + 1], data[o + 2]) ? 1 : 0;
  }

  return { cols, rows, imgW, imgH, cells };
}

/** Mapeo object-fit: cover (igual que CSS background-size: cover) */
export function screenToImage(
  x: number,
  y: number,
  vw: number,
  vh: number,
  imgW: number,
  imgH: number
): { ix: number; iy: number; visible: boolean } {
  const scale = Math.max(vw / imgW, vh / imgH);
  const dw = imgW * scale;
  const dh = imgH * scale;
  const ox = (vw - dw) / 2;
  const oy = (vh - dh) / 2;
  const ix = (x - ox) / scale;
  const iy = (y - oy) / scale;
  const visible = ix >= 0 && iy >= 0 && ix < imgW && iy < imgH;
  return { ix, iy, visible };
}

export function maskAllowsScreenPoint(
  mask: ParticleMaskGrid,
  x: number,
  y: number,
  vw: number,
  vh: number
): boolean {
  const { ix, iy, visible } = screenToImage(x, y, vw, vh, mask.imgW, mask.imgH);
  if (!visible) return false;

  const mx = Math.min(mask.cols - 1, Math.max(0, Math.floor((ix / mask.imgW) * mask.cols)));
  const my = Math.min(mask.rows - 1, Math.max(0, Math.floor((iy / mask.imgH) * mask.rows)));
  return mask.cells[my * mask.cols + mx] === 1;
}

export function randomPointInMask(
  mask: ParticleMaskGrid,
  vw: number,
  vh: number,
  maxAttempts = 80
): { x: number; y: number } | null {
  const greenCells = getGreenCells(mask);
  if (greenCells.length === 0) return null;

  const scale = Math.max(vw / mask.imgW, vh / mask.imgH);
  const dw = mask.imgW * scale;
  const dh = mask.imgH * scale;
  const ox = (vw - dw) / 2;
  const oy = (vh - dh) / 2;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const cell = greenCells[Math.floor(Math.random() * greenCells.length)];
    const mx = cell % mask.cols;
    const my = Math.floor(cell / mask.cols);
    const ix = ((mx + Math.random()) / mask.cols) * mask.imgW;
    const iy = ((my + Math.random()) / mask.rows) * mask.imgH;
    const x = ox + ix * scale;
    const y = oy + iy * scale;
    if (x >= 0 && x <= vw && y >= 0 && y <= vh) return { x, y };
  }

  return null;
}

export interface CoverTransform {
  scale: number;
  ox: number;
  oy: number;
  dw: number;
  dh: number;
}

export function getCoverTransform(
  imgW: number,
  imgH: number,
  vw: number,
  vh: number
): CoverTransform {
  const scale = Math.max(vw / imgW, vh / imgH);
  const dw = imgW * scale;
  const dh = imgH * scale;
  return {
    scale,
    ox: (vw - dw) / 2,
    oy: (vh - dh) / 2,
    dw,
    dh,
  };
}

/** Recorre cada celda verde de la máscara en coordenadas de pantalla */
export function forEachMaskCellRect(
  mask: ParticleMaskGrid,
  w: number,
  h: number,
  fn: (x: number, y: number, rw: number, rh: number) => void
): void {
  const { ox, oy, dw, dh } = getCoverTransform(mask.imgW, mask.imgH, w, h);
  const cellW = dw / mask.cols;
  const cellH = dh / mask.rows;
  for (let my = 0; my < mask.rows; my++) {
    for (let mx = 0; mx < mask.cols; mx++) {
      if (!mask.cells[my * mask.cols + mx]) continue;
      fn(ox + mx * cellW, oy + my * cellH, cellW + 0.6, cellH + 0.6);
    }
  }
}

/** Recorta el contexto a las ventanas verdes (chroma) */
export function applyMaskClip(
  ctx: CanvasRenderingContext2D,
  mask: ParticleMaskGrid,
  w: number,
  h: number
): void {
  ctx.beginPath();
  forEachMaskCellRect(mask, w, h, (x, y, rw, rh) => {
    ctx.rect(x, y, rw, rh);
  });
  ctx.clip();
}

export function loadParticleMask(src: string): Promise<ParticleMaskGrid> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(buildParticleMaskFromImage(img));
    img.onerror = () => reject(new Error(`No se pudo cargar máscara: ${src}`));
    img.src = src;
  });
}

export function loadSceneImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar imagen: ${src}`));
    img.src = src;
  });
}
