import { buildMesh, parts, type MeshIn } from './mesh.ts';
import { SEA } from './world.ts';
self.onmessage = (e: MessageEvent<MeshIn & { id: number; n: number }>) => { const m = buildMesh(e.data, SEA), t = parts.flatMap((k) => [m[k].pos.buffer, m[k].dat.buffer, m[k].lit.buffer, m[k].idx.buffer]); (self as unknown as Worker).postMessage({ id: e.data.id, n: e.data.n, parts: m }, t); };
