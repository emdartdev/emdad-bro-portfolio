/** All icons sit on one 24 x 24 grid, lit from the top left, with a dark 1 px outline. */
type R = [color: string, x: number, y: number, w: number, h: number];
const K = '#12142a', W = '#fff6e4', B = '#d8c9a4', S = '#a89a78', T = '#5fe0d0', G = '#ffc94a', P = '#ff7fb0', N = '#7a1f4b', U = '#7fa8ff', D = '#2b3566';

const icons = {
  pc: [[K, 3, 2, 18, 14], [B, 4, 3, 16, 12], [W, 4, 3, 16, 1], [K, 6, 5, 12, 8], [D, 7, 6, 10, 6], [T, 8, 7, 4, 1], [G, 8, 9, 6, 1], [K, 8, 16, 8, 1], [K, 2, 17, 20, 5], [B, 3, 18, 18, 3], [W, 3, 18, 18, 1], [S, 13, 19, 6, 1], [T, 5, 19, 1, 1]],
  about: [[K, 3, 1, 18, 22], [W, 4, 2, 16, 20], [K, 6, 4, 12, 12], [U, 7, 5, 10, 10], ['#c98d62', 10, 7, 4, 5], [K, 10, 6, 4, 2], [K, 9, 7, 1, 2], [K, 14, 7, 1, 2], [N, 8, 12, 8, 3], [S, 8, 18, 8, 1], [G, 9, 0, 6, 3]],
  projects: [[K, 2, 2, 20, 20], [D, 3, 3, 18, 18], [U, 3, 3, 18, 1], [U, 3, 3, 1, 18], ['#c3c8d6', 7, 3, 10, 6], [K, 13, 4, 3, 4], [W, 5, 12, 14, 9], [P, 5, 12, 14, 2], [S, 7, 16, 10, 1], [S, 7, 18, 7, 1]],
  arcade: [[K, 3, 6, 18, 12], [K, 1, 9, 22, 10], ['#4a5078', 4, 7, 16, 10], ['#4a5078', 2, 10, 20, 8], ['#7d85b5', 4, 7, 16, 1], [K, 8, 17, 8, 2], [W, 5, 11, 5, 1], [W, 7, 9, 1, 5], [P, 17, 9, 2, 2], [G, 15, 12, 2, 2], [T, 19, 12, 2, 2], [K, 11, 3, 2, 3], [K, 11, 2, 6, 1]],
  fm: [[K, 1, 7, 22, 14], ['#8a2c3c', 2, 8, 20, 12], ['#c75064', 2, 8, 20, 1], [K, 4, 10, 8, 8], [S, 5, 11, 6, 6], [K, 7, 13, 2, 2], [G, 14, 10, 7, 3], [K, 17, 10, 1, 3], [W, 14, 15, 2, 2], [W, 18, 15, 2, 2], [K, 6, 6, 1, 1], [K, 7, 5, 2, 1], [K, 9, 4, 3, 1], [K, 12, 3, 3, 1], [K, 15, 2, 3, 1]],
  contact: [[K, 2, 4, 20, 6], [K, 1, 5, 6, 7], [K, 17, 5, 6, 7], ['#d9742b', 3, 5, 18, 4], ['#d9742b', 2, 6, 4, 5], ['#d9742b', 18, 6, 4, 5], ['#ffb27a', 3, 5, 18, 1], [K, 5, 11, 14, 10], ['#d9742b', 6, 12, 12, 8], [K, 8, 12, 8, 7], [W, 9, 13, 2, 1], [W, 12, 13, 2, 1], [W, 9, 15, 2, 1], [W, 12, 15, 2, 1], [W, 9, 17, 2, 1], [W, 12, 17, 2, 1]],
  help: [[K, 7, 3, 10, 3], [K, 5, 5, 5, 5], [K, 14, 5, 5, 6], [K, 11, 10, 6, 3], [K, 10, 12, 4, 4], [K, 10, 18, 4, 4]],
  soundOn: [[K, 3, 9, 4, 6], [K, 7, 7, 2, 10], [K, 9, 5, 2, 14], [K, 13, 9, 2, 6], [K, 16, 6, 2, 12], [K, 19, 4, 2, 16]],
  soundOff: [[K, 3, 9, 4, 6], [K, 7, 7, 2, 10], [K, 9, 5, 2, 14], [K, 14, 9, 2, 2], [K, 16, 11, 2, 2], [K, 18, 13, 2, 2], [K, 18, 9, 2, 2], [K, 14, 13, 2, 2]],
  full: [[K, 3, 3, 7, 2], [K, 3, 3, 2, 7], [K, 14, 3, 7, 2], [K, 19, 3, 2, 7], [K, 3, 19, 7, 2], [K, 3, 14, 2, 7], [K, 14, 19, 7, 2], [K, 19, 14, 2, 7]],
  folder: [[K, 1, 4, 10, 4], [K, 1, 6, 22, 16], ['accent', 2, 5, 8, 3], ['accent', 2, 7, 20, 14], [W, 2, 5, 8, 1], [W, 2, 9, 20, 1], ['shade', 2, 18, 20, 3]],
  disk: [[K, 2, 2, 20, 20], ['accent', 3, 3, 18, 18], ['#c3c8d6', 7, 3, 10, 6], [K, 13, 4, 3, 4], [W, 5, 12, 14, 9], [S, 7, 15, 10, 1], [S, 7, 18, 7, 1]],
  cartridge: [[K, 3, 1, 18, 22], ['#8d8fa8', 4, 2, 16, 20], ['#c3c5da', 4, 2, 16, 1], [K, 6, 5, 12, 10], ['accent', 7, 6, 10, 8], ['shade', 7, 11, 10, 3], [K, 7, 18, 2, 4], [K, 11, 18, 2, 4], [K, 15, 18, 2, 4]],
} satisfies Record<string, R[]>;
export type IconName = keyof typeof icons;

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k)).join(' ')})`;
}
function rects(name: IconName, accent = G, ink?: string): R[] {
  return (icons[name] as R[]).map(([c, x, y, w, h]) => [c === 'accent' ? accent : c === 'shade' ? shade(accent, 0.7) : ink && c === K ? ink : c, x, y, w, h]);
}
export function drawIcon(g: CanvasRenderingContext2D, name: IconName, x: number, y: number, s: number, accent?: string, ink?: string) {
  const u = s / 24;
  for (const [c, rx, ry, w, h] of rects(name, accent, ink)) { g.fillStyle = c; g.fillRect(x + rx * u, y + ry * u, w * u + 0.01, h * u + 0.01); }
}
export function iconSvg(name: IconName, accent?: string, ink?: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges">${rects(name, accent, ink).map(([c, x, y, w, h]) => `<rect fill="${c}" x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</svg>`;
}
export const iconUrl = (name: IconName, accent?: string, ink?: string) => `data:image/svg+xml,${encodeURIComponent(iconSvg(name, accent, ink))}`;
