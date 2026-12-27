import { createHash } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { contactSchema } from '@room/shared';
import type { Env } from '../env.ts';
import { secretDb } from '../plugins/auth.ts';
import { ApiError } from '../plugins/errors.ts';

export function contactRoutes(app: FastifyInstance, env: Env) {
  const db = secretDb(env);

  app.post('/api/contact', async (req, reply) => {
    const body = contactSchema.parse(req.body);
    if (body.website) return reply.code(201).send({ ok: true }); // a bot filled the trap
    if (!db || !env.RATE_LIMIT_SALT) throw new ApiError(503, 'not_ready', 'Messages are not switched on yet.');

    if (env.TURNSTILE_SECRET_KEY) {
      const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: String((req.body as Record<string, unknown>)['turnstile'] ?? '') }),
      }).then((x) => x.json() as Promise<{ success: boolean }>);
      if (!r.success) throw new ApiError(400, 'challenge', 'Please complete the check and try again.');
    }

    // Salted hash only: the address itself is never stored.
    const key = 'contact:' + createHash('sha256').update(env.RATE_LIMIT_SALT + req.ip).digest('hex');
    const limit = await db.rpc('take_rate_limit', { p_key: key, p_max: 5, p_seconds: 3600 });
    if (limit.error) throw new ApiError(502, 'database', 'The message could not be sent. Try again.');
    if (!limit.data) throw new ApiError(429, 'too_many', 'Too many messages this hour. Please try again later.');

    const { name, reply_to, topic, message } = body;
    const { error } = await db.from('contact_messages').insert({ name, reply_to, topic, message });
    if (error) throw new ApiError(502, 'database', 'The message could not be sent. Try again.');

    if (env.RESEND_API_KEY && env.RESEND_FROM && env.NOTIFY_EMAIL) {
      // The message is already saved, so a failed alert must not fail the request.
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: env.RESEND_FROM, to: env.NOTIFY_EMAIL, subject: `New message: ${topic}`, text: `${name} (${reply_to})\n\n${message}` }),
        signal: AbortSignal.timeout(5000),
      }).then((r) => { if (!r.ok) req.log.warn({ status: r.status }, 'email alert failed'); }, (e) => req.log.warn(e, 'email alert failed'));
    }
    return reply.code(201).send({ ok: true });
  });
}
