import { CURVE, INSET } from '../../os/core/input.ts';

/** The outline of the picture on the curved glass, as a clip path. It undoes the curve of the CRT shader (`crtMaterial`), so a game fills exactly the lit part of the tube. */
export function tubeShape(ratio = 4 / 3, radius = 9 / 256, steps = 10): string {
  const pts: [number, number][] = [], ry = radius * ratio;
  for (const [sx, sy, from] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]] as const) for (let i = 0; i <= steps; i++) { const a = ((from + (i / steps) * 90) * Math.PI) / 180; pts.push([sx * (1 - radius) + Math.cos(a) * radius, sy * (1 - ry) + Math.sin(a) * ry]); }
  const full: [number, number][] = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]!, n = Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.5 ? 12 : 1; for (let k = 0; k < n; k++) full.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); });
  return `polygon(${full.map(([X, Y]) => { let x = X, y = Y; for (let i = 0; i < 12; i++) { const nx = X / (INSET + CURVE * y * y); y = Y / (INSET + CURVE * x * x); x = nx; } return `${(x * 50 + 50).toFixed(2)}% ${(y * 50 + 50).toFixed(2)}%`; }).join(',')})`;
}
