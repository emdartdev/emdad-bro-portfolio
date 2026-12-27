import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { adminResources, type AdminResource } from '@room/shared';
import { z } from 'zod';
import type { Env } from '../env.ts';
import { adminDb } from '../plugins/auth.ts';
import { ApiError, dbError } from '../plugins/errors.ts';

const uploadSchema = z.object({
  bucket: z.enum(['images', 'audio']),
  ext: z.enum(['webp', 'avif', 'png', 'jpg', 'mp3', 'm4a']),
  name: z.string().max(80).default('file'),
  widths: z.array(z.union([z.literal(480), z.literal(1080), z.literal(2160)])).max(3).default([]),
}).refine((u) => (u.bucket === 'audio') === ['mp3', 'm4a'].includes(u.ext), 'Wrong file type for this place');
const reorderSchema = z.object({
  resource: z.enum(['ventures', 'projects', 'media', 'games', 'tracks']),
  ids: z.array(z.string().max(80)).min(1).max(500),
});

function pick(name: string) {
  if (!Object.hasOwn(adminResources, name)) throw new ApiError(404, 'not_found', 'Not found.');
  const r = adminResources[name as AdminResource];
  return { table: r.table as string, key: r.key, schema: r.schema as z.ZodObject };
}
const can: Record<string, string[]> = {
  create: ['ventures', 'projects', 'media', 'tracks'],
  remove: ['ventures', 'projects', 'media', 'tracks', 'messages'],
};

export function adminRoutes(app: FastifyInstance, env: Env) {
  app.addHook('onRequest', async (req, reply) => {
    if (req.url.startsWith('/api/admin')) reply.header('cache-control', 'no-store');
  });

  app.post('/api/admin/reorder', async (req) => {
    const db = await adminDb(env, req);
    const b = reorderSchema.parse(req.body);
    const { error } = await db.rpc('reorder', { p_table: adminResources[b.resource].table, p_ids: b.ids });
    if (error) throw dbError(error);
    return { ok: true };
  });

  app.post('/api/admin/uploads', async (req) => {
    const db = await adminDb(env, req);
    const b = uploadSchema.parse(req.body);
    const base = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'file';
    const stem = `${base}-${randomBytes(6).toString('hex')}`, names = b.widths.length ? b.widths.map((w) => `${stem}-${w}.${b.ext}`) : [`${stem}.${b.ext}`];
    const files = await Promise.all(names.map(async (path) => {
      const { data, error } = await db.storage.from(b.bucket).createSignedUploadUrl(path);
      if (error) throw new ApiError(502, 'storage', 'Could not prepare the upload. Try again.');
      return { path, token: data.token };
    }));
    return { files };
  });

  app.post('/api/admin/publish', async (req) => {
    await adminDb(env, req);
    if (!env.DEPLOY_HOOK_URL) throw new ApiError(503, 'not_ready', 'Automatic rebuilds are not set up yet. Live content still updates by itself.');
    const r = await fetch(env.DEPLOY_HOOK_URL, { method: 'POST' });
    if (!r.ok) throw new ApiError(502, 'deploy', 'The rebuild did not start.');
    return { ok: true };
  });

  type P = { Params: { resource: string; id?: string }; Querystring: Record<string, string> };

  app.get<P>('/api/admin/:resource', async (req) => {
    const db = await adminDb(env, req);
    const r = pick(req.params.resource);
    let q = db.from(r.table).select('*');
    if (r.table === 'project_media') q = q.eq('project_id', z.uuid().parse(req.query['project_id']));
    if (r.table === 'contact_messages') q = q.order('created_at', { ascending: false }).limit(500);
    else if (r.table === 'room_frames') q = q.order('slot');
    else if (r.table !== 'site_settings') q = q.order('sort_order');
    const { data, error } = await q;
    if (error) throw dbError(error);
    return data;
  });

  app.post<P>('/api/admin/:resource', async (req, reply) => {
    const db = await adminDb(env, req);
    const r = pick(req.params.resource);
    if (!can.create!.includes(req.params.resource)) throw new ApiError(405, 'not_allowed', 'This cannot be created.');
    const { data, error } = await db.from(r.table).insert(r.schema.parse(req.body)).select().single();
    if (error) throw dbError(error);
    return reply.code(201).send(data);
  });

  app.patch<P>('/api/admin/:resource/:id', async (req) => {
    const db = await adminDb(env, req);
    const r = pick(req.params.resource);
    const patch = r.schema.partial().parse(req.body);
    if (!Object.keys(patch).length) throw new ApiError(400, 'invalid', 'Nothing to change.');
    const { data, error } = await db.from(r.table).update(patch).eq(r.key, req.params.id!).select().single();
    if (error) throw dbError(error);
    return data;
  });

  app.delete<P>('/api/admin/:resource/:id', async (req, reply) => {
    const db = await adminDb(env, req);
    const r = pick(req.params.resource);
    if (!can.remove!.includes(req.params.resource)) throw new ApiError(405, 'not_allowed', 'This cannot be deleted.');
    // Media rows vanish with their project, so note their files first.
    const child = r.table === 'projects' ? await db.from('project_media').select('path').eq('project_id', req.params.id!) : { data: [], error: null };
    if (child.error) throw dbError(child.error);
    const { data, error } = await db.from(r.table).delete().eq(r.key, req.params.id!).select();
    if (error) throw dbError(error);
    if (!data.length) throw new ApiError(404, 'not_found', 'Not found.');
    const row = data[0] as Record<string, unknown>, sized = (p: unknown) => (typeof p === 'string' && p ? (/-1080\.webp$/.test(p) ? [480, 1080, 2160].map((w) => p.replace(/-1080\.webp$/, `-${w}.webp`)) : [p]) : []);
    const images = [row['path'], row['cover_path'], row['logo_path'], ...(child.data ?? []).map((m) => m.path)].flatMap(sized), sound = sized(row['audio_path']);
    for (const [bucket, files] of [['images', images], ['audio', sound]] as const) if (files.length) {
      const gone = await db.storage.from(bucket).remove(files);
      if (gone.error) req.log.warn({ files }, 'files left behind after delete'); // the row is gone either way
    }
    return reply.code(204).send();
  });
}
