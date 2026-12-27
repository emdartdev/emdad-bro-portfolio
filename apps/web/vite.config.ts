import tailwind from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// The preview sends the same security headers as the live site, so the browser tests cover them. Only the preview reads them: on the host this file may look different during a build.
const liveHeaders = () => {
  const live = JSON.parse(readFileSync('vercel.json', 'utf8')) as { headers: { headers: { key: string; value: string }[] }[] };
  return Object.fromEntries(live.headers[0]!.headers.filter((h) => h.key !== 'Strict-Transport-Security').map((h) => [h.key, h.value]));
};

// On the host two values are enough for both halves of the site: the web app takes the public ones of the API.
for (const k of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']) if (process.env[k]) process.env[`VITE_${k}`] ??= process.env[k];

export default defineConfig(({ isSsrBuild, isPreview }) => ({
  plugins: [react(), tailwind()],
  server: { port: 5173, strictPort: true, proxy: { '/api': 'http://127.0.0.1:8787' } },
  preview: { port: 4173, strictPort: true, headers: isPreview ? liveHeaders() : {}, proxy: { '/api': 'http://127.0.0.1:8787' } },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, copyPublicDir: !isSsrBuild },
  worker: { format: 'es' },
}));
