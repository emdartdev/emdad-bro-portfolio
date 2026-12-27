import type { AdminResource } from '@room/shared';
import { createClient } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { request, RequestError } from '../lib/api.ts';

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL || 'http://localhost', import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'missing', { auth: { storageKey: 'room-admin' } });

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession(); if (!data.session) throw new RequestError('Please sign in again.', 401);
  return request<T>(`/api/admin/${path}`, { method, headers: { authorization: `Bearer ${data.session.access_token}` }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
export const useRows = <T,>(r: AdminResource, query = '') => useQuery({ queryKey: ['admin', r, query], queryFn: () => api<T[]>(`${r}${query}`) });
export function useRefresh() { const q = useQueryClient(); return (r: AdminResource) => q.invalidateQueries({ queryKey: ['admin', r] }); }

const WIDTHS = [480, 1080, 2160] as const;
export type Uploaded = { path: string; width: number; height: number };
/** Redraws the picture at three sizes. Redrawing also drops hidden data such as where a photo was taken. */
export async function uploadImage(file: File): Promise<Uploaded> {
  if (!/^image\/(png|jpeg|webp|avif)$/.test(file.type)) throw new Error('Use a PNG, JPEG, WebP or AVIF picture.');
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('This picture could not be read.'); });
  const blobs = await Promise.all(WIDTHS.map(async (w) => {
    const k = Math.min(1, w / bmp.width), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', w > 1080 ? 0.86 : 0.84)); if (!b) throw new Error('This picture is too large to prepare.'); if (b.size > 10 * 1024 ** 2) throw new Error('This picture is over 10 MB after resizing.'); return b;
  }));
  const { files } = await api<{ files: { path: string; token: string }[] }>('uploads', 'POST', { bucket: 'images', ext: 'webp', name: file.name.replace(/\.\w+$/, '').slice(0, 80), widths: WIDTHS });
  await Promise.all(files.map(async (f, i) => { const { error } = await supabase.storage.from('images').uploadToSignedUrl(f.path, f.token, blobs[i]!, { contentType: blobs[i]!.type, cacheControl: '31536000' }); if (error) throw new Error('The upload stopped. Try again.'); }));
  const size = { width: bmp.width, height: bmp.height }; bmp.close(); return { path: files[1]!.path, ...size };
}
export async function uploadAudio(picked: File): Promise<{ path: string; duration: number }> {
  // Windows calls some MP3 files .mpeg and reports them as video, so the type is set from the name.
  const ext = /\.m4a$/i.test(picked.name) ? 'm4a' : /\.(mp3|mpeg|mpga)$/i.test(picked.name) ? 'mp3' : null; if (!ext) throw new Error('Use an MP3 or M4A file.'); const file = new File([picked], picked.name, { type: ext === 'mp3' ? 'audio/mpeg' : 'audio/mp4' }); if (file.size > 20 * 1024 ** 2) throw new Error('This song is over 20 MB.');
  const url = URL.createObjectURL(file), duration = await new Promise<number>((ok, no) => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => ok(Math.max(1, Math.round(a.duration))); a.onerror = () => no(new Error('This song could not be read.')); a.src = url; }).finally(() => URL.revokeObjectURL(url));
  const { files } = await api<{ files: { path: string; token: string }[] }>('uploads', 'POST', { bucket: 'audio', ext, name: file.name.replace(/\.\w+$/, '').slice(0, 80) }), f = files[0]!;
  const { error } = await supabase.storage.from('audio').uploadToSignedUrl(f.path, f.token, file, { contentType: file.type, cacheControl: '31536000' }); if (error) throw new Error('The upload stopped. Try again.'); return { path: f.path, duration };
}
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
