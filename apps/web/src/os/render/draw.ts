import type { Font, Measure, OsNode, OsSize } from '../core/types.ts';
import { C, isBangla } from '../core/ui.ts';
import { drawIcon } from './icons.ts';
import { skyline } from './skyline.ts';

type G = CanvasRenderingContext2D;
export const fontFor = (text: string, font: Font, size: number) =>
  isBangla(text) ? `500 ${size * 1.1}px "Baloo Da 2"` : font === 'head' ? `600 ${size}px "Pixelify Sans"` : `${size}px VT323`;

let probe: G | null = null;
const widths = new Map<string, number>();
export const measure: Measure = (t, f, s) => {
  if (typeof document === 'undefined') return t.length * s * (f === 'head' ? 0.55 : 0.4);
  const k = `${f}${s}|${t}`; let w = widths.get(k);
  if (w === undefined) { probe ??= document.createElement('canvas').getContext('2d')!; probe.font = fontFor(t, f, s); w = probe.measureText(t).width; if (widths.size > 6000) widths.clear(); widths.set(k, w); }
  return w;
};
export async function loadFonts() {
  await Promise.all([document.fonts.load('600 24px "Pixelify Sans"', 'A'), document.fonts.load('16px VT323', 'A'), document.fonts.load('500 24px "Baloo Da 2"', 'বাংলা')]).catch(() => {});
  widths.clear();
}

/* ---------- pictures */
const images = new Map<string, HTMLImageElement | 'bad'>();
const dithered = new Map<string, HTMLCanvasElement>();
function picture(src: string, redraw: () => void): HTMLImageElement | 'bad' | null {
  const i = images.get(src);
  if (i === 'bad') return i;
  if (i) return i.complete && i.naturalWidth ? i : null;
  const el = new Image(); el.crossOrigin = 'anonymous'; images.set(src, el);
  el.onload = redraw; el.onerror = () => { images.set(src, 'bad'); redraw(); }; el.src = src;
  return null;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Light ordered dithering: enough to feel like 1997, never enough to hide a face. */
function dither(key: string, img: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  const id = `${key}|${w}x${h}`, old = dithered.get(id); if (old) return old;
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d', { willReadFrequently: true })!;
  cover(g, img, 0, 0, c.width, c.height, 'cover');
  try {
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data, L = 18;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4, t = (BAYER[(y & 3) * 4 + (x & 3)]! / 16 - 0.5) * (255 / L);
      for (let k = 0; k < 3; k++) p[i + k] = Math.round(((p[i + k]! + t) / 255) * L) * (255 / L);
    }
    g.putImageData(d, 0, 0);
  } catch { /* picture from another origin: show it plain */ }
  dithered.set(id, c); return c;
}
function cover(g: G, im: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number, fit: 'cover' | 'contain', top = false) {
  const iw = im instanceof HTMLImageElement ? im.naturalWidth : im.width, ih = im instanceof HTMLImageElement ? im.naturalHeight : im.height;
  if (fit === 'contain') { const s = Math.min(w / iw, h / ih); g.drawImage(im, x + (w - iw * s) / 2, y + (h - ih * s) / 2, iw * s, ih * s); return; }
  const s = Math.max(w / iw, h / ih); g.drawImage(im, (iw - w / s) / 2, (ih - h / s) * (top ? 0.18 : 0.5), w / s, h / s, x, y, w, h);
}

/* ---------- surfaces: every panel, bar and button catches light from the top left */
/** Text starts on a whole screen pixel, so the pixel letters keep hard edges. */
const snap = (v: number) => Math.round(v * 4) / 4;
function write(g: G, s: string, x: number, y: number, align: CanvasTextAlign) {
  const w = align === 'left' ? 0 : g.measureText(s).width; g.textAlign = 'left'; g.fillText(s, snap(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x), snap(y));
}
function ramp(g: G, x: number, y: number, w: number, h: number, a: string, b: string) { const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(x, y, w, h); }
function edge(g: G, x: number, y: number, w: number, h: number, light: string, dark: string, t = 1) { g.fillStyle = light; g.fillRect(x, y, w, t); g.fillRect(x, y, t, h); g.fillStyle = dark; g.fillRect(x, y + h - t, w, t); g.fillRect(x + w - t, y, t, h); }
function panel(g: G, n: OsNode & { kind: 'rect' }) {
  const { x, y, w, h, fill, stroke } = n;
  if (fill === C.bar) { ramp(g, x, y, w, h, '#fbf4e4', '#ded2b6'); g.fillStyle = 'rgb(255 255 255 / 0.8)'; g.fillRect(x, y, w, 1); g.fillStyle = '#8d8163'; g.fillRect(x, y + h - 1, w, 1); g.fillStyle = 'rgb(0 0 0 / 0.35)'; g.fillRect(x, y + h, w, 2); return; }
  if (fill === C.trim) { ramp(g, x, y, w, h, '#d8cdb0', '#b8ab89'); g.fillStyle = '#f6eed8'; g.fillRect(x, y, w, 1); g.fillStyle = 'rgb(0 0 0 / 0.35)'; g.fillRect(x, y - 1, w, 1); return; }
  if (fill === C.select) { ramp(g, x, y, w, h, '#a02c64', '#651540'); edge(g, x, y, w, h, 'rgb(255 190 215 / 0.45)', 'rgb(0 0 0 / 0.4)'); return; }
  if (fill === C.panel && !stroke) { ramp(g, x, y, w, h, '#1b2549', '#131a36'); return; }
  if (fill && stroke) { g.fillStyle = 'rgb(4 7 18 / 0.5)'; g.fillRect(x + 4, y + 4, w, h); }
  if (fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); if (fill) edge(g, x + 1, y + 1, w - 2, h - 2, 'rgb(190 205 255 / 0.22)', 'rgb(0 0 0 / 0.35)'); }
}
/** Icons are drawn at whole steps of their 24 x 24 grid when there is room. */
const iconSize = (room: number) => (room >= 72 ? 72 : room >= 48 ? 48 : room);

function label(g: G, s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', font: Font = 'body', max?: number) {
  g.font = fontFor(s, font, size); g.fillStyle = color; g.textBaseline = 'middle';
  if (max && measure(s, font, size) > max) { while (s.length > 1 && measure(`${s}...`, font, size) > max) s = s.slice(0, -1); s += '...'; }
  write(g, s, x, y, align); // one call per line, so Bangla letters join correctly
}

type Opts = { focus: string | null; pressed: string | null; time: number; redraw: () => void; showFocus: boolean; width: number };
export function drawNodes(g: G, nodes: OsNode[], o: Opts) {
  for (const n of nodes) {
    const { x, y, w, h } = n;
    switch (n.kind) {
      case 'skyline': skyline(g, x, y, w, h, o.time); break;
      case 'rect': panel(g, n); break;
      case 'text':
        g.font = fontFor(n.lines.join(''), n.font, n.size); g.textBaseline = 'middle';
        n.lines.forEach((l, i) => { if (isBangla(l) !== isBangla(n.lines.join(''))) g.font = fontFor(l, n.font, n.size); const at = n.align ?? 'left', tx = at === 'center' ? x + w / 2 : at === 'right' ? x + w : x, ty = y + (i + 0.5) * n.lineH;
          if (n.font === 'head' && n.color !== C.ink) { g.fillStyle = 'rgb(4 7 18 / 0.7)'; write(g, l, tx + 1, ty + 1, at); } g.fillStyle = n.color; write(g, l, tx, ty, at); });
        break;
      case 'icon': drawIcon(g, n.icon, x, y, w, n.accent); break;
      case 'image': {
        g.fillStyle = C.panel2; g.fillRect(x, y, w, h);
        const im = n.src ? picture(n.src, o.redraw) : null;
        if (im && im !== 'bad') { if (n.dither) g.drawImage(dither(n.src!, im, w, h), x, y, w, h); else cover(g, im, x, y, w, h, n.fit, n.top); }
        else if (n.src && im === null) label(g, 'Loading...', x + w / 2, y + h / 2, 16, C.dim, 'center');
        else if (n.id === 'portrait' && h > 150) { // a waiting frame, not a bare box
          ramp(g, x, y, w, h, '#2a3769', '#18213f'); g.fillStyle = 'rgb(143 160 216 / 0.10)'; for (let yy = 4; yy < h - 4; yy += 6) for (let xx = 4 + (yy % 12 ? 3 : 0); xx < w - 4; xx += 6) g.fillRect(x + xx, y + yy, 2, 2);
          drawIcon(g, 'about', x + w / 2 - 36, y + h / 2 - 60, 72); label(g, n.empty ?? '', x + w / 2, y + h / 2 + 34, 16, C.dim, 'center', 'body', w - 6);
        } else label(g, n.empty ?? 'No picture', x + w / 2, y + h / 2, 16, C.dim, 'center', 'body', w - 6);
        if (w < o.width - 4) edge(g, x, y, w, h, 'rgb(143 160 216 / 0.55)', 'rgb(4 7 18 / 0.7)');
        break;
      }
      case 'progress': g.fillStyle = C.panel2; g.fillRect(x, y, w, h); ramp(g, x, y, w * Math.min(1, n.value), h, '#ffe08c', '#e0a020'); g.strokeStyle = C.border; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); break;
      case 'tuner': {
        g.fillStyle = C.border; g.fillRect(x, y + h - 1, w, 1); for (let i = 0; i <= 40; i++) g.fillRect(x + (w - 1) * (i / 40), y + h - (i % 5 ? 4 : 8), 1, i % 5 ? 4 : 8);
        const sw = Math.min(92, (w - (n.stops - 1) * 6) / n.stops); g.fillStyle = C.pink; g.fillRect(x + tune(n.at, o) * (sw + 6) + sw / 2, y - 3, 2, h + 3); break;
      }
      case 'button': drawButton(g, n, o); break;
      case 'scroll': {
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y - n.offset);
        drawNodes(g, n.children.filter((c) => c.y + c.h > n.offset && c.y < n.offset + h), o); g.restore();
        if (n.content > h) {
          const bx = x + w - 16, th = Math.max(20, (h - 32) * (h / n.content)), ty = y + 16 + (h - 32 - th) * (n.offset / (n.content - h));
          g.fillStyle = C.panel2; g.fillRect(bx, y, 14, h); for (const [by, bh] of [[ty, th], [y, 14], [y + h - 14, 14]] as const) { g.fillStyle = C.bar; g.fillRect(bx, by, 14, bh); edge(g, bx, by, 14, bh, '#ffffff', '#9a8d6c'); } if (th > 26) { g.fillStyle = '#9a8d6c'; for (let i = -1; i < 2; i++) g.fillRect(bx + 4, ty + th / 2 + i * 3, 6, 1); }
          g.fillStyle = C.ink; for (let i = 0; i < 4; i++) { g.fillRect(bx + 6 - i, y + 5 + i, 2 + i * 2, 1); g.fillRect(bx + 6 - i, y + h - 6 - i, 2 + i * 2, 1); }
        }
      }
    }
  }
}
let needle = 0, needleT = 0;
function tune(at: number, o: Opts) { const dt = Math.min(0.1, Math.max(0, o.time - needleT)); needleT = o.time; needle += (at - needle) * Math.min(1, dt * 9); if (Math.abs(at - needle) > 0.01) o.redraw(); else needle = at; return needle; }

function drawButton(g: G, n: OsNode & { kind: 'button' }, o: Opts) {
  const down = o.pressed === n.id, { x, w } = n, cx = x + w / 2; let { y, h } = n;
  const foc = o.focus === n.id;
  if (n.look === 'plain' || n.look === 'main') {
    g.fillStyle = 'rgb(0 0 0 / 0.55)'; if (!down) g.fillRect(x, y + 2, w, h - 2); h -= 2; if (down) y += 2;
    const [hi, lo, sh] = n.disabled ? ['#d0cabd', '#b4ae9f', '#8f897b'] : n.look === 'main' ? ['#ffdc7d', '#f5b52e', '#a8720c'] : ['#fdf7e9', '#e2d7bc', '#a39573']; ramp(g, x, y, w, h, down ? lo : hi, down ? hi : lo); edge(g, x, y, w, h, down ? sh : '#ffffff', down ? '#ffffff' : sh);
    const ic = n.icon ? 24 : 0; if (n.icon) drawIcon(g, n.icon, cx - measure(n.label, 'body', 16) / 2 - 16, y + h / 2 - 12, 24);
    label(g, n.label, cx + ic / 2, y + h / 2, 16, C.ink, 'center', 'body', w - 6);
  } else if (n.look === 'tab') { if (n.on) { ramp(g, x, y, w, h, '#fdf7e9', '#e2d7bc'); g.fillStyle = C.gold; g.fillRect(x, y, w, 2); } else { ramp(g, x, y, w, h, '#2a3769', '#1c264c'); } if (!n.on) { g.strokeStyle = C.border; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); } label(g, n.label, cx, y + h / 2, 16, n.on ? C.ink : C.cream, 'center', 'body', w - 4); }
  else if (n.look === 'row') {
    const hot = n.on || foc; if (hot) ramp(g, x, y, w, h - 1, '#94285c', '#651540'); else ramp(g, x, y, w, h - 1, n.accent ? '#1b2549' : '#26325f', n.accent ? '#151d3b' : '#1d2750'); g.fillStyle = 'rgb(190 205 255 / 0.12)'; g.fillRect(x, y, w, 1); if (hot) { g.fillStyle = C.gold; g.fillRect(x, y, 3, h - 1); }
    const s = Math.min(34, h - 10); if (n.icon) drawIcon(g, n.icon, x + 10, y + (h - s) / 2, s, n.accent);
    const tx = x + (n.icon ? s + 18 : 14), two = n.sub || (h > 60 && measure(n.label, 'body', 16) > w - (tx - x) - 4), ty = y + h / 2;
    if (n.sub) { label(g, n.label, tx, ty - 8, 16, hot ? C.gold : C.cream, 'left', 'body', w - (tx - x) - 4); label(g, n.sub, tx, ty + 8, 16, C.teal); }
    else if (two) { const ws = n.label.split(' '), last = ws.pop()!; label(g, ws.join(' '), tx, ty - 8, 16, hot ? C.gold : C.cream); label(g, last, tx, ty + 8, 16, hot ? C.gold : C.cream); }
    else label(g, n.label, tx, ty, 16, hot ? C.gold : C.cream, 'left', 'body', w - (tx - x) - 4);
  } else if (n.look === 'icon') { if (foc) { ramp(g, x, y, w, h, '#94285c', '#5a1238'); edge(g, x, y, w, h, C.gold, C.gold); } else { g.fillStyle = 'rgb(143 160 216 / 0.07)'; g.fillRect(x, y, w, h); edge(g, x, y, w, h, 'rgb(190 205 255 / 0.16)', 'rgb(0 0 0 / 0.3)'); } const s = iconSize(h - 26); drawIcon(g, n.icon!, cx - s / 2, y + (h - s - 20) / 2, s); label(g, n.label, cx, y + (h + s) / 2 + 4, 16, foc ? C.gold : C.cream, 'center'); }
  else if (n.look === 'tile') {
    g.fillStyle = 'rgb(4 7 18 / 0.45)'; g.fillRect(x + 3, y + 3, w, h); if (foc) ramp(g, x, y, w, h, '#94285c', '#5a1238'); else ramp(g, x, y, w, h, '#212d59', '#141b38'); edge(g, x, y, w, h, 'rgb(190 205 255 / 0.25)', 'rgb(0 0 0 / 0.45)'); g.fillStyle = n.accent!; g.fillRect(x, y, w, 3); const s = iconSize(h - 48); drawIcon(g, n.icon!, cx - s / 2, y + (h - 40 - s) / 2 + 2, s, n.accent);
    label(g, n.label, cx, y + h - 32, 16, foc ? C.gold : C.cream, 'center', 'body', w - 4); label(g, n.sub ?? '', cx, y + h - 14, 16, C.teal, 'center');
  } else if (n.look === 'bar') { if (down) { g.fillStyle = 'rgb(0 0 0 / 0.15)'; g.fillRect(x, y, w, h); } drawIcon(g, n.icon!, cx - 12, y + h / 2 - 12, 24); }
  else {
    const im = n.image ? picture(n.image, o.redraw) : null; g.fillStyle = C.panel2; g.fillRect(x, y, w, h); if (im && im !== 'bad') cover(g, im, x, y, w, h, 'cover');
    if (n.label) { g.fillStyle = 'rgb(12 18 34 / 0.72)'; g.fillRect(x, y, w, h); label(g, n.label, cx, y + h / 2, 16, C.cream, 'center'); }
  }
  if (foc && o.showFocus) { g.strokeStyle = C.teal; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2); }
}

export function drawTitle(g: G, size: OsSize, title: string, t: number) {
  skyline(g, 0, 0, size.w, size.h, t); g.fillStyle = 'rgb(12 18 34 / 0.45)'; g.fillRect(0, 0, size.w, size.h);
  const s = size.compact ? 34 : 56, [a, ...b] = title.split(' '), cy = size.h * 0.4;
  for (const [d, c] of [[4, C.select], [2, C.pink], [0, C.cream]] as const) { label(g, a!, size.w / 2 + d, cy - s * 0.5 + d, s, c, 'center', 'head'); label(g, b.join(' '), size.w / 2 + d, cy + s * 0.5 + d, s, c, 'center', 'head'); }
  const pw = size.compact ? 150 : 210, ph = size.compact ? 26 : 34; g.fillStyle = 'rgb(12 18 34 / 0.62)'; g.fillRect((size.w - pw) / 2, size.h * 0.76 - ph / 2, pw, ph);
  if (t % 1.2 < 0.8) label(g, '> PRESS START', size.w / 2, size.h * 0.76, size.compact ? 20 : 28, C.gold, 'center');
}
