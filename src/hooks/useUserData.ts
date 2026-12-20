/**
 * Hook de datos de usuario — Supabase.
 * Re-exporta useSupabaseUserData para mantener compatibilidad con los
 * componentes que importan useUserData.
 */

export { useSupabaseUserData as useUserData } from './useSupabaseUserData';
