import { useCallback, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'mcm-farm-grid';
const COLS_MIN = 1;
const COLS_MAX = 6;
const DEFAULT_COLS = 3;

export type FarmGridGap = 'compact' | 'normal' | 'wide';

export interface FarmGridLayout {
  columns: number;
  gap: FarmGridGap;
}

const GAP_CLASSES: Record<FarmGridGap, string> = {
  compact: 'gap-2',
  normal: 'gap-5',
  wide: 'gap-8',
};

const DEFAULT_LAYOUT: FarmGridLayout = { columns: DEFAULT_COLS, gap: 'normal' };

let cachedRaw: string | null | undefined;
let cachedSnapshot: FarmGridLayout = DEFAULT_LAYOUT;

function parseLayout(raw: string | null): FarmGridLayout {
  if (!raw) return DEFAULT_LAYOUT;
  try {
    const parsed = JSON.parse(raw) as Partial<FarmGridLayout>;
    const columns = Number(parsed.columns);
    const gap = parsed.gap;
    return {
      columns: Number.isFinite(columns)
        ? Math.min(COLS_MAX, Math.max(COLS_MIN, Math.round(columns)))
        : DEFAULT_COLS,
      gap: gap === 'compact' || gap === 'wide' ? gap : 'normal',
    };
  } catch {
    return DEFAULT_LAYOUT;
  }
}

function readLayout(): FarmGridLayout {
  if (typeof localStorage === 'undefined') {
    return cachedSnapshot;
  }
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === cachedRaw) {
    return cachedSnapshot;
  }
  cachedRaw = raw;
  cachedSnapshot = parseLayout(raw);
  return cachedSnapshot;
}

function writeLayout(layout: FarmGridLayout): void {
  const raw = JSON.stringify(layout);
  localStorage.setItem(STORAGE_KEY, raw);
  cachedRaw = raw;
  cachedSnapshot = layout;
  window.dispatchEvent(new Event('mcm-farm-grid-change'));
}

function subscribe(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener('mcm-farm-grid-change', handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener('mcm-farm-grid-change', handler);
    window.removeEventListener('storage', handler);
  };
}

export function useFarmGridLayout() {
  const layout = useSyncExternalStore(subscribe, readLayout, () => DEFAULT_LAYOUT);

  const setColumns = useCallback(
    (columns: number) => {
      const next = Math.min(COLS_MAX, Math.max(COLS_MIN, Math.round(columns)));
      writeLayout({ ...readLayout(), columns: next });
    },
    []
  );

  const increaseColumns = useCallback(
    () => setColumns(layout.columns + 1),
    [layout.columns, setColumns]
  );

  const decreaseColumns = useCallback(
    () => setColumns(layout.columns - 1),
    [layout.columns, setColumns]
  );

  const cycleGap = useCallback(() => {
    const order: FarmGridGap[] = ['compact', 'normal', 'wide'];
    const idx = order.indexOf(layout.gap);
    const next = order[(idx + 1) % order.length];
    writeLayout({ ...readLayout(), gap: next });
  }, [layout.gap]);

  const reset = useCallback(() => {
    writeLayout({ columns: DEFAULT_COLS, gap: 'normal' });
  }, []);

  return {
    columns: layout.columns,
    gap: layout.gap,
    gapClass: GAP_CLASSES[layout.gap],
    minColumns: COLS_MIN,
    maxColumns: COLS_MAX,
    canIncrease: layout.columns < COLS_MAX,
    canDecrease: layout.columns > COLS_MIN,
    increaseColumns,
    decreaseColumns,
    cycleGap,
    reset,
  };
}
