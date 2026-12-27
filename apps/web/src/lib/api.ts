import { contentSchema, fallbackContent, projectDetailSchema, type Contact, type Content, type ProjectDetail } from '@room/shared';

const BASE = import.meta.env.VITE_API_URL || '';
const FILES = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public`;

export class RequestError extends Error {
  constructor(message: string, public status = 0, public code = 'network', public field = '') { super(message); }
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      ...init, headers: { ...(init.body ? { 'content-type': 'application/json' } : {}), ...init.headers },
      signal: init.signal ?? AbortSignal.timeout(12000),
    });
  } catch { throw new RequestError('Could not connect. Check your internet and try again.'); }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new RequestError(body?.error?.message ?? 'Something went wrong. Try again.', res.status, body?.error?.code, body?.error?.field);
  if (body === null) throw new RequestError('The server sent an unreadable answer.', res.status);
  return body as T;
}

export const getContent = async (): Promise<Content> => contentSchema.parse(await request('/api/content'));
export const getProject = async (c: string, s: string): Promise<ProjectDetail> =>
  projectDetailSchema.parse(await request(`/api/projects/${encodeURIComponent(c)}/${encodeURIComponent(s)}`));
export const sendContact = (b: Contact) => request<{ ok: true }>('/api/contact', { method: 'POST', body: JSON.stringify(b) });

let baked: Content | null = null;
/** Content baked into the page at build time, so the first paint needs no request. Read once: the same answer each time, or every page that asks would start over without end. */
export function bakedContent(): Content {
  if (typeof document === 'undefined') return fallbackContent;
  if (baked) return baked;
  try {
    const t = document.getElementById('content')?.textContent;
    baked = t ? contentSchema.parse(JSON.parse(t)) : fallbackContent;
  } catch { baked = fallbackContent; }
  return baked;
}

export type ImageWidth = 480 | 1080 | 2160;
/** A path that starts with / is a file of the site itself (public/); anything else is an upload in storage. */
const fileUrl = (bucket: string, path: string) => (path.startsWith('/') ? typeof location === 'undefined' ? path : location.origin + path : `${FILES}/${bucket}/${path}`);
/** Uploads are stored as name-480.webp, name-1080.webp and name-2160.webp; the database keeps the 1080 one. */
export function imageUrl(path: string | null | undefined, width: ImageWidth = 1080): string | null {
  return path ? fileUrl('images', path.replace(/-1080\.webp$/, `-${width}.webp`)) : null;
}
export const audioUrl = (path: string) => fileUrl('audio', path);
export const whatsappUrl = (n: string) => `https://wa.me/${n.replace(/\D/g, '')}`;
