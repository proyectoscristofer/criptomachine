export type Farm3dCustomModelCategory = 'miners' | 'others';

export const FARM_3D_CUSTOM_MODEL_CATEGORIES: Farm3dCustomModelCategory[] = ['miners', 'others'];

export const FARM_3D_CUSTOM_MODELS_CHANGE_EVENT = 'mcm-farm-3d-custom-models-change';

export type { FarmGlbStats } from '../utils/inspectFarmGlb';
import type { FarmGlbStats } from '../utils/inspectFarmGlb';

export interface Farm3dCustomModelMeta {
  id: string;
  name: string;
  category: Farm3dCustomModelCategory;
  fileName: string;
  originalSize: number;
  optimizedSize: number | null;
  createdAt: number;
  optimizedAt: number | null;
  glbStats: FarmGlbStats | null;
  optimizedGlbStats: FarmGlbStats | null;
}

interface Farm3dCustomModelRecord extends Farm3dCustomModelMeta {
  originalBlob: Blob;
  optimizedBlob: Blob | null;
}

const DB_NAME = 'mcm-farm-3d-custom-models-v1';
const STORE = 'models';

function emitChange(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(FARM_3D_CUSTOM_MODELS_CHANGE_EVENT));
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function toMeta(record: Farm3dCustomModelRecord): Farm3dCustomModelMeta {
  return {
    id: record.id,
    name: record.name,
    category: record.category,
    fileName: record.fileName,
    originalSize: record.originalSize,
    optimizedSize: record.optimizedSize,
    createdAt: record.createdAt,
    optimizedAt: record.optimizedAt,
    glbStats: record.glbStats ?? null,
    optimizedGlbStats: record.optimizedGlbStats ?? null,
  };
}

export function subscribeFarm3dCustomModels(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(FARM_3D_CUSTOM_MODELS_CHANGE_EVENT, handler);
  return () => window.removeEventListener(FARM_3D_CUSTOM_MODELS_CHANGE_EVENT, handler);
}

export async function listFarm3dCustomModels(): Promise<Farm3dCustomModelMeta[]> {
  if (typeof indexedDB === 'undefined') return [];
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, 'readonly');
    const records = await requestToPromise(tx.objectStore(STORE).getAll());
    return (records as Farm3dCustomModelRecord[])
      .map(toMeta)
      .sort((a, b) => b.createdAt - a.createdAt);
  } finally {
    db.close();
  }
}

export async function getFarm3dCustomModelRecord(id: string): Promise<Farm3dCustomModelRecord | null> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, 'readonly');
    const record = await requestToPromise(tx.objectStore(STORE).get(id));
    return (record as Farm3dCustomModelRecord | undefined) ?? null;
  } finally {
    db.close();
  }
}

export async function getFarm3dCustomModelBlob(
  id: string,
  kind: 'original' | 'optimized'
): Promise<Blob | null> {
  const record = await getFarm3dCustomModelRecord(id);
  if (!record) return null;
  return kind === 'optimized' ? record.optimizedBlob : record.originalBlob;
}

export async function addFarm3dCustomModel(input: {
  name: string;
  category: Farm3dCustomModelCategory;
  fileName: string;
  originalBlob: Blob;
  glbStats?: FarmGlbStats | null;
}): Promise<Farm3dCustomModelMeta> {
  const now = Date.now();
  const record: Farm3dCustomModelRecord = {
    id: `mdl-${now}-${Math.random().toString(36).slice(2, 9)}`,
    name: input.name.trim() || input.fileName.replace(/\.glb$/i, ''),
    category: input.category,
    fileName: input.fileName,
    originalSize: input.originalBlob.size,
    optimizedSize: null,
    createdAt: now,
    optimizedAt: null,
    glbStats: input.glbStats ?? null,
    optimizedGlbStats: null,
    originalBlob: input.originalBlob,
    optimizedBlob: null,
  };

  const db = await openDb();
  try {
    const tx = db.transaction(STORE, 'readwrite');
    await requestToPromise(tx.objectStore(STORE).put(record));
  } finally {
    db.close();
  }

  emitChange();
  return toMeta(record);
}

export async function saveFarm3dCustomModelOptimized(
  id: string,
  optimizedBlob: Blob,
  optimizedGlbStats?: FarmGlbStats | null
): Promise<Farm3dCustomModelMeta | null> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const record = (await requestToPromise(store.get(id))) as Farm3dCustomModelRecord | undefined;
    if (!record) return null;
    record.optimizedBlob = optimizedBlob;
    record.optimizedSize = optimizedBlob.size;
    record.optimizedAt = Date.now();
    if (optimizedGlbStats !== undefined) {
      record.optimizedGlbStats = optimizedGlbStats;
    }
    await requestToPromise(store.put(record));
    emitChange();
    return toMeta(record);
  } finally {
    db.close();
  }
}

export async function saveFarm3dCustomModelGlbStats(
  id: string,
  kind: 'original' | 'optimized',
  stats: FarmGlbStats
): Promise<Farm3dCustomModelMeta | null> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const record = (await requestToPromise(store.get(id))) as Farm3dCustomModelRecord | undefined;
    if (!record) return null;
    if (kind === 'optimized') record.optimizedGlbStats = stats;
    else record.glbStats = stats;
    await requestToPromise(store.put(record));
    emitChange();
    return toMeta(record);
  } finally {
    db.close();
  }
}

export async function deleteFarm3dCustomModel(id: string): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, 'readwrite');
    await requestToPromise(tx.objectStore(STORE).delete(id));
  } finally {
    db.close();
  }
  emitChange();
}

export function formatModelBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
