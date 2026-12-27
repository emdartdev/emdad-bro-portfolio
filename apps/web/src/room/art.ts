/** Emdad's own pictures for the frames and the illustrated wall cloth, shown until other photos are added in admin. Also the small live displays. */
import { ownPortrait } from '../lib/portrait.ts';

type G = CanvasRenderingContext2D;
function make(w: number, h: number, f: (g: G) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; f(g); return c; }
const petal = (g: G, x: number, y: number, a: number, r0: number, r1: number, w: number, c: string) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(r0, 0); g.bezierCurveTo(r0 + (r1 - r0) * 0.3, -w, r0 + (r1 - r0) * 0.8, -w, r1, 0); g.bezierCurveTo(r0 + (r1 - r0) * 0.8, w, r0 + (r1 - r0) * 0.3, w, r0, 0); g.fill(); g.restore(); };
/** The wall cloth, drawn by hand: the room shows the drawing itself, only the picture viewer needs it as a file. */
export const cloth = () => make(900, 1000, (g) => { // a quiet alpona on rust cloth
  const cream = '#ead9b8', gold = '#d9a550', ring = (r: number, w: number) => { g.lineWidth = w; g.beginPath(); g.arc(450, 500, r, 0, 7); g.stroke(); }, dot = (x: number, y: number, r: number, c = cream) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  g.fillStyle = '#8c3a2e'; g.fillRect(0, 0, 900, 1000); g.strokeStyle = cream; g.lineWidth = 7; g.strokeRect(46, 46, 808, 908); g.lineWidth = 3; g.strokeRect(64, 64, 772, 872);
  ring(330, 5); ring(200, 4); ring(96, 4); const round = (n: number, f: (a: number) => void) => { for (let k = 0; k < n; k++) f((k / n) * Math.PI * 2); };
  round(24, (a) => petal(g, 450, 500, a, 218, 312, 15, cream)); round(48, (a) => dot(450 + Math.cos(a) * 350, 500 + Math.sin(a) * 350, 5)); round(12, (a) => petal(g, 450, 500, a, 106, 190, 19, cream)); round(12, (a) => dot(450 + Math.cos(a + 0.26) * 172, 500 + Math.sin(a + 0.26) * 172, 7, gold)); round(8, (a) => petal(g, 450, 500, a, 22, 86, 15, gold)); dot(450, 500, 16);
  for (const [x, y, a] of [[84, 84, 0.785], [816, 84, 2.356], [84, 916, -0.785], [816, 916, -2.356]] as const) { for (let k = -2; k <= 2; k++) petal(g, x, y, a + k * 0.36, 18, k ? 104 : 140, 13, cream); dot(x + Math.cos(a) * 160, y + Math.sin(a) * 160, 7, gold); }
});
const alts: Record<string, string> = {
  wall_1: 'Illustration of six men standing together on a beach, with waves behind them',
  wall_2: 'Illustration of two men in black suits and ties under a painted blue sky',
  wall_3: 'Illustration of two men in suits in front of painted autumn trees',
  wall_4: 'Illustration of two men in glasses on a city street at night',
  polaroid: ownPortrait.alt,
};
/** The picture a frame shows when admin has not set one: small for the wall, full for the viewer. */
export function defaultArt(slot: string) {
  const alt = alts[slot]; if (alt) return { src: `/room/art/${slot}_small.webp`, full: `/room/art/${slot}.webp`, alt };
  const src = cloth().toDataURL('image/png'); return { src, full: src, alt: 'An alpona pattern in cream and gold on rust-red cloth' };
}

const SEG: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
export function drawClock(c: HTMLCanvasElement, d: Date, colon: boolean) {
  const g = c.getContext('2d')!; c.width = 256; c.height = 84; g.fillStyle = '#16060a'; g.fillRect(0, 0, 256, 84); const t = `${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  [...t].forEach((n, i) => { const x = 20 + i * 54 + (i > 1 ? 16 : 0); for (const s of 'abcdefg') { g.fillStyle = SEG[n]!.includes(s) ? '#ff4b3a' : '#2a0b0e'; const [a, b, w, h] = ({ a: [5, 10, 26, 6], b: [31, 14, 6, 26], c: [31, 44, 6, 26], d: [5, 68, 26, 6], e: [-1, 44, 6, 26], f: [-1, 14, 6, 26], g: [5, 39, 26, 6] } as Record<string, [number, number, number, number]>)[s]!; g.fillRect(x + a, b, w, h); } }); g.fillStyle = colon ? '#ff4b3a' : '#2a0b0e'; g.fillRect(125, 26, 7, 8); g.fillRect(125, 52, 7, 8);
}
export function drawVu(c: HTMLCanvasElement, lv: Uint8Array | null) {
  const g = c.getContext('2d')!; if (c.width !== 176) { c.width = 176; c.height = 20; } g.fillStyle = '#0a0c12'; g.fillRect(0, 0, 176, 20);
  for (const row of [0, 1]) { let v = 0; if (lv) for (let i = 0; i < 8; i++) v += lv[1 + i * 2 + row]!; const n = Math.round((v / 8 / 255) * 14); for (let i = 0; i < 12; i++) { g.fillStyle = i < n ? (i > 9 ? '#ff5a4a' : i > 7 ? '#ffc94a' : '#5fe08a') : '#16211c'; g.fillRect(3 + i * 14.4, 2 + row * 9, 11, 7); } }
}
