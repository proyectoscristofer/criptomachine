import * as THREE from 'three';
import type { ASIC } from '../types';
import type { Farm3dPropPlacement, ProductionHudDisplayStyle } from '../config/farmScene3dPropStorage';
import {
  DEFAULT_FARM_3D_PROP_DISPLAY_STYLE,
  DEFAULT_FARM_3D_PROP_INFO_SCALE,
  FARM_3D_PRODUCTION_HUD_ID,
} from '../config/farmScene3dPropStorage';
import {
  HASH_DECIMALS,
  HASH_MAX,
  HASH_TICK_MS,
  computeHashAccumulator,
  splitHashCounter,
} from './hashAccumulator';

const SCREEN_MESH_NAME = 'ProductionScreen';
const HUD_ANIMATION_MS = 2200;

const COLORS = {
  bg: '#030712',
  border: 'rgba(34, 211, 238, 0.45)',
  label: '#64748b',
  cyan: '#22d3ee',
  cyanSoft: 'rgba(34, 211, 238, 0.8)',
  slate: '#475569',
  barBg: 'rgba(30, 41, 59, 0.9)',
  barBorder: 'rgba(51, 65, 85, 0.5)',
  barGradStart: 'rgb(34, 211, 238)',
  barGradEnd: 'rgb(52, 211, 153)',
  mcmMuted: '#475569',
};

export interface ProductionHudRenderOptions {
  infoScale: number;
  displayStyle: ProductionHudDisplayStyle;
}

export function resolveProductionHudRenderOptions(
  placement: Pick<Farm3dPropPlacement, 'infoScale' | 'displayStyle'> | null | undefined
): ProductionHudRenderOptions {
  const infoScale =
    placement?.infoScale != null && Number.isFinite(placement.infoScale) && placement.infoScale > 0
      ? THREE.MathUtils.clamp(placement.infoScale, 0.5, 2.5)
      : DEFAULT_FARM_3D_PROP_INFO_SCALE;
  const displayStyle = placement?.displayStyle ?? DEFAULT_FARM_3D_PROP_DISPLAY_STYLE;
  return { infoScale, displayStyle };
}

interface HudDrawContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  display: ProductionHudDisplayState;
  labels: ProductionHudLabels;
  animationT: number;
  infoScale: number;
  reveal: number;
  hashParts: ReturnType<typeof splitHashCounter>;
  mcmParts: ReturnType<typeof splitHashCounter>;
  animatedFill: number;
  pctText: string;
  numberColor: string;
  fracColor: string;
}

function fontSize(base: number, scale: number): number {
  return Math.round(base * scale);
}

function monoFont(size: number, scale: number, weight = 500): string {
  return `${weight} ${fontSize(size, scale)}px "JetBrains Mono", ui-monospace, monospace`;
}

function displayFont(size: number, scale: number, weight = 700): string {
  return `${weight} ${fontSize(size, scale)}px Orbitron, sans-serif`;
}

export interface ProductionHudLabels {
  headerLabel: string;
  readyLabel: string;
}

export interface ProductionHudDisplayState {
  hashCount: number;
  mcmPending: number;
  fillPct: number;
  isComplete: boolean;
  mcmPerSecond: number;
  activeCount: number;
}

export function computeProductionHudDisplay(asics: ASIC[], now: number): ProductionHudDisplayState {
  const active = asics.filter((m) => m.status === 'active');
  if (active.length === 0) {
    return {
      hashCount: 0,
      mcmPending: 0,
      fillPct: 0,
      isComplete: false,
      mcmPerSecond: 0,
      activeCount: 0,
    };
  }

  let totalMcmPending = 0;
  let totalDaily = 0;
  let totalHash = 0;
  let totalMcmPerSecond = 0;
  let claimableCount = 0;

  for (const m of active) {
    const snap = computeHashAccumulator(m.lastClaim, m.production, now, true);
    totalMcmPending += snap.mcmPending;
    totalDaily += m.production;
    totalHash += snap.hashCount;
    totalMcmPerSecond += snap.mcmPerSecond;
    if (snap.isComplete) claimableCount += 1;
  }

  const fillPct = totalDaily > 0 ? Math.min(100, (totalMcmPending / totalDaily) * 100) : 0;

  return {
    hashCount: totalHash,
    mcmPending: totalMcmPending,
    fillPct,
    isComplete: claimableCount === active.length,
    mcmPerSecond: totalMcmPerSecond,
    activeCount: active.length,
  };
}

export { HASH_TICK_MS };

const EMPTY_PRODUCTION_HUD_DISPLAY: ProductionHudDisplayState = {
  hashCount: 0,
  mcmPending: 0,
  fillPct: 0,
  isComplete: false,
  mcmPerSecond: 0,
  activeCount: 0,
};

export interface ProductionHudTextureHandle {
  texture: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

let fontsReady: Promise<void> | null = null;

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

function ensureProductionHudFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) {
    return Promise.resolve();
  }
  if (!fontsReady) {
    fontsReady = Promise.all([
      document.fonts.load('700 76px Orbitron'),
      document.fonts.load('500 26px "JetBrains Mono"'),
      document.fonts.load('500 38px "JetBrains Mono"'),
      document.fonts.load('500 24px "JetBrains Mono"'),
    ]).then(() => undefined);
  }
  return fontsReady;
}

export function createDefaultProductionHudPlacement(box: THREE.Box3): Farm3dPropPlacement {
  const center = box.getCenter(new THREE.Vector3());
  const min = box.min;
  const size = box.getSize(new THREE.Vector3());
  return {
    propId: FARM_3D_PRODUCTION_HUD_ID,
    position: [center.x, min.y + size.y * 0.58, min.z + size.z * 0.04],
    rotationY: 0,
    scale: 1,
    infoScale: DEFAULT_FARM_3D_PROP_INFO_SCALE,
    displayStyle: DEFAULT_FARM_3D_PROP_DISPLAY_STYLE,
  };
}

export function applyPropPlacement(
  object: THREE.Object3D,
  placement: Pick<Farm3dPropPlacement, 'position' | 'rotationY' | 'scale'>,
  baseScale: number
): void {
  const scaleMultiplier = placement.scale > 0 ? placement.scale : 1;
  object.scale.setScalar(baseScale * scaleMultiplier);
  object.rotation.set(0, placement.rotationY, 0);
  object.position.set(placement.position[0], placement.position[1], placement.position[2]);
  object.updateMatrixWorld(true);
}

export function getProductionHudScaleForRoom(
  roomBox: THREE.Box3,
  hud: THREE.Object3D,
  referenceRoomHeight?: number
): number {
  const roomSize = roomBox.getSize(new THREE.Vector3());
  const refY =
    referenceRoomHeight && referenceRoomHeight > 0 ? referenceRoomHeight : roomSize.y;

  // Medir siempre en escala 1: si el HUD ya está escalado, setFromObject inflaría el bbox.
  const savedScale = hud.scale.clone();
  hud.scale.set(1, 1, 1);
  hud.updateMatrixWorld(true);
  const hudBox = new THREE.Box3().setFromObject(hud);
  const hudSize = hudBox.getSize(new THREE.Vector3());
  hud.scale.copy(savedScale);
  hud.updateMatrixWorld(true);

  const targetHeight = refY * 0.34;
  return targetHeight / Math.max(hudSize.y, 0.001);
}

export function createProductionHudTexture(labels: ProductionHudLabels): ProductionHudTextureHandle {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D unavailable');
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  void ensureProductionHudFonts().then(() => {
    drawProductionHudTexture(
      ctx,
      canvas.width,
      canvas.height,
      EMPTY_PRODUCTION_HUD_DISPLAY,
      labels,
      { infoScale: DEFAULT_FARM_3D_PROP_INFO_SCALE, displayStyle: DEFAULT_FARM_3D_PROP_DISPLAY_STYLE },
      1
    );
    texture.needsUpdate = true;
  });
  drawProductionHudTexture(
    ctx,
    canvas.width,
    canvas.height,
    EMPTY_PRODUCTION_HUD_DISPLAY,
    labels,
    { infoScale: DEFAULT_FARM_3D_PROP_INFO_SCALE, displayStyle: DEFAULT_FARM_3D_PROP_DISPLAY_STYLE },
    1
  );
  texture.needsUpdate = true;
  return { texture, canvas, ctx };
}

export function updateProductionHudTexture(
  handle: ProductionHudTextureHandle,
  display: ProductionHudDisplayState,
  labels: ProductionHudLabels,
  renderOptions: ProductionHudRenderOptions,
  animationT = 1
): void {
  drawProductionHudTexture(
    handle.ctx,
    handle.canvas.width,
    handle.canvas.height,
    display,
    labels,
    renderOptions,
    animationT
  );
  handle.texture.needsUpdate = true;
}

export class ProductionHudAnimationController {
  private rafId = 0;

  isActive(): boolean {
    return this.rafId !== 0;
  }

  stop(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  play(
    handle: ProductionHudTextureHandle,
    display: ProductionHudDisplayState,
    labels: ProductionHudLabels,
    renderOptions: ProductionHudRenderOptions
  ): void {
    this.stop();
    const startedAt = performance.now();

    const tick = (now: number) => {
      const linear = Math.min(1, (now - startedAt) / HUD_ANIMATION_MS);
      const animationT = easeOutCubic(linear);
      updateProductionHudTexture(handle, display, labels, renderOptions, animationT);
      if (linear < 1) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.rafId = 0;
      }
    };

    void ensureProductionHudFonts().then(() => {
      updateProductionHudTexture(handle, display, labels, renderOptions, 0);
      this.rafId = requestAnimationFrame(tick);
    });
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawProgressBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fillPct: number
): void {
  drawRoundedRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = COLORS.barBg;
  ctx.fill();
  ctx.strokeStyle = COLORS.barBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  const clamped = THREE.MathUtils.clamp(fillPct, 0, 100);
  if (clamped > 0) {
    const fillW = Math.max(h, (w * clamped) / 100);
    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, h / 2);
    ctx.clip();
    const grad = ctx.createLinearGradient(x, y, x + fillW, y);
    grad.addColorStop(0, COLORS.barGradStart);
    grad.addColorStop(1, COLORS.barGradEnd);
    drawRoundedRect(ctx, x, y, fillW, h, h / 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, h / 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  for (let n = 0; n <= HASH_MAX; n += 1) {
    const tickX = x + (w * n) / HASH_MAX;
    ctx.fillRect(tickX, y, 1, h);
  }
  ctx.restore();
}

function drawChamferPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  chamfer: number
): void {
  const c = Math.min(chamfer, w / 4, h / 4);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function drawInlineHudSurface(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const inset = 8;
  const x = inset;
  const y = inset;
  const w = width - inset * 2;
  const h = height - inset * 2;

  drawChamferPanel(ctx, x, y, w, h, 18);
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, 'rgba(34, 211, 238, 0.07)');
  grad.addColorStop(0.32, 'rgba(3, 7, 18, 0.24)');
  grad.addColorStop(1, 'rgba(3, 7, 18, 0.38)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 14);
  ctx.lineTo(x + 10, y + 4);
  ctx.lineTo(x + 26, y + 4);
  ctx.stroke();
  ctx.restore();
}

function buildHudDrawContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  display: ProductionHudDisplayState,
  labels: ProductionHudLabels,
  animationT: number,
  infoScale: number
): HudDrawContext {
  const t = THREE.MathUtils.clamp(animationT, 0, 1);
  const reveal = easeOutCubic(Math.max(0, (t - 0.12) / 0.88));
  const animatedHash = display.hashCount * reveal;
  const animatedMcm = display.mcmPending * reveal;
  const animatedFill = display.fillPct * reveal;
  const hashParts = splitHashCounter(animatedHash);
  const mcmParts = splitHashCounter(animatedMcm);
  const pctText = display.isComplete
    ? labels.readyLabel
    : display.activeCount === 0
      ? '0%'
      : `${Math.round(100 - animatedFill)}%`;
  const numberColor = display.isComplete ? '#34d399' : COLORS.cyan;
  const fracColor = display.isComplete ? 'rgba(52, 211, 153, 0.85)' : COLORS.cyanSoft;

  return {
    ctx,
    width,
    height,
    display,
    labels,
    animationT: t,
    infoScale,
    reveal,
    hashParts,
    mcmParts,
    animatedFill,
    pctText,
    numberColor,
    fracColor,
  };
}

function drawHashCounter(
  hud: HudDrawContext,
  x: number,
  y: number,
  intSize = 76,
  fracSize = 38
): number {
  const { ctx, infoScale, hashParts, numberColor, fracColor, animationT } = hud;
  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, (animationT - 0.08) * 2.2));
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = displayFont(intSize, infoScale);
  ctx.fillStyle = numberColor;
  const intText = hashParts.intPart;
  ctx.fillText(intText, x, y);
  const intWidth = ctx.measureText(intText).width;
  ctx.font = monoFont(fracSize, infoScale);
  ctx.fillStyle = COLORS.label;
  ctx.fillText('.', x + intWidth + 6 * infoScale, y);
  ctx.fillStyle = fracColor;
  ctx.fillText(hashParts.fracPart.slice(0, 5), x + intWidth + 24 * infoScale, y);
  ctx.restore();
  return intWidth;
}

function drawMcmLine(
  hud: HudDrawContext,
  x: number,
  y: number,
  size = 24,
  showRate = true
): void {
  const { ctx, infoScale, mcmParts, display } = hud;
  ctx.font = monoFont(size, infoScale);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.cyanSoft;
  ctx.fillText(mcmParts.intPart, x, y);
  const mcmIntW = ctx.measureText(mcmParts.intPart).width;
  ctx.fillText(`.${mcmParts.fracPart.slice(0, 2)}`, x + mcmIntW, y);
  const mcmFracW = ctx.measureText(`.${mcmParts.fracPart.slice(0, 2)}`).width;
  ctx.fillStyle = COLORS.mcmMuted;
  ctx.fillText(' MCM', x + mcmIntW + mcmFracW, y);
  if (showRate && !display.isComplete && display.mcmPerSecond > 0) {
    ctx.fillStyle = 'rgba(52, 211, 153, 0.8)';
    ctx.fillText(
      ` +${display.mcmPerSecond.toFixed(HASH_DECIMALS)} MCM/s`,
      x + mcmIntW + mcmFracW + ctx.measureText(' MCM').width,
      y
    );
  }
}

function drawScanLine(hud: HudDrawContext): void {
  const { ctx, width, height, animationT } = hud;
  if (animationT >= 0.98) return;
  const scanY = 24 + (height - 48) * animationT;
  const scanGrad = ctx.createLinearGradient(0, scanY - 14, 0, scanY + 14);
  scanGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
  scanGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.35)');
  scanGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = scanGrad;
  ctx.fillRect(16, scanY - 14, width - 32, 28);
}

function drawStyleInline(hud: HudDrawContext): void {
  const { ctx, width, labels, animationT, infoScale, pctText, display, animatedFill } = hud;
  drawInlineHudSurface(ctx, width, hud.height);

  const padX = 40 * infoScale;
  const padTop = 46 * infoScale;

  ctx.save();
  ctx.globalAlpha = Math.min(1, animationT * 2.5);
  ctx.font = monoFont(26, infoScale);
  ctx.fillStyle = COLORS.label;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(labels.headerLabel.toUpperCase(), padX, padTop);
  ctx.textAlign = 'right';
  ctx.fillStyle = display.isComplete ? '#34d399' : COLORS.label;
  ctx.fillText(pctText, width - padX, padTop);
  ctx.restore();

  const numberY = padTop + 78 * infoScale;
  drawHashCounter(hud, padX, numberY);

  const barX = padX + 340 * infoScale;
  const barY = numberY - 48 * infoScale;
  const barW = width - barX - padX;
  const barH = 24 * infoScale;

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, (animationT - 0.18) * 2));
  drawProgressBar(ctx, barX, barY, barW, barH, display.isComplete ? 100 : animatedFill);
  drawMcmLine(hud, barX, barY + barH + 30 * infoScale);
  ctx.restore();
}

function drawStyleTerminal(hud: HudDrawContext): void {
  const { ctx, width, height, labels, animationT, infoScale, pctText, display, animatedFill } = hud;
  ctx.fillStyle = '#020403';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.strokeStyle = 'rgba(34, 197, 94, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(12, 12, width - 24, height - 24);
  ctx.restore();

  for (let y = 16; y < height; y += 4) {
    ctx.fillStyle = 'rgba(34, 197, 94, 0.03)';
    ctx.fillRect(12, y, width - 24, 1);
  }

  const padX = 36 * infoScale;
  const padTop = 52 * infoScale;

  ctx.save();
  ctx.globalAlpha = Math.min(1, animationT * 2.5);
  ctx.font = monoFont(22, infoScale);
  ctx.fillStyle = '#166534';
  ctx.textAlign = 'left';
  ctx.fillText('[SYS]', padX, padTop);
  ctx.fillStyle = '#4ade80';
  ctx.fillText(` ${labels.headerLabel.toUpperCase()}`, padX + ctx.measureText('[SYS]').width, padTop);
  ctx.textAlign = 'right';
  ctx.fillStyle = display.isComplete ? '#86efac' : '#22c55e';
  ctx.fillText(pctText, width - padX, padTop);
  ctx.restore();

  const numberY = padTop + 82 * infoScale;
  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, (animationT - 0.08) * 2.2));
  ctx.font = monoFont(64, infoScale, 700);
  ctx.fillStyle = '#4ade80';
  ctx.textAlign = 'left';
  ctx.fillText('>', padX, numberY);
  const promptW = ctx.measureText('> ').width;
  ctx.font = monoFont(64, infoScale, 700);
  ctx.fillText(`${hud.hashParts.intPart}.${hud.hashParts.fracPart.slice(0, 5)}`, padX + promptW, numberY);
  ctx.restore();

  const barX = padX;
  const barY = numberY + 28 * infoScale;
  const barW = width - padX * 2;
  const barH = 18 * infoScale;

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, (animationT - 0.18) * 2));
  drawRoundedRect(ctx, barX, barY, barW, barH, barH / 2);
  ctx.fillStyle = 'rgba(6, 24, 12, 0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 197, 94, 0.4)';
  ctx.stroke();
  const fillW = Math.max(barH, (barW * (display.isComplete ? 100 : animatedFill)) / 100);
  if (fillW > 0) {
    ctx.save();
    drawRoundedRect(ctx, barX, barY, barW, barH, barH / 2);
    ctx.clip();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(barX, barY, fillW, barH);
    ctx.restore();
  }
  ctx.font = monoFont(20, infoScale);
  ctx.fillStyle = '#86efac';
  drawMcmLine(hud, barX, barY + barH + 28 * infoScale, 20);
  ctx.restore();
}

function drawStyleMinimal(hud: HudDrawContext): void {
  const { ctx, width, height, labels, animationT, infoScale, pctText, display } = hud;
  ctx.fillStyle = '#010409';
  ctx.fillRect(0, 0, width, height);

  const inset = 20;
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);

  const centerX = width / 2;
  const padTop = 58 * infoScale;

  ctx.save();
  ctx.globalAlpha = Math.min(1, animationT * 2.5);
  ctx.font = monoFont(20, infoScale);
  ctx.fillStyle = COLORS.label;
  ctx.textAlign = 'center';
  ctx.fillText(labels.headerLabel.toUpperCase(), centerX, padTop);
  ctx.textAlign = 'right';
  ctx.fillStyle = display.isComplete ? '#34d399' : COLORS.label;
  ctx.fillText(pctText, width - inset - 8, padTop);
  ctx.restore();

  const numberY = height * 0.52;
  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, (animationT - 0.08) * 2.2));
  ctx.textAlign = 'center';
  ctx.font = displayFont(88, infoScale);
  ctx.fillStyle = hud.numberColor;
  const hashText = `${hud.hashParts.intPart}.${hud.hashParts.fracPart.slice(0, 5)}`;
  ctx.fillText(hashText, centerX, numberY);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, (animationT - 0.18) * 2));
  ctx.textAlign = 'center';
  drawMcmLine(hud, centerX - 120 * infoScale, numberY + 42 * infoScale, 22, true);
  ctx.restore();
}

function drawStyleStacked(hud: HudDrawContext): void {
  const { ctx, width, labels, animationT, infoScale, pctText, display, animatedFill } = hud;
  drawInlineHudSurface(ctx, width, hud.height);

  const padX = 48 * infoScale;
  let y = 52 * infoScale;

  ctx.save();
  ctx.globalAlpha = Math.min(1, animationT * 2.5);
  ctx.font = monoFont(24, infoScale);
  ctx.fillStyle = COLORS.label;
  ctx.textAlign = 'left';
  ctx.fillText(labels.headerLabel.toUpperCase(), padX, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = display.isComplete ? '#34d399' : COLORS.label;
  ctx.fillText(pctText, width - padX, y);
  ctx.restore();

  y += 72 * infoScale;
  drawHashCounter(hud, padX, y, 82, 42);

  y += 36 * infoScale;
  const barW = width - padX * 2;
  const barH = 28 * infoScale;

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, (animationT - 0.18) * 2));
  drawProgressBar(ctx, padX, y, barW, barH, display.isComplete ? 100 : animatedFill);
  drawMcmLine(hud, padX, y + barH + 32 * infoScale, 26);
  ctx.restore();
}

function drawStyleNeon(hud: HudDrawContext): void {
  const { ctx, width, height, labels, animationT, infoScale, pctText, display, animatedFill } = hud;
  ctx.fillStyle = '#080012';
  ctx.fillRect(0, 0, width, height);

  drawChamferPanel(ctx, 10, 10, width - 20, height - 20, 22);
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, 'rgba(168, 85, 247, 0.12)');
  grad.addColorStop(1, 'rgba(236, 72, 153, 0.08)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const padX = 44 * infoScale;
  const padTop = 50 * infoScale;

  ctx.save();
  ctx.globalAlpha = Math.min(1, animationT * 2.5);
  ctx.font = monoFont(24, infoScale);
  ctx.fillStyle = '#a78bfa';
  ctx.textAlign = 'left';
  ctx.fillText(labels.headerLabel.toUpperCase(), padX, padTop);
  ctx.textAlign = 'right';
  ctx.fillStyle = display.isComplete ? '#f0abfc' : '#c084fc';
  ctx.fillText(pctText, width - padX, padTop);
  ctx.restore();

  const numberY = padTop + 86 * infoScale;
  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, (animationT - 0.08) * 2.2));
  ctx.textAlign = 'left';
  ctx.font = displayFont(78, infoScale);
  ctx.shadowColor = 'rgba(232, 121, 249, 0.85)';
  ctx.shadowBlur = 18 * infoScale;
  ctx.fillStyle = '#e879f9';
  const hashText = `${hud.hashParts.intPart}.${hud.hashParts.fracPart.slice(0, 5)}`;
  ctx.fillText(hashText, padX, numberY);
  ctx.shadowBlur = 0;
  ctx.restore();

  const barX = padX;
  const barY = numberY + 24 * infoScale;
  const barW = width - padX * 2;
  const barH = 22 * infoScale;
  const segments = HASH_MAX + 1;
  const segW = (barW - (segments - 1) * 3) / segments;
  const filledSegs = Math.round(
    ((display.isComplete ? 100 : animatedFill) / 100) * segments
  );

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, (animationT - 0.18) * 2));
  for (let i = 0; i < segments; i += 1) {
    const sx = barX + i * (segW + 3);
    ctx.fillStyle = i < filledSegs ? '#e879f9' : 'rgba(88, 28, 135, 0.55)';
    drawRoundedRect(ctx, sx, barY, segW, barH, 4);
    ctx.fill();
  }
  ctx.font = monoFont(22, infoScale);
  ctx.fillStyle = '#f0abfc';
  drawMcmLine(hud, barX, barY + barH + 30 * infoScale, 22);
  ctx.restore();
}

function drawProductionHudTexture(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  display: ProductionHudDisplayState,
  labels: ProductionHudLabels,
  renderOptions: ProductionHudRenderOptions,
  animationT: number
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, width, height);

  const hud = buildHudDrawContext(
    ctx,
    width,
    height,
    display,
    labels,
    animationT,
    renderOptions.infoScale
  );

  switch (renderOptions.displayStyle) {
    case 'terminal':
      drawStyleTerminal(hud);
      break;
    case 'minimal':
      drawStyleMinimal(hud);
      break;
    case 'stacked':
      drawStyleStacked(hud);
      break;
    case 'neon':
      drawStyleNeon(hud);
      break;
    case 'inline':
    default:
      drawStyleInline(hud);
      break;
  }

  drawScanLine(hud);
}

export function bindProductionHudScreen(
  root: THREE.Object3D,
  texture: THREE.CanvasTexture
): THREE.Mesh | null {
  let screen: THREE.Mesh | null = null;
  root.traverse((obj) => {
    if (screen || !(obj as THREE.Mesh).isMesh) return;
    if (obj.name !== SCREEN_MESH_NAME) return;
    screen = obj as THREE.Mesh;
    screen.material = new THREE.MeshStandardMaterial({
      map: texture,
      emissive: new THREE.Color(0x22d3ee),
      emissiveMap: texture,
      emissiveIntensity: 0.55,
      metalness: 0.2,
      roughness: 0.35,
    });
  });
  return screen;
}

export function applyProductionHudEditorHighlight(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      mat.emissiveIntensity = Math.min(1.4, mat.emissiveIntensity + 0.35);
    }
  });
}
