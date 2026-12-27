import { buildApp } from './app.ts';
await buildApp().listen({ port: Number(process.env['PORT'] ?? 8787), host: process.env['HOST'] ?? '127.0.0.1' });
