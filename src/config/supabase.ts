import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Credenciales de Supabase en `.env.local` (ver `.env.example`).
 * Proyecto: hmtfrtxjybdygpciuzfs
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://hmtfrtxjybdygpciuzfs.supabase.co';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_bHeXpKE5WkXBMCS3XA5DRA_V3qJ9VGQ';

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export default supabase;
