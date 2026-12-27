import * as THREE from 'three';

/** A shop sign: Bangla or English words, a small line below, colours and a frame. */
export type Board = { t: string; s?: string; c: string; ink?: string; line?: string; wide?: boolean };
/** Paints many signs on one picture, two or four in a row, so a whole street of them is one draw. */
export function boards(list: readonly Board[]): { map: THREE.CanvasTexture; plate: (k: number, w: number, h?: number) => THREE.PlaneGeometry } {
  const cols = 4, rows = Math.ceil(list.length / cols), W = 512, H = 192, c = document.createElement('canvas'); c.width = cols * W; c.height = rows * H; const g = c.getContext('2d')!;
  list.forEach((b, i) => { const x = (i % cols) * W, y = Math.floor(i / cols) * H, ink = b.ink ?? '#fff6e4', d = g.createLinearGradient(0, y, 0, y + H); g.fillStyle = b.c; g.fillRect(x, y, W, H); d.addColorStop(0, 'rgb(255 255 255 / 0.16)'); d.addColorStop(0.5, 'rgb(255 255 255 / 0)'); d.addColorStop(1, 'rgb(0 0 0 / 0.22)'); g.fillStyle = d; g.fillRect(x, y, W, H); g.strokeStyle = b.line ?? ink; g.lineWidth = 7; g.strokeRect(x + 13, y + 13, W - 26, H - 26); g.lineWidth = 2; g.strokeRect(x + 23, y + 23, W - 46, H - 46);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const put = (t: string, py: number, max: number) => { let s = max; g.font = `700 ${s}px 'Baloo Da 2', 'Noto Sans Bengali', Rubik, sans-serif`; while (g.measureText(t).width > W - 76 && s > 20) g.font = `700 ${(s -= 3)}px 'Baloo Da 2', 'Noto Sans Bengali', Rubik, sans-serif`; g.lineWidth = s * 0.16; g.strokeStyle = 'rgb(0 0 0 / 0.35)'; g.strokeText(t, x + W / 2, py); g.fillStyle = ink; g.fillText(t, x + W / 2, py); }; if (b.s) { put(b.t, y + H * 0.42, 92); put(b.s, y + H * 0.75, 38); } else put(b.t, y + H * 0.53, 108); });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return { map, plate: (k, w, h = (w * H) / W) => { const p = new THREE.PlaneGeometry(w, h), uv = p.getAttribute('uv'); k = ((k % list.length) + list.length) % list.length; for (let i = 0; i < 4; i++) uv.setXY(i, ((k % cols) + uv.getX(i)) / cols, 1 - (Math.floor(k / cols) + 1 - uv.getY(i)) / rows); return p; } };
}
