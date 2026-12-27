/** node pack.mjs : packs the exported geometry into one small room.dat and copies room.json. `apps/web/src/room/shape.ts` describes the file and opens it. */
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { Document } from '@gltf-transform/core';
import { quantize, reorder, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const dir = new URL('./out/', import.meta.url), web = new URL('../../apps/web/public/room/', import.meta.url);
const doc = new Document(), buf = doc.createBuffer(), sc = doc.createScene();
const read = (f, T) => { const b = readFileSync(new URL(f, dir)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
for (const n of ['near', 'far']) {
  const pos = doc.createAccessor().setType('VEC3').setArray(read(`${n}.pos`, Float32Array)).setBuffer(buf), idx = doc.createAccessor().setType('SCALAR').setArray(read(`${n}.idx`, Uint32Array)).setBuffer(buf);
  sc.addChild(doc.createNode(n).setMesh(doc.createMesh(n).addPrimitive(doc.createPrimitive().setAttribute('POSITION', pos).setIndices(idx))));
}
await MeshoptEncoder.ready;
await doc.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 16 }));

const parts = [];
for (const node of doc.getRoot().listNodes()) {
  const prim = node.getMesh().listPrimitives()[0], pos = prim.getAttribute('POSITION').getArray(), idx = prim.getIndices().getArray(), n = pos.length / 3, m = idx.length, b = Buffer.alloc(24 + n * 6 + m * 4); let o = 24;
  if (!(pos instanceof Int16Array)) throw new Error('positions are not 16-bit'); b.writeUInt32LE(n, 0); b.writeUInt32LE(m, 4); b.writeFloatLE(node.getScale()[0], 8); node.getTranslation().forEach((t, i) => b.writeFloatLE(t, 12 + i * 4));
  for (let a = 0; a < 3; a++) { let last = 0; for (let i = 0; i < n; i++) { const v = pos[i * 3 + a], d = (v - last) & 0xffff; last = v; b[o + i] = d & 255; b[o + n + i] = d >> 8; } o += n * 2; }
  let next = 0; for (let i = 0; i < m; i++) { const z = next - idx[i]; if (z < 0) throw new Error('points are not in the order of first use'); if (!z) next++; for (let k = 0; k < 4; k++) b[o + k * m + i] = (z >>> (k * 8)) & 255; }
  parts.push(b); console.log(node.getName(), n, 'points', m / 3, 'triangles');
}
const out = gzipSync(Buffer.concat(parts), { level: 9 }); writeFileSync(new URL('room.dat', web), out);
copyFileSync(new URL('room.json', dir), new URL('../../apps/web/src/room/room.json', import.meta.url));
console.log('room.dat', Math.round(out.length / 1024), 'KB');
