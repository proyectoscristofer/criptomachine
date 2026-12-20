/// <reference lib="deno.ns" />
// Helper de base de datos para Edge Functions (Deno).
// Usa el cliente nativo de Postgres de Deno (deno-postgres) con la
// connection string de Supabase.

const connectionString = Deno.env.get('DATABASE_URL') ?? '';

export function isDbConfigured(): boolean {
  return Boolean(connectionString);
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  if (!connectionString) {
    throw new Error('DATABASE_URL no configurada');
  }
  const { Client } = await import('https://deno.land/x/postgres@v0.19.3/mod.ts');
  const client = new Client(connectionString);
  await client.connect();
  try {
    const result = await client.queryObject<T>(sql, params);
    return result.rows;
  } finally {
    await client.end();
  }
}

/** Ejecuta una transacción con múltiples queries. */
export async function transaction<T>(
  fn: (exec: (sql: string, params?: unknown[]) => Promise<Array<Record<string, unknown>>>) => Promise<T>
): Promise<T> {
  if (!connectionString) {
    throw new Error('DATABASE_URL no configurada');
  }
  const { Client } = await import('https://deno.land/x/postgres@v0.19.3/mod.ts');
  const client = new Client(connectionString);
  await client.connect();
  try {
    await client.queryObject('BEGIN');
    const exec = async (sql: string, params: unknown[] = []) => {
      const r = await client.queryObject(sql, params);
      return r.rows as Array<Record<string, unknown>>;
    };
    const result = await fn(exec);
    await client.queryObject('COMMIT');
    return result;
  } catch (err) {
    await client.queryObject('ROLLBACK');
    throw err;
  } finally {
    await client.end();
  }
}

/** La tabla config usa key/value en lugar de id/data. */
function isConfigTable(table: string): boolean {
  return table.replace(/^public\./, '') === 'config';
}

/** Lee un documento por id (columna data jsonb). */
export async function getDoc<T = Record<string, unknown>>(
  table: string,
  id: string
): Promise<T | null> {
  if (isConfigTable(table)) {
    const rows = await query<{ value: T }>(
      `SELECT value FROM ${table} WHERE key = $1`,
      [id]
    );
    return rows.length > 0 ? rows[0].value : null;
  }
  const rows = await query<{ data: T }>(
    `SELECT data FROM ${table} WHERE id = $1`,
    [id]
  );
  return rows.length > 0 ? rows[0].data : null;
}

/** Escribe un documento (upsert por id). */
export async function setDoc(
  table: string,
  id: string,
  data: Record<string, unknown>
): Promise<void> {
  if (isConfigTable(table)) {
    await query(
      `INSERT INTO ${table} (key, value) VALUES ($1, $2::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = extract(epoch from now()) * 1000`,
      [id, JSON.stringify(data)]
    );
    return;
  }
  await query(
    `INSERT INTO ${table} (id, data) VALUES ($1, $2::jsonb)
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
    [id, JSON.stringify(data)]
  );
}

/** Actualiza parcialmente un documento. */
export async function updateDoc(
  table: string,
  id: string,
  patch: Record<string, unknown>
): Promise<void> {
  const existing = await getDoc<Record<string, unknown>>(table, id);
  if (!existing) throw new Error(`Documento no existe: ${table}/${id}`);
  await setDoc(table, id, { ...existing, ...patch });
}

/** Elimina un documento. */
export async function deleteDoc(table: string, id: string): Promise<void> {
  await query(`DELETE FROM ${table} WHERE id = $1`, [id]);
}

/** Query con filtro sobre data->>campo. */
export async function queryWhere<T = Record<string, unknown>>(
  table: string,
  field: string,
  value: unknown,
  options?: { orderBy?: string; orderDir?: 'asc' | 'desc'; limit?: number }
): Promise<T[]> {
  let sql = `SELECT data FROM ${table} WHERE data->>'${field}' = $1`;
  const params: unknown[] = [value];
  if (options?.orderBy) {
    sql += ` ORDER BY data->>'${options.orderBy}' ${options.orderDir === 'desc' ? 'DESC' : 'ASC'}`;
  }
  if (options?.limit) {
    sql += ` LIMIT ${options.limit}`;
  }
  const rows = await query<{ data: T }>(sql, params);
  return rows.map((r) => r.data);
}
