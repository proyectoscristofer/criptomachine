/**
 * App Check estaba ligado a Firebase y no se usa en la migración a Supabase.
 * Se mantiene la firma como no-op para no romper callers.
 */
export async function initAppCheckIfConfigured(): Promise<void> {
  // No-op: Supabase no usa Firebase App Check.
  return;
}
