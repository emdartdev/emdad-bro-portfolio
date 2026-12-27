/** The wallpaper: Dhaka at dusk on a 256 x 192 pixel grid, painted once. */
const W = 256, H = 192;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SKY = ['#0e1536', '#1a2352', '#2f3a78', '#55508f', '#8a609c', '#c06d93', '#e88c80', '#ffbd84'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
type G = CanvasRenderingContext2D;

function paint(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, d = g.createImageData(W, H);
  let s = 41; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, r = (color: string, x: number, y: number, w: number, h: number) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // sky: eight colours blended by dithering, with thin clouds
    const cloud = Math.sin(x * 0.045 + Math.sin(y * 0.21) * 2.1) * Math.sin(y * 0.33 + x * 0.012), k = Math.min(SKY.length - 1.001, (y / 132) * (SKY.length - 1) + (cloud > 0.62 && y > 34 && y < 112 ? 0.9 : 0)), t = (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16, q = SKY[Math.floor(k) + (k % 1 > t ? 1 : 0)]!, i = (y * W + x) * 4;
    d.data[i] = q[0]!; d.data[i + 1] = q[1]!; d.data[i + 2] = q[2]!; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  for (let i = 0; i < 46; i++) r(i % 5 ? '#8f9bd0' : '#fff6e4', rnd() * W, rnd() * 52, 1, 1);
  for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const m = Math.hypot(x, y); if (m < 8.3) r(m > 6.9 ? '#ffd98a' : Math.hypot(x - 2, y + 1) < 2.2 || Math.hypot(x + 3, y - 3) < 1.6 ? '#f3dca6' : '#fff1c9', 204 + x, 47 + y, 1, 1); }

  const row = (base: number, spread: number, body: string, edge: string, lights: string[], lit: number, min: number, max: number) => {
    for (let x = -6; x < W;) {
      const w = Math.floor(min + rnd() * (max - min)), top = Math.floor(base - rnd() * spread); r(body, x, top, w, H); r(edge, x, top, 1, H); r(edge, x, top, w, 1);
      const kind = rnd(); if (kind > 0.72) { r(body, x + 3, top - 5, 7, 5); r(edge, x + 3, top - 5, 7, 1); } else if (kind > 0.5) { r(body, x + w - 5, top - 11, 1, 11); r(body, x + w - 7, top - 9, 5, 1); r(body, x + w - 7, top - 6, 5, 1); } else if (kind > 0.38) r(body, x + 2, top - 3, w - 6, 3);
      for (let y = top + 4; y < H - 2; y += 6) for (let q = x + 3; q < x + w - 3; q += 4) if (rnd() < lit) r(lights[Math.floor(rnd() * lights.length)]!, q, y, 2, 3); x += w + (rnd() > 0.7 ? 2 : 0);
    }
  };
  row(100, 26, '#7a5a92', '#8f6a9f', ['#c98fa5'], 0.12, 9, 22);
  row(116, 24, '#4a4480', '#5d5593', ['#e6a07f', '#9c86bd'], 0.16, 12, 26);
  // the mosque: one large dome, two small ones and two minarets
  const dome = (cx: number, base: number, rad: number) => { for (let y = 0; y <= rad * 1.15; y++) { const w = Math.sqrt(Math.max(0, 1 - (y / (rad * 1.15)) ** 2)) * rad; r('#2b3a68', cx - w, base - y, w * 2, 1); r('#5a78a8', cx - w * 0.62, base - y, Math.max(1, w * 0.18), 1); } r('#ffc94a', cx, base - rad * 1.15 - 6, 1, 6); r('#ffc94a', cx - 1, base - rad * 1.15 - 8, 3, 1); };
  dome(112, 116, 19); dome(87, 122, 9); dome(137, 122, 9); r('#24315c', 76, 118, 73, 80); r('#5a78a8', 76, 118, 73, 1);
  for (const x of [68, 152]) { r('#2b3a68', x, 80, 6, 112); r('#5a78a8', x, 80, 1, 112); r('#5a78a8', x - 2, 92, 10, 2); r('#5a78a8', x - 2, 112, 10, 2); r('#2b3a68', x + 1, 74, 4, 6); r('#2b3a68', x + 2, 69, 2, 5); r('#ffc94a', x + 2, 66, 1, 3); r('#ffd98a', x + 2, 95, 2, 4); }
  for (let i = 0; i < 6; i++) { r('#ffb65c', 81 + i * 11, 127, 5, 9); r('#ffe2a8', 82 + i * 11, 129, 3, 7); r('#24315c', 81 + i * 11, 127, 1, 1); r('#24315c', 85 + i * 11, 127, 1, 1); }

  row(146, 16, '#1e2554', '#333c78', ['#ffc27a', '#ffd98a', '#8fd6e8', '#ffc27a'], 0.24, 16, 32);
  // rooftops close by: water tanks, washing, a sign and slack wires
  const roof = (x: number, y: number, w: number) => { r('#0f1536', x, y, w, H); r('#323a70', x, y, w, 1); r('#0f1536', x - 1, y - 2, w + 2, 2); r('#4a548f', x - 1, y - 2, w + 2, 1); for (let yy = y + 9; yy < H; yy += 9) for (let q = x + 5; q < x + w - 6; q += 9) if (rnd() < 0.42) { r(rnd() > 0.25 ? '#ffd98a' : '#5fe0d0', q, yy, 4, 5); r('#0f1536', q + 2, yy, 1, 5); } };
  const tank = (x: number, y: number) => { r('#0a0f28', x + 1, y - 4, 1, 4); r('#0a0f28', x + 9, y - 4, 1, 4); r('#161d44', x, y - 14, 11, 10); r('#3d4680', x + 1, y - 14, 1, 10); r('#0a0f28', x, y - 11, 11, 1); r('#0a0f28', x, y - 7, 11, 1); r('#161d44', x + 3, y - 16, 5, 2); };
  roof(-4, 164, 58); roof(58, 173, 50); roof(112, 168, 44); roof(160, 160, 48); roof(212, 170, 50); tank(8, 162); tank(24, 162); tank(178, 158); tank(236, 168);
  r('#0a0f28', 114, 155, 1, 13); r('#0a0f28', 150, 155, 1, 13); r('#6d76ad', 114, 156, 37, 1); ['#e0457f', '#fff6e4', '#eab13a', '#2fb3a4', '#fff6e4'].forEach((k, i) => { r(k, 117 + i * 7, 157, 4, 5 + (i % 2) * 2); });
  r('#0a0f28', 62, 160, 26, 11); r('#ff7fb0', 63, 161, 24, 1); r('#ff7fb0', 63, 169, 24, 1); for (let i = 0; i < 5; i++) r('#5fe0d0', 65 + i * 4, 163, 3, i % 2 ? 4 : 5);
  for (const [y0, sag] of [[138, 9], [143, 11]] as const) for (let x = 0; x < W; x++) r('#0a0f28', x, y0 + sag * Math.sin(((x % 128) / 128) * Math.PI), 1, 1); r('#0a0f28', 127, 130, 2, 62); r('#0a0f28', 121, 136, 14, 1); r('#0a0f28', 121, 141, 14, 1);
  return c;
}

let wall: HTMLCanvasElement | null = null;
/** Always drawn two screen pixels per picture pixel, so it stays square and sharp at every size. */
export function skyline(g: G, x: number, y: number, w: number, h: number, t: number) {
  wall ??= paint(); g.imageSmoothingEnabled = false; g.drawImage(wall, Math.round((W - w / 2) * 0.4), Math.round((H - h / 2) * 0.72), w / 2, h / 2, x, y, w, h); g.imageSmoothingEnabled = true;
  for (const [n, sp, len, a] of [[34, 260, 9, 0.22], [22, 380, 14, 0.34]] as const) { g.fillStyle = `rgb(200 215 255 / ${a})`; for (let i = 0; i < n; i++) g.fillRect(x + Math.round((i * 97.3 + n) % w), y + ((i * 53 + t * sp) % (h + len)) - len, 1, Math.min(len, h)); }
}
