/** Imágenes editoriales WebP servidas desde Firebase Hosting (CDN). */

export const ALLIANCE_STORAGE_IMAGES = {
  operacion: '/news-images/editorial/alianza-socios-1.webp',
  escala: '/news-images/editorial/alianza-socios-2.webp',
} as const;

/** URL pública de imagen RSS cacheada en Firebase Storage. */
export function newsStoragePublicUrl(storagePath: string): string {
  const bucket =
    (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined)?.trim() ||
    'studio-504420323-4ac72.firebasestorage.app';
  return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(storagePath)}?alt=media`;
}
