import cors from '@fastify/cors';
import Fastify from 'fastify';
import { readEnv, type Env } from './env.ts';
import { errors } from './plugins/errors.ts';
import { adminRoutes } from './routes/admin.ts';
import { contactRoutes } from './routes/contact.ts';
import { publicRoutes } from './routes/public.ts';

export function buildApp(env: Env = readEnv(), logger = true) {
  // One proxy (the host's own) sits in front, so only its forwarded address is trusted.
  const app = Fastify({ logger, trustProxy: (_addr, hop) => hop < 1, bodyLimit: 64 * 1024 });
  errors(app);
  app.register(cors, {
    origin: env.WEB_ORIGIN?.split(',') ?? ['http://localhost:5173', 'http://localhost:4173'],
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  });
  publicRoutes(app, env);
  contactRoutes(app, env);
  adminRoutes(app, env);
  return app;
}
