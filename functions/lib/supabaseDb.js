"use strict";
/**
 * Adaptador Firestore→Postgres (Supabase).
 *
 * Imita la API de Firestore (collection/doc/get/set/update/delete/add,
 * where/orderBy/limit, runTransaction, batch) pero ejecuta SQL sobre
 * Postgres de Supabase. Permite migrar la capa de datos sin reescribir
 * las 90 Cloud Functions.
 *
 * Mapeo de colecciones → tablas:
 *   users                → public.users
 *   farms                → public.farms
 *   inventory            → public.inventory
 *   marketplace_listings → public.marketplace_listings
 *   economy_ledger       → public.economy_ledger
 *   withdrawals           → public.withdrawals
 *   crypto_deposits      → public.crypto_deposits
 *   referral_relations   → public.referral_relations
 *   user_notifications   → public.user_notifications
 *   user_transactions    → public.user_transactions
 *   farm_job_requests    → public.farm_job_requests
 *   farm_job_assignments → public.farm_job_assignments
 *   config               → public.config
 *
 * Los documentos se serializan como JSONB en una columna `data` (excepto
 * `users` que tiene columnas tipadas para auth_uid/email/balance).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = exports.WriteBatch = exports.Transaction = exports.CollectionReference = exports.DocumentSnapshot = exports.DocumentReference = exports.QuerySnapshot = exports.Query = void 0;
exports.isSupabaseConfigured = isSupabaseConfigured;
exports.closeSupabasePool = closeSupabasePool;
const pg_1 = require("pg");
const v2_1 = require("firebase-functions/v2");
// ---------------------------------------------------------------------------
// Configuración
// ---------------------------------------------------------------------------
const SUPABASE_HOST = process.env.SUPABASE_HOST ?? 'aws-0-us-west-2.pooler.supabase.com';
const SUPABASE_PORT = Number(process.env.SUPABASE_PORT ?? 6543);
const SUPABASE_USER = process.env.SUPABASE_USER ?? 'postgres.hmtfrtxjybdygpciuzfs';
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD ?? '';
const SUPABASE_DB = process.env.SUPABASE_DB ?? 'postgres';
let pool = null;
function getPool() {
    if (!pool) {
        pool = new pg_1.Pool({
            host: SUPABASE_HOST,
            port: SUPABASE_PORT,
            user: SUPABASE_USER,
            password: SUPABASE_PASSWORD,
            database: SUPABASE_DB,
            ssl: { rejectUnauthorized: false },
            max: 5,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 10000,
        });
        pool.on('error', (err) => {
            v2_1.logger.error('supabaseDb pool error', err);
        });
    }
    return pool;
}
function isSupabaseConfigured() {
    return Boolean(SUPABASE_PASSWORD);
}
// ---------------------------------------------------------------------------
// Mapeo colección → tabla
// ---------------------------------------------------------------------------
const COLLECTION_TABLE = {
    users: 'public.users',
    farms: 'public.farms',
    inventory: 'public.inventory',
    marketplace_listings: 'public.marketplace_listings',
    economy_ledger: 'public.economy_ledger',
    withdrawals: 'public.withdrawals',
    crypto_deposits: 'public.crypto_deposits',
    referral_relations: 'public.referral_relations',
    user_notifications: 'public.user_notifications',
    user_transactions: 'public.user_transactions',
    farm_job_requests: 'public.farm_job_requests',
    farm_job_assignments: 'public.farm_job_assignments',
    config: 'public.config',
};
/** Tablas cuyo PK no se llama `id` (config usa `key`). */
const ID_COLUMN = {
    config: 'key',
};
/** Columnas extra NOT NULL que el adaptador debe llenar (config.value). */
const EXTRA_COLUMNS = {
    config: ['value'],
};
function idColumnFor(collection) {
    return ID_COLUMN[collection] ?? 'id';
}
function extraColumnsFor(collection) {
    return EXTRA_COLUMNS[collection] ?? [];
}
function tableFor(collection) {
    const table = COLLECTION_TABLE[collection];
    if (!table) {
        throw new Error(`supabaseDb: colección no mapeada: ${collection}`);
    }
    return table;
}
// ---------------------------------------------------------------------------
// Serialización de valores
// ---------------------------------------------------------------------------
/** Convierte un valor JS a JSON (para columnas jsonb). */
function toJson(value) {
    if (value === undefined)
        return undefined;
    return value;
}
/** Convierte un documento Firestore (con campos anidados) a objeto plano. */
function docToRow(doc) {
    const row = {};
    for (const [key, value] of Object.entries(doc)) {
        if (value === undefined)
            continue;
        row[key] = toJson(value);
    }
    return row;
}
/** Convierte una fila SQL a documento Firestore (con id). */
function rowToDoc(row, idField = 'id') {
    const doc = { ...row };
    const id = row[idField];
    if (id !== undefined && id !== null) {
        doc.id = String(id);
    }
    delete doc[idField];
    return doc;
}
class Query {
    constructor(collection, wheres = [], orderBys = [], limitValue = null) {
        this.collection = collection;
        this.wheres = wheres;
        this.orderBys = orderBys;
        this.limitValue = limitValue;
    }
    where(field, op, value) {
        return new Query(this.collection, [...this.wheres, { field, op, value }], this.orderBys, this.limitValue);
    }
    orderBy(field, direction = 'asc') {
        return new Query(this.collection, this.wheres, [...this.orderBys, { field, direction }], this.limitValue);
    }
    limit(n) {
        return new Query(this.collection, this.wheres, this.orderBys, n);
    }
    async get() {
        const table = tableFor(this.collection);
        const params = [];
        const conditions = [];
        for (const w of this.wheres) {
            const field = w.field;
            const op = mapOperator(w.op);
            params.push(w.value);
            conditions.push(`data->>'${field}' ${op} $${params.length}`);
        }
        const idCol = idColumnFor(this.collection);
        let sql = `SELECT ${idCol}, data FROM ${table}`;
        if (conditions.length > 0)
            sql += ` WHERE ${conditions.join(' AND ')}`;
        if (this.orderBys.length > 0) {
            const orderSql = this.orderBys
                .map((o) => `data->>'${o.field}' ${o.direction === 'desc' ? 'DESC' : 'ASC'}`)
                .join(', ');
            sql += ` ORDER BY ${orderSql}`;
        }
        if (this.limitValue !== null)
            sql += ` LIMIT ${this.limitValue}`;
        const result = await getPool().query(sql, params);
        const docs = result.rows.map((row) => {
            const data = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
            return { id: String(row[idCol]), data: { ...data, id: String(row[idCol]) } };
        });
        return new QuerySnapshot(docs);
    }
}
exports.Query = Query;
class QuerySnapshot {
    constructor(items) {
        this.items = items;
    }
    get docs() {
        return this.items.map((item) => ({
            id: item.id,
            data: () => item.data,
        }));
    }
    get size() {
        return this.items.length;
    }
    get empty() {
        return this.items.length === 0;
    }
    forEach(cb) {
        this.docs.forEach(cb);
    }
}
exports.QuerySnapshot = QuerySnapshot;
class DocumentReference {
    constructor(collectionName, docId) {
        this.collectionName = collectionName;
        this.docId = docId;
    }
    get id() {
        return this.docId;
    }
    get path() {
        return `${this.collectionName}/${this.docId}`;
    }
    get collection() {
        return this.collectionName;
    }
    async get() {
        const table = tableFor(this.collection);
        const idCol = idColumnFor(this.collection);
        const result = await getPool().query(`SELECT ${idCol}, data FROM ${table} WHERE ${idCol} = $1`, [this.docId]);
        if (result.rows.length === 0) {
            return new DocumentSnapshot(this.docId, null);
        }
        const row = result.rows[0];
        const data = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
        return new DocumentSnapshot(this.docId, { ...data, id: String(row[idCol]) });
    }
    async set(data, options) {
        const table = tableFor(this.collection);
        const idCol = idColumnFor(this.collection);
        const extras = extraColumnsFor(this.collection);
        const existing = options?.merge ? await this.get() : null;
        const merged = existing?.exists ? { ...existing.data(), ...data } : data;
        const json = JSON.stringify(docToRow(merged));
        const extraCols = extras.length > 0 ? `, ${extras.join(', ')}` : '';
        const extraVals = extras.length > 0 ? `, ${extras.map((_, i) => `$${i + 3}::jsonb`).join(', ')}` : '';
        const extraParams = extras.map((col) => JSON.stringify(merged[col] ?? merged));
        await getPool().query(`INSERT INTO ${table} (${idCol}, data${extraCols}) VALUES ($1, $2::jsonb${extraVals})
       ON CONFLICT (${idCol}) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`, [this.docId, json, ...extraParams]);
    }
    async update(data) {
        const table = tableFor(this.collection);
        const idCol = idColumnFor(this.collection);
        const existing = await this.get();
        if (!existing.exists) {
            throw new Error(`supabaseDb: documento no existe: ${this.path}`);
        }
        const merged = { ...existing.data(), ...data };
        const json = JSON.stringify(docToRow(merged));
        await getPool().query(`UPDATE ${table} SET data = $2::jsonb, updated_at = extract(epoch from now()) * 1000 WHERE ${idCol} = $1`, [this.docId, json]);
    }
    async delete() {
        const table = tableFor(this.collection);
        const idCol = idColumnFor(this.collection);
        await getPool().query(`DELETE FROM ${table} WHERE ${idCol} = $1`, [this.docId]);
    }
}
exports.DocumentReference = DocumentReference;
class DocumentSnapshot {
    constructor(docId, docData) {
        this.docId = docId;
        this.docData = docData;
    }
    get id() {
        return this.docId;
    }
    get exists() {
        return this.docData !== null;
    }
    data() {
        return this.docData ?? {};
    }
}
exports.DocumentSnapshot = DocumentSnapshot;
class CollectionReference {
    constructor(collection) {
        this.collection = collection;
    }
    get id() {
        return this.collection;
    }
    doc(docId) {
        const id = docId ?? generateId();
        return new DocumentReference(this.collection, id);
    }
    async add(data) {
        const ref = this.doc();
        await ref.set(data);
        return ref;
    }
    where(field, op, value) {
        return new Query(this.collection).where(field, op, value);
    }
    orderBy(field, direction = 'asc') {
        return new Query(this.collection).orderBy(field, direction);
    }
    limit(n) {
        return new Query(this.collection).limit(n);
    }
}
exports.CollectionReference = CollectionReference;
// ---------------------------------------------------------------------------
// Transacciones
// ---------------------------------------------------------------------------
class Transaction {
    constructor() {
        this.ops = [];
        this.reads = [];
    }
    async get(ref) {
        const existing = this.reads.find((r) => r.ref.path === ref.path);
        if (existing)
            return existing.result;
        const snap = await ref.get();
        this.reads.push({ ref, result: snap });
        return snap;
    }
    set(ref, data) {
        this.ops.push({ type: 'set', ref, data });
        return this;
    }
    update(ref, data) {
        this.ops.push({ type: 'update', ref, data });
        return this;
    }
    delete(ref) {
        this.ops.push({ type: 'delete', ref });
        return this;
    }
    async commit() {
        const client = await getPool().connect();
        try {
            await client.query('BEGIN');
            for (const op of this.ops) {
                const table = tableFor(op.ref.collection);
                const idCol = idColumnFor(op.ref.collection);
                if (op.type === 'set') {
                    const json = JSON.stringify(docToRow(op.data ?? {}));
                    const extras = extraColumnsFor(op.ref.collection);
                    const extraCols = extras.length > 0 ? `, ${extras.join(', ')}` : '';
                    const extraVals = extras.length > 0 ? `, ${extras.map((_, i) => `$${i + 3}::jsonb`).join(', ')}` : '';
                    const extraParams = extras.map((col) => JSON.stringify((op.data ?? {})[col] ?? op.data));
                    await client.query(`INSERT INTO ${table} (${idCol}, data${extraCols}) VALUES ($1, $2::jsonb${extraVals})
             ON CONFLICT (${idCol}) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`, [op.ref.id, json, ...extraParams]);
                }
                else if (op.type === 'update') {
                    const existing = await client.query(`SELECT data FROM ${table} WHERE ${idCol} = $1`, [op.ref.id]);
                    if (existing.rows.length === 0) {
                        throw new Error(`supabaseDb: documento no existe en transacción: ${op.ref.path}`);
                    }
                    const current = typeof existing.rows[0].data === 'string'
                        ? JSON.parse(existing.rows[0].data)
                        : existing.rows[0].data;
                    const merged = { ...current, ...op.data };
                    const json = JSON.stringify(docToRow(merged));
                    await client.query(`UPDATE ${table} SET data = $2::jsonb, updated_at = extract(epoch from now()) * 1000 WHERE ${idCol} = $1`, [op.ref.id, json]);
                }
                else if (op.type === 'delete') {
                    await client.query(`DELETE FROM ${table} WHERE ${idCol} = $1`, [op.ref.id]);
                }
            }
            await client.query('COMMIT');
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
}
exports.Transaction = Transaction;
// ---------------------------------------------------------------------------
// Batch
// ---------------------------------------------------------------------------
class WriteBatch {
    constructor() {
        this.ops = [];
    }
    set(ref, data, options) {
        this.ops.push({ type: 'set', ref, data, merge: options?.merge });
        return this;
    }
    update(ref, data) {
        this.ops.push({ type: 'update', ref, data });
        return this;
    }
    delete(ref) {
        this.ops.push({ type: 'delete', ref });
        return this;
    }
    async commit() {
        const client = await getPool().connect();
        try {
            await client.query('BEGIN');
            for (const op of this.ops) {
                const table = tableFor(op.ref.collection);
                const idCol = idColumnFor(op.ref.collection);
                if (op.type === 'set') {
                    const json = JSON.stringify(docToRow(op.data ?? {}));
                    const extras = extraColumnsFor(op.ref.collection);
                    const extraCols = extras.length > 0 ? `, ${extras.join(', ')}` : '';
                    const extraVals = extras.length > 0 ? `, ${extras.map((_, i) => `$${i + 3}::jsonb`).join(', ')}` : '';
                    const extraParams = extras.map((col) => JSON.stringify((op.data ?? {})[col] ?? op.data));
                    await client.query(`INSERT INTO ${table} (${idCol}, data${extraCols}) VALUES ($1, $2::jsonb${extraVals})
             ON CONFLICT (${idCol}) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`, [op.ref.id, json, ...extraParams]);
                }
                else if (op.type === 'update') {
                    const existing = await client.query(`SELECT data FROM ${table} WHERE ${idCol} = $1`, [op.ref.id]);
                    if (existing.rows.length === 0) {
                        throw new Error(`supabaseDb: documento no existe en batch: ${op.ref.path}`);
                    }
                    const current = typeof existing.rows[0].data === 'string'
                        ? JSON.parse(existing.rows[0].data)
                        : existing.rows[0].data;
                    const merged = { ...current, ...op.data };
                    const json = JSON.stringify(docToRow(merged));
                    await client.query(`UPDATE ${table} SET data = $2::jsonb, updated_at = extract(epoch from now()) * 1000 WHERE ${idCol} = $1`, [op.ref.id, json]);
                }
                else if (op.type === 'delete') {
                    await client.query(`DELETE FROM ${table} WHERE ${idCol} = $1`, [op.ref.id]);
                }
            }
            await client.query('COMMIT');
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
}
exports.WriteBatch = WriteBatch;
// ---------------------------------------------------------------------------
// API principal
// ---------------------------------------------------------------------------
exports.db = {
    collection(name) {
        return new CollectionReference(name);
    },
    async runTransaction(fn) {
        const tx = new Transaction();
        const result = await fn(tx);
        await tx.commit();
        return result;
    },
    batch() {
        return new WriteBatch();
    },
    async getAll(...refs) {
        return Promise.all(refs.map((r) => r.get()));
    },
};
// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function mapOperator(op) {
    switch (op) {
        case '==': return '=';
        case '!=': return '!=';
        case '>': return '>';
        case '>=': return '>=';
        case '<': return '<';
        case '<=': return '<=';
        case 'array-contains': return '@>';
        case 'in': return '= ANY($n::text[])';
        default: return '=';
    }
}
function generateId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
/** Cierra el pool (para tests o shutdown). */
async function closeSupabasePool() {
    if (pool) {
        await pool.end();
        pool = null;
    }
}
//# sourceMappingURL=supabaseDb.js.map