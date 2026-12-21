/**
 * Servicio de datos Supabase para el frontend.
 * Reemplaza las lecturas directas de Firestore (users, farms, inventory,
 * marketplace, withdrawals, notifications, transactions, deposits).
 *
 * Los documentos se guardan como JSONB en la columna `data` de cada tabla
 * (mismo formato que el adaptador del backend).
 */

import { supabase } from '../config/supabase';
import type {
  User,
  Farm,
  UserInventory,
  Withdrawal,
  MarketplaceListing,
  UserNotification,
  UserTransaction,
  CryptoDeposit,
} from '../types';

/** Convierte una fila SQL (con columna data jsonb) a documento. */
function rowToDoc<T>(row: Record<string, unknown>): T {
  const data = (row.data ?? row) as Record<string, unknown>;
  return { ...data, id: row.id ?? data.id } as T;
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export async function fetchUser(uid: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('users')
    .select('data')
    .eq('data->>uid', uid)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToDoc<User>(data) : null;
}

export async function fetchUserByEmail(email: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('users')
    .select('data')
    .eq('data->>email', email.toLowerCase())
    .maybeSingle();
  if (error) throw error;
  return data ? rowToDoc<User>(data) : null;
}

export async function upsertUser(user: User): Promise<void> {
  const { error } = await supabase.from('users').upsert(
    { id: user.uid, data: user },
    { onConflict: 'id' }
  );
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Farms
// ---------------------------------------------------------------------------

export async function fetchFarm(uid: string): Promise<Farm | null> {
  const { data, error } = await supabase
    .from('farms')
    .select('data')
    .eq('data->>uid', uid)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToDoc<Farm>(data) : null;
}

export async function upsertFarm(farm: Farm): Promise<void> {
  const { error } = await supabase.from('farms').upsert(
    { id: farm.uid, data: farm },
    { onConflict: 'id' }
  );
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------

export async function fetchInventory(uid: string): Promise<UserInventory | null> {
  const { data, error } = await supabase
    .from('inventory')
    .select('data')
    .eq('data->>uid', uid)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToDoc<UserInventory>(data) : null;
}

export async function upsertInventory(inventory: UserInventory): Promise<void> {
  const { error } = await supabase.from('inventory').upsert(
    { id: inventory.uid, data: inventory },
    { onConflict: 'id' }
  );
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Marketplace
// ---------------------------------------------------------------------------

const MARKETPLACE_MAX_ITEMS = 100;

export async function fetchMarketplaceListings(): Promise<MarketplaceListing[]> {
  const { data, error } = await supabase
    .from('marketplace_listings')
    .select('data')
    .eq('data->>status', 'active')
    .order('data->>listedAt', { ascending: false })
    .limit(MARKETPLACE_MAX_ITEMS);
  if (error) throw error;
  return (data ?? []).map((row) => rowToDoc<MarketplaceListing>(row));
}

// ---------------------------------------------------------------------------
// Withdrawals
// ---------------------------------------------------------------------------

export async function fetchWithdrawals(uid: string): Promise<Withdrawal[]> {
  const { data, error } = await supabase
    .from('withdrawals')
    .select('data')
    .eq('data->>uid', uid)
    .order('data->>createdAt', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => rowToDoc<Withdrawal>(row));
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export async function fetchNotifications(uid: string): Promise<UserNotification[]> {
  const { data, error } = await supabase
    .from('user_notifications')
    .select('data')
    .eq('data->>uid', uid)
    .order('data->>createdAt', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => rowToDoc<UserNotification>(row));
}

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

export async function fetchTransactions(uid: string): Promise<UserTransaction[]> {
  const { data, error } = await supabase
    .from('user_transactions')
    .select('data')
    .eq('data->>uid', uid)
    .order('data->>createdAt', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => rowToDoc<UserTransaction>(row));
}

// ---------------------------------------------------------------------------
// Crypto deposits
// ---------------------------------------------------------------------------

export async function fetchCryptoDeposits(uid: string): Promise<CryptoDeposit[]> {
  const { data, error } = await supabase
    .from('crypto_deposits')
    .select('data')
    .eq('data->>uid', uid)
    .order('data->>createdAt', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => rowToDoc<CryptoDeposit>(row));
}

// ---------------------------------------------------------------------------
// Config (tabla clave-valor global)
// ---------------------------------------------------------------------------

export async function fetchConfig<T = unknown>(key: string): Promise<T | null> {
  const { data, error } = await supabase
    .from('config')
    .select('value')
    .eq('key', key)
    .maybeSingle();
  if (error) throw error;
  return data ? (data.value as T) : null;
}

// ---------------------------------------------------------------------------
// Suscripciones en tiempo real (Supabase Realtime)
// ---------------------------------------------------------------------------

let realtimeSeq = 0;

/** Milisegundos de trailing debounce para refetch tras eventos Realtime.
 *  Evita ráfagas de peticiones cuando hay cambios frecuentes (minería, MetaBot),
 *  reduciendo egress sin sacrificar reactividad. */
const REALTIME_DEBOUNCE_MS = 500;

export function subscribeToTable(
  table: string,
  filterColumn: string,
  filterValue: string,
  onChange: () => void
): () => void {
  // Nombre único por suscripción para evitar reutilizar un canal ya suscrito
  // (supabase.channel reutiliza el canal si existe el mismo topic).
  const name = `rt-${table}-${filterValue}-${++realtimeSeq}`;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const channel = supabase
    .channel(name)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table, filter: `${filterColumn}=eq.${filterValue}` },
      () => {
        // Trailing debounce: re-fetch una sola vez tras el último cambio.
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          debounceTimer = null;
          onChange();
        }, REALTIME_DEBOUNCE_MS);
      }
    )
    .subscribe();
  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    void supabase.removeChannel(channel);
  };
}

export default {
  fetchUser,
  fetchUserByEmail,
  upsertUser,
  fetchFarm,
  upsertFarm,
  fetchInventory,
  upsertInventory,
  fetchMarketplaceListings,
  fetchWithdrawals,
  fetchNotifications,
  fetchTransactions,
  fetchCryptoDeposits,
    fetchConfig,
    subscribeToTable,
  };
