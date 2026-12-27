import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
type PgError = { code?: string; message: string };
/** Turns a database error into something an admin can act on. */
export function dbError(e: PgError): ApiError {
  if (e.code === '23505') return new ApiError(409, 'duplicate', 'That web address name (slug) is already used.');
  if (e.code === '23514') return new ApiError(400, 'rule', 'Tick the permission box before publishing, and check every field.');
  if (e.code === '42501') return new ApiError(403, 'forbidden', 'You do not have access to this.');
  if (e.code === 'PGRST116') return new ApiError(404, 'not_found', 'Not found.');
  return new ApiError(502, 'database', 'The database did not answer. Try again.');
}
export function errors(app: FastifyInstance) {
  app.setErrorHandler((err: Error & { statusCode?: number }, req, reply) => {
    if (err instanceof ApiError) return reply.code(err.status).send({ error: { code: err.code, message: err.message } });
    if (err instanceof ZodError) {
      const i = err.issues[0]!;
      return reply.code(400).send({ error: { code: 'invalid', message: i.message, field: i.path.join('.') } });
    }
    const status = err.statusCode && err.statusCode < 500 ? err.statusCode : 500;
    if (status === 500) req.log.error(err);
    return reply.code(status).send({ error: { code: status === 500 ? 'server' : 'bad_request', message: status === 500 ? 'Something went wrong.' : err.message } });
  });
  app.setNotFoundHandler((_q, reply) => reply.code(404).send({ error: { code: 'not_found', message: 'Not found.' } }));
}
