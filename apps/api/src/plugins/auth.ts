import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { FastifyRequest } from 'fastify';
import type { Env } from '../env.ts';
import { ApiError } from './errors.ts';

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
export const publicDb = (env: Env) => createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, opts);
export const secretDb = (env: Env) => env.SUPABASE_SECRET_KEY ? createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, opts) : null;

/** Returns a database client acting as the signed-in admin, never as the server. */
export async function adminDb(env: Env, req: FastifyRequest): Promise<SupabaseClient> {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new ApiError(401, 'signed_out', 'Please sign in.');
  const db = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    ...opts, global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { error } = await db.auth.getUser(token);
  if (error) throw new ApiError(401, 'signed_out', 'Your session has ended. Please sign in again.');
  const { data, error: e2 } = await db.rpc('is_admin');
  if (e2) throw new ApiError(502, 'database', 'The database did not answer. Try again.');
  if (data !== true) throw new ApiError(403, 'forbidden', 'This account is not an admin, or the 6-digit code step is missing.');
  return db;
}
