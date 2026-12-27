import type { Tally } from './job.ts';
/** Worlds are compressed and kept in this browser only. `v` is missing in worlds from the first version, which were smaller. `job` is a building of the story that is not finished yet. */
export type Saved = { v?: 2; data: Uint8Array<ArrayBuffer>; seed: number; at: number; pos: [number, number, number, number, number]; fly: boolean; bar: number[]; job?: { id: string; tally: Tally } | null };
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('blockwright', 1); r.onupgradeneeded = () => r.result.createObjectStore('worlds'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const db = await open(); try { return await new Promise<T>((ok, no) => { const t = db.transaction('worlds', mode), r = f(t.objectStore('worlds')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } }
const pipe = async (b: Uint8Array<ArrayBuffer>, s: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
export const putWorld = async (slot: string, s: Saved) => { const data = await pipe(s.data, new CompressionStream('gzip')); await tx('readwrite', (o) => o.put({ ...s, data }, slot)); };
export const getWorld = async (slot: string): Promise<Saved | null> => { const s = await tx<Saved | undefined>('readonly', (o) => o.get(slot)); return s ? { ...s, data: await pipe(s.data, new DecompressionStream('gzip')) } : null; };
export const dropWorld = (slot: string) => tx('readwrite', (o) => o.delete(slot));
export const listWorlds = async (): Promise<Map<string, number>> => { const [k, v] = await Promise.all([tx('readonly', (o) => o.getAllKeys()), tx<Saved[]>('readonly', (o) => o.getAll())]); return new Map(k.map((x, i) => [String(x), v[i]!.at])); };
