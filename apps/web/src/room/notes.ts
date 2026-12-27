/** The sticky notes round the monitor. Links and email come from Settings in admin: the first six links, then the email. */
import type { Settings } from '@room/shared';
import { icons } from './brands.ts';

export type NoteId = 'note_1' | 'note_2' | 'note_3' | 'note_4' | 'note_5' | 'note_6' | 'note_7';
export type StickyNote = { id: NoteId; name: string; lines: string[]; url: string; label: string; look: Look };
type Look = { paper: string; ink: string; icon: keyof typeof icons };

const LOOKS: [RegExp, Look][] = [
  [/(^|\.)facebook\.com$/, { paper: '#a9cbff', ink: '#174ea6', icon: 'facebook' }],
  [/(^|\.)github\.com$/, { paper: '#d8c8ff', ink: '#2b2140', icon: 'github' }],
  [/(^|\.)linkedin\.com$/, { paper: '#a5e3dc', ink: '#0b5394', icon: 'linkedin' }],
  [/(^|\.)(youtube\.com|youtu\.be)$/, { paper: '#ffb5a8', ink: '#b3161b', icon: 'youtube' }],
  [/(^|\.)supportkori\.com$/, { paper: '#ffbfda', ink: '#b01657', icon: 'heart' }],
  [/(^|\.)buymeacoffee\.com$/, { paper: '#ffdf5e', ink: '#3c2a14', icon: 'coffee' }],
];
/** Four down the right side, two on the left. The email has the left place that is in full view beside the open computer. */
const PLACES: NoteId[] = ['note_1', 'note_2', 'note_3', 'note_4', 'note_5', 'note_7'];
const PLAIN: Look = { paper: '#fbe58a', ink: '#22306b', icon: 'link' }, MAIL: Look = { paper: '#cdeb9f', ink: '#23502a', icon: 'mail' };

export function stickyNotes(s: Settings): StickyNote[] {
  const links = s.socials.slice(0, 6).map((l, i): StickyNote => {
    const u = new URL(l.url), last = u.pathname.split('/').filter(Boolean).pop(), handle = last ? `@${decodeURIComponent(last).replace(/^@/, '')}` : u.hostname.replace(/^www\./, '');
    return { id: PLACES[i]!, name: l.label, lines: [handle], url: l.url, label: `${l.label}, ${handle}`, look: LOOKS.find(([r]) => r.test(u.hostname))?.[1] ?? PLAIN };
  });
  const at = s.email?.lastIndexOf('@') ?? -1;
  return s.email ? [...links, { id: 'note_6', name: 'Email me', lines: [s.email.slice(0, at), s.email.slice(at)], url: `mailto:${s.email}`, label: `Email ${s.email}`, look: MAIL }] : links;
}
export function openNote(n: StickyNote) { if (n.url.startsWith('mailto:')) location.href = n.url; else window.open(n.url, '_blank', 'noopener'); }

const HAND = "'Caveat Brush', 'Baloo Da 2', cursive";
export const handReady = () => (document.fonts ? document.fonts.load(`80px 'Caveat Brush'`).catch(() => []) : Promise.resolve([]));

/** Paper, a pressed glue strip, a marker drawing and handwriting. Without a note the paper stays blank. */
export function drawNote(n: StickyNote | undefined): HTMLCanvasElement {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!, look = n?.look ?? PLAIN;
  g.fillStyle = look.paper; g.fillRect(0, 0, S, S);
  const lift = g.createLinearGradient(0, 0, 0, S); lift.addColorStop(0, 'rgb(60 30 0 / 0.13)'); lift.addColorStop(0.15, 'rgb(60 30 0 / 0.07)'); lift.addColorStop(0.17, 'rgb(255 255 255 / 0.10)'); lift.addColorStop(0.7, 'rgb(255 255 255 / 0)'); lift.addColorStop(1, 'rgb(255 255 255 / 0.24)');
  g.fillStyle = lift; g.fillRect(0, 0, S, S);
  if (!n) return c;
  g.fillStyle = look.ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  // Measured once and shrunk to fit in one step: measuring again for every size took half a second on a phone.
  const write = (t: string, y: number, size: number) => { g.font = `400 ${size}px ${HAND}`; const w = g.measureText(t).width; if (w > S - 52) g.font = `400 ${Math.max(20, Math.floor((size * (S - 52)) / w))}px ${HAND}`; g.fillText(t, S / 2, y); };
  g.save(); g.translate(S / 2, n.lines.length > 1 ? 142 : 156); g.rotate(-0.05); const k = (n.lines.length > 1 ? 168 : 200) / 24; g.scale(k, k); g.translate(-12, -12); g.fill(new Path2D(icons[look.icon]), 'evenodd'); g.restore();
  g.save(); g.translate(S / 2, S / 2); g.rotate(-0.025); g.translate(-S / 2, -S / 2);
  write(n.name, n.lines.length > 1 ? 318 : 362, 112); n.lines.forEach((t, i) => write(t, (n.lines.length > 1 ? 390 : 440) + i * 66, 70)); g.restore();
  return c;
}
