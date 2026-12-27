/**
 * The room's shapes, as `assets-src/room/pack.mjs` writes them into room.dat (gzip).
 * For each part: vertex count, index count, scale, x, y, z (4 bytes each). Then the positions as 16-bit steps from the vertex before, all x, all y, all z,
 * low bytes first and high bytes after; then the indices, counted back from the first point
 * that was not used yet (0 = that new point), as four rows of bytes. Written like this the file is a third of a .glb.
 */
export type Shape = { position: Float32Array; index: Uint32Array };

export function unpackShapes(buf: ArrayBuffer): Shape[] {
  const v = new DataView(buf), b = new Uint8Array(buf), out: Shape[] = []; let o = 0;
  while (o < buf.byteLength) {
    const n = v.getUint32(o, true), m = v.getUint32(o + 4, true), s = v.getFloat32(o + 8, true) / 32767, at = [v.getFloat32(o + 12, true), v.getFloat32(o + 16, true), v.getFloat32(o + 20, true)]; o += 24;
    const position = new Float32Array(n * 3), index = new Uint32Array(m);
    for (let a = 0; a < 3; a++) { let p = 0; for (let i = 0; i < n; i++) { p = ((p + (b[o + i]! | (b[o + n + i]! << 8))) << 16) >> 16; position[i * 3 + a] = p * s + at[a]!; } o += n * 2; }
    let next = 0; for (let i = 0; i < m; i++) { const z = b[o + i]! | (b[o + m + i]! << 8) | (b[o + 2 * m + i]! << 16) | (b[o + 3 * m + i]! << 24); index[i] = next - z; if (!z) next++; } o += m * 4;
    out.push({ position, index });
  }
  return out;
}
/** Opens a gzip file of the site. A host that already unpacked it on the way is fine too. */
export async function openPacked(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const b = await r.arrayBuffer(), z = new Uint8Array(b, 0, 2);
  return z[0] === 0x1f && z[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b;
}
