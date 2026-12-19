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
export declare function isSupabaseConfigured(): boolean;
export interface WhereClause {
    field: string;
    op: string;
    value: unknown;
}
export interface OrderByClause {
    field: string;
    direction: 'asc' | 'desc';
}
export declare class Query {
    private collection;
    private wheres;
    private orderBys;
    private limitValue;
    constructor(collection: string, wheres?: WhereClause[], orderBys?: OrderByClause[], limitValue?: number | null);
    where(field: string, op: string, value: unknown): Query;
    orderBy(field: string, direction?: 'asc' | 'desc'): Query;
    limit(n: number): Query;
    get(): Promise<QuerySnapshot>;
}
export declare class QuerySnapshot {
    private items;
    constructor(items: Array<{
        id: string;
        data: Record<string, unknown>;
    }>);
    get docs(): Array<{
        id: string;
        data: () => Record<string, unknown>;
    }>;
    get size(): number;
    get empty(): boolean;
    forEach(cb: (doc: {
        id: string;
        data: () => Record<string, unknown>;
    }) => void): void;
}
export declare class DocumentReference {
    private collectionName;
    private docId;
    constructor(collectionName: string, docId: string);
    get id(): string;
    get path(): string;
    get collection(): string;
    get(): Promise<DocumentSnapshot>;
    set(data: Record<string, unknown>, options?: {
        merge?: boolean;
    }): Promise<void>;
    update(data: Record<string, unknown>): Promise<void>;
    delete(): Promise<void>;
}
export declare class DocumentSnapshot {
    private docId;
    private docData;
    constructor(docId: string, docData: Record<string, unknown> | null);
    get id(): string;
    get exists(): boolean;
    data(): Record<string, unknown>;
}
export declare class CollectionReference {
    private collection;
    constructor(collection: string);
    get id(): string;
    doc(docId?: string): DocumentReference;
    add(data: Record<string, unknown>): Promise<DocumentReference>;
    where(field: string, op: string, value: unknown): Query;
    orderBy(field: string, direction?: 'asc' | 'desc'): Query;
    limit(n: number): Query;
}
export declare class Transaction {
    private ops;
    private reads;
    get(ref: DocumentReference): Promise<DocumentSnapshot>;
    set(ref: DocumentReference, data: Record<string, unknown>): Transaction;
    update(ref: DocumentReference, data: Record<string, unknown>): Transaction;
    delete(ref: DocumentReference): Transaction;
    commit(): Promise<void>;
}
export declare class WriteBatch {
    private ops;
    set(ref: DocumentReference, data: Record<string, unknown>, options?: {
        merge?: boolean;
    }): WriteBatch;
    update(ref: DocumentReference, data: Record<string, unknown>): WriteBatch;
    delete(ref: DocumentReference): WriteBatch;
    commit(): Promise<void>;
}
export declare const db: {
    collection(name: string): CollectionReference;
    runTransaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T>;
    batch(): WriteBatch;
    getAll(...refs: DocumentReference[]): Promise<DocumentSnapshot[]>;
};
/** Cierra el pool (para tests o shutdown). */
export declare function closeSupabasePool(): Promise<void>;
//# sourceMappingURL=supabaseDb.d.ts.map