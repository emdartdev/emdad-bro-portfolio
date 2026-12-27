import type { FastifyInstance } from 'fastify';
import { contentSchema, projectDetailSchema } from '@room/shared';
import type { Env } from '../env.ts';
import { publicDb } from '../plugins/auth.ts';
import { ApiError, dbError } from '../plugins/errors.ts';

const CACHE = 'public, s-maxage=60, stale-while-revalidate=600';

export function publicRoutes(app: FastifyInstance, env: Env) {
  const db = publicDb(env);

  app.get('/api/content', async (_req, reply) => {
    const all = (t: string) => db.from(t).select('*').order('sort_order');
    const [s, ventures, categories, projects, games, tracks, frames] = await Promise.all([
      db.from('site_settings').select('*').single(), all('ventures'), all('project_categories'),
      all('projects'), all('games'), all('tracks'), db.from('room_frames').select('*').order('slot'),
    ]);
    for (const r of [s, ventures, categories, projects, games, tracks, frames]) if (r.error) throw dbError(r.error);
    reply.header('cache-control', CACHE);
    return contentSchema.parse({
      settings: s.data, ventures: ventures.data, categories: categories.data, projects: projects.data,
      games: games.data, tracks: tracks.data, frames: frames.data,
    });
  });

  app.get<{ Params: { category: string; slug: string } }>('/api/projects/:category/:slug', async (req, reply) => {
    const { data, error } = await db.from('projects')
      .select('*, project_categories!inner(slug), project_media(*)')
      .eq('project_categories.slug', req.params.category).eq('slug', req.params.slug).maybeSingle();
    if (error) throw dbError(error);
    if (!data) throw new ApiError(404, 'not_found', 'No project with that address.');
    reply.header('cache-control', CACHE);
    const media = [...data.project_media].sort((a, b) => a.sort_order - b.sort_order);
    return projectDetailSchema.parse({ project: data, media });
  });

  app.get('/api/health', async (_req, reply) => {
    const { error } = await db.from('project_categories').select('id').limit(1);
    reply.header('cache-control', 'no-store');
    if (error) throw dbError(error);
    return { ok: true };
  });
}
