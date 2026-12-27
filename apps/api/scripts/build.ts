/** Bundles the API into single files, so any Node host can run it. */
import { build } from 'esbuild';
await build({ entryPoints: ['src/vercel.ts', 'src/server.ts'], outdir: 'dist', bundle: true, platform: 'node', target: 'node22', format: 'esm', banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" } });
