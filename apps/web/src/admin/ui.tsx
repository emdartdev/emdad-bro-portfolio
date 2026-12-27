import type { AdminResource } from '@room/shared';
import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { imageUrl } from '../lib/api.ts';
import { api, uploadImage, useRefresh, type Uploaded } from './client.ts';

export const input = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 min-h-11 focus:border-teal-700 aria-invalid:border-red-600';
export function Button({ kind = 'plain', ...p }: { kind?: 'plain' | 'main' | 'danger' } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const c = { plain: 'border border-slate-300 bg-white hover:bg-slate-100', main: 'bg-slate-900 text-white hover:bg-slate-700', danger: 'border border-red-300 bg-white text-red-700 hover:bg-red-50' }[kind];
  return <button type="button" {...p} className={`min-h-11 rounded-md px-4 py-2 font-medium disabled:opacity-50 ${c} ${p.className ?? ''}`} />;
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) { const id = useId(); return <div className="grid gap-1"><label htmlFor={id} className="text-sm font-medium text-slate-700">{label}</label>{children(id)}{hint && <p className="text-sm text-slate-600">{hint}</p>}</div>; }
export const Text = ({ label, hint, value, set, ...p }: { label: string; hint?: string; value: string; set: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) => <Field label={label} {...(hint ? { hint } : {})}>{(id) => <input id={id} className={input} value={value} onChange={(e) => set(e.target.value)} {...p} />}</Field>;
export const Area = ({ label, hint, value, set, rows = 5 }: { label: string; hint?: string; value: string; set: (v: string) => void; rows?: number }) => <Field label={label} {...(hint ? { hint } : {})}>{(id) => <textarea id={id} className={input} rows={rows} value={value} onChange={(e) => set(e.target.value)} />}</Field>;
export const Pick = <T extends string>({ label, value, set, options }: { label: string; value: T; set: (v: T) => void; options: readonly (readonly [T, string])[] }) => <Field label={label}>{(id) => <select id={id} className={input} value={value} onChange={(e) => set(e.target.value as T)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}</Field>;
export const Check = ({ label, value, set }: { label: string; value: boolean; set: (v: boolean) => void }) => <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-teal-700" checked={value} onChange={(e) => set(e.target.checked)} />{label}</label>;
export const Badge = ({ on, children }: { on: boolean; children: ReactNode }) => <span className={`rounded-full px-2.5 py-0.5 text-sm ${on ? 'bg-teal-100 text-teal-900' : 'bg-slate-200 text-slate-700'}`}>{children}</span>;
export const Problem = ({ error, retry }: { error: unknown; retry?: () => void }) => error ? <p role="alert" className="flex flex-wrap items-center gap-3 rounded-md bg-red-50 px-4 py-3 text-red-800">{(error as Error).message}{retry && <Button onClick={retry}>Try again</Button>}</p> : null;
export const Head = ({ title, children }: { title: string; children?: ReactNode }) => <div className="mb-6 flex flex-wrap items-center gap-3"><h1 className="mr-auto text-2xl font-semibold">{title}</h1>{children}</div>;

/** Runs one action at a time and keeps its result for display. */
export function useAction() {
  const [s, set] = useState<{ busy: boolean; error: Error | null; done: string }>({ busy: false, error: null, done: '' }), busy = useRef(false);
  const run = async (f: () => Promise<unknown>, done = 'Saved') => { if (busy.current) return false; busy.current = true; set({ busy: true, error: null, done: '' }); try { await f(); set({ busy: false, error: null, done }); return true; } catch (e) { set({ busy: false, error: e as Error, done: '' }); return false; } finally { busy.current = false; } };
  return { ...s, run };
}
export const Status = ({ a }: { a: ReturnType<typeof useAction> }) => <><span role="status" className="text-sm text-slate-600">{a.busy ? 'Working...' : a.done}</span><Problem error={a.error} /></>;
/** Warns before the tab closes with unsaved changes. */
export function useUnsaved(dirty: boolean) { useEffect(() => { if (!dirty) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); }, [dirty]); }

export function ImageField({ label, path, set, onUpload }: { label: string; path: string | null; set: (p: string | null) => void; onUpload?: (u: Uploaded) => void }) {
  const a = useAction(), ref = useRef<HTMLInputElement>(null);
  const take = (f?: File) => { if (f) void a.run(async () => { const u = await uploadImage(f); set(u.path); onUpload?.(u); }, 'Uploaded. Save to keep it.'); };
  return <div className="grid gap-2"><span className="text-sm font-medium text-slate-700">{label}</span>
    <div className="flex flex-wrap items-center gap-4 rounded-md border border-dashed border-slate-400 p-3" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files[0]); }}>
      {path ? <img src={imageUrl(path, 480)!} alt="" className="h-24 max-w-44 rounded object-contain" /> : <span className="text-slate-600">Drop a picture here</span>}
      <Button onClick={() => ref.current?.click()} disabled={a.busy}>{path ? 'Replace' : 'Choose picture'}</Button>{path && <Button onClick={() => set(null)}>Remove</Button>}
      <input ref={ref} type="file" hidden accept="image/png,image/jpeg,image/webp,image/avif" aria-label={label} onChange={(e) => { take(e.target.files?.[0]); e.target.value = ''; }} /></div><Status a={a} /></div>;
}

export function Confirm({ name, what, onYes, onNo }: { name: string; what: string; onYes: () => Promise<unknown>; onNo: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), a = useAction(); useEffect(() => { ref.current!.showModal(); }, []);
  return <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onNo(); }} className="m-auto w-[min(28rem,92vw)] rounded-lg bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-900/50"><h2 className="text-lg font-semibold">Delete "{name}"?</h2><p className="my-3 text-slate-700">This permanently deletes the {what}. It cannot be undone.</p><Problem error={a.error} /><div className="mt-4 flex justify-end gap-3"><Button autoFocus onClick={onNo}>Keep it</Button><Button kind="danger" disabled={a.busy} onClick={() => void a.run(onYes)}>Delete {what}</Button></div></dialog>;
}

type Row = { id?: string; slug?: string };
/** A list whose order is saved: drag the handle, or use the arrow buttons. */
export function Sortable<T extends Row>({ rows, resource, children, name, locked }: { rows: T[]; resource: AdminResource; children: (r: T) => ReactNode; name: (r: T) => string; locked?: boolean }) {
  const key = (r: T) => (r.id ?? r.slug)!, [list, setList] = useState(rows), [drag, setDrag] = useState<number | null>(null), a = useAction(), refresh = useRefresh(); useEffect(() => setList(rows), [rows]);
  const move = (from: number, to: number) => { if (to < 0 || to >= list.length || from === to) return; const n = [...list]; n.splice(to, 0, n.splice(from, 1)[0]!); setList(n); void a.run(() => api('reorder', 'POST', { resource, ids: n.map(key) }), 'Order saved').then((ok) => { if (ok) void refresh(resource); else setList(rows); }); };
  return <><ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">{list.map((r, i) => <li key={key(r)} className={`flex items-center gap-3 px-3 py-2 ${drag === i ? 'opacity-40' : ''}`} onDragOver={(e) => { if (drag !== null) e.preventDefault(); }} onDrop={(e) => { e.preventDefault(); if (drag !== null) move(drag, i); setDrag(null); }}>
    {!locked && <><span draggable onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)} aria-hidden="true" className="cursor-grab px-1 text-xl leading-none text-slate-500 select-none">⠿</span><span className="flex flex-col"><button type="button" disabled={!i || a.busy} aria-label={`Move ${name(r)} up`} className="px-2 disabled:opacity-25" onClick={() => move(i, i - 1)}>▴</button><button type="button" disabled={i === list.length - 1 || a.busy} aria-label={`Move ${name(r)} down`} className="px-2 disabled:opacity-25" onClick={() => move(i, i + 1)}>▾</button></span></>}{children(r)}</li>)}</ul><Status a={a} /></>;
}
