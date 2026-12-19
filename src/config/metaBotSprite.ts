import spriteSheet from '../assets/meta-bot/spritesheet.json';

export interface MetaBotSpriteFrame {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  durationMs: number;
}

export interface MetaBotSpriteMeta {
  sheetWidth: number;
  sheetHeight: number;
  frames: MetaBotSpriteFrame[];
}

const raw = spriteSheet as {
  frames: Record<
    string,
    {
      frame: { x: number; y: number; w: number; h: number };
      duration?: number;
    }
  >;
  meta: { size: { w: number; h: number } };
};

export const META_BOT_SPRITE: MetaBotSpriteMeta = {
  sheetWidth: raw.meta.size.w,
  sheetHeight: raw.meta.size.h,
  frames: Object.entries(raw.frames)
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([name, data]) => ({
      name,
      x: data.frame.x,
      y: data.frame.y,
      w: data.frame.w,
      h: data.frame.h,
      durationMs: data.duration ?? 79,
    })),
};
