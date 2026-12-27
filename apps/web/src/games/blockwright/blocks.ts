import type { Two } from '../guides.ts';
/** Low 6 bits: which block. Next 2: which way it faces. Bit 8: an open door. */
export const ID = 63, OPEN = 256, rotOf = (v: number) => (v >> 6) & 3, isOpen = (v: number) => !!(v & OPEN), facing = (v: number, r: number) => (v & ID) | ((r & 3) << 6);
/** Worlds saved before the island had one byte for each block. */
export const older = (v: number) => (v & 31) | (((v >> 5) & 3) << 6) | (v & 128 ? OPEN : 0);
export const B = { air: 0, grass: 1, dirt: 2, sand: 3, clay: 4, stone: 5, brick: 6, plaster: 7, log: 8, planks: 9, bamboo: 10, mat: 11, tin: 12, tile: 13, glass: 14, lamp: 15, water: 16, leaves: 17, door: 18, stairs: 19, blue: 20, yellow: 21, green: 22, red: 23, thatch: 24, thatchTop: 25, tileTop: 26, tinTop: 27, steps: 28, slab: 29, pole: 30, rail: 31, window: 32, lantern: 33, jar: 34, carved: 35, kantha: 36, mosaic: 37, palm: 38, frond: 39, marigold: 40, hibiscus: 41, tuft: 42, kash: 43, rice: 44, lily: 45, concrete: 46, dark: 47, hay: 48, books: 49, rug: 50, signal: 51, crate: 52, old: 53, bush: 54, brickStep: 55 } as const;
export type Shape = 'cube' | 'glass' | 'water' | 'leaves' | 'door' | 'stairs' | 'slope' | 'slab' | 'post' | 'rail' | 'pane' | 'rug' | 'lantern' | 'jar' | 'plant';
/** Pictures for top, side and bottom, and a flat colour for outlines. */
export type Def = { name: Two; shape: Shape; tex: [number, number, number]; color: string; kind: Kind };
export type Kind = 'land' | 'wall' | 'roof' | 'wood' | 'light' | 'plant' | 'thing';
export const kinds: Record<Kind, Two> = { wood: ['Wood and bamboo', 'কাঠ আর বাঁশ'], wall: ['Walls', 'দেয়াল'], roof: ['Roofs and stairs', 'চাল আর সিঁড়ি'], light: ['Light and windows', 'আলো আর জানালা'], thing: ['Things for a home', 'ঘরের জিনিস'], plant: ['Plants', 'গাছপালা'], land: ['Earth and water', 'মাটি আর পানি'] };
const c = (en: string, bn: string, kind: Kind, t: number, color: string, shape: Shape = 'cube', side = t, bottom = side): Def => ({ name: [en, bn], kind, shape, tex: [t, side, bottom], color });
export const defs: Def[] = [
  c('Air', 'বাতাস', 'land', 0, '#000000'), c('Grass', 'ঘাস', 'land', 0, '#6fa648', 'cube', 1, 2), c('Earth', 'মাটি', 'land', 2, '#8a6243'), c('Sand', 'বালু', 'land', 3, '#e0ca92'), c('Clay', 'কাদামাটির দেয়াল', 'wall', 4, '#b77f58'), c('Stone', 'পাথর', 'wall', 5, '#8f959b'), c('Brick', 'ইট', 'wall', 6, '#b4553c'), c('Plaster', 'সাদা দেয়াল', 'wall', 7, '#efe7d6'),
  c('Log', 'গাছের গুঁড়ি', 'wood', 9, '#7b5534', 'cube', 8, 9), c('Planks', 'তক্তা', 'wood', 10, '#b98a55'), c('Bamboo wall', 'বাঁশের দেয়াল', 'wood', 12, '#a8b257', 'cube', 11, 12), c('Woven mat', 'বেড়া', 'wood', 13, '#d1b46d'), c('Tin', 'টিন', 'roof', 14, '#a9bbc6'), c('Roof tile', 'টালি', 'roof', 15, '#c96a43'), c('Glass', 'কাচ', 'light', 16, '#bfe6ef', 'glass'), c('Lamp', 'বাতি', 'light', 17, '#ffd877'),
  c('Water', 'পানি', 'land', 18, '#3f8fb5', 'water'), c('Mango leaves', 'আমপাতা', 'plant', 19, '#4c8a3c', 'leaves'), c('Door', 'দরজা', 'wood', 20, '#8d4f2c', 'door'), c('Wooden stairs', 'কাঠের সিঁড়ি', 'roof', 10, '#b98a55', 'stairs'), c('Blue wall', 'নীল দেয়াল', 'wall', 21, '#3f73b8'), c('Yellow wall', 'হলুদ দেয়াল', 'wall', 22, '#ecb93f'), c('Green wall', 'সবুজ দেয়াল', 'wall', 23, '#3d9470'), c('Red wall', 'লাল দেয়াল', 'wall', 24, '#bf3f45'),
  c('Thatch', 'খড়', 'roof', 25, '#c8a04f'), c('Thatch slope', 'খড়ের চাল', 'roof', 25, '#c8a04f', 'slope'), c('Tile slope', 'টালির চাল', 'roof', 15, '#c96a43', 'slope'), c('Tin slope', 'টিনের চাল', 'roof', 14, '#a9bbc6', 'slope'), c('Stone steps', 'পাথরের সিঁড়ি', 'roof', 5, '#8f959b', 'stairs'), c('Half plank', 'আধা তক্তা', 'wood', 10, '#b98a55', 'slab'), c('Bamboo pole', 'বাঁশের খুঁটি', 'wood', 12, '#a8b257', 'post', 11, 12), c('Bamboo railing', 'বাঁশের রেলিং', 'wood', 12, '#c0c86a', 'rail', 11),
  c('Shutter window', 'কাঠের জানালা', 'light', 26, '#3f8a7a', 'pane'), c('Hanging lantern', 'ঝুলন্ত হারিকেন', 'light', 17, '#ffcf70', 'lantern', 27, 17), c('Clay jar', 'মাটির কলসি', 'thing', 28, '#b8603f', 'jar'), c('Carved brick', 'পোড়ামাটির নকশা', 'wall', 29, '#b8583a', 'cube', 29, 6), c('Kantha cloth', 'নকশিকাঁথা', 'thing', 30, '#c8404a'), c('Painted floor', 'আলপনার মেঝে', 'thing', 31, '#d8c0a0', 'cube', 7, 7), c('Palm trunk', 'তালগাছের গুঁড়ি', 'plant', 9, '#8a7458', 'cube', 32, 9), c('Palm leaves', 'তালপাতা', 'plant', 33, '#6f9a3c', 'leaves'),
  c('Marigold', 'গাঁদা', 'plant', 34, '#ff9a1e', 'plant'), c('Hibiscus', 'জবা', 'plant', 35, '#e8323a', 'plant'), c('Tall grass', 'লম্বা ঘাস', 'plant', 36, '#6fa648', 'plant'), c('Kash flower', 'কাশফুল', 'plant', 37, '#f0ece0', 'plant'), c('Rice', 'ধান', 'plant', 38, '#c8b04a', 'plant'), c('Water lily', 'শাপলা', 'plant', 39, '#f48ab4', 'rug'), c('Concrete', 'কংক্রিট', 'wall', 40, '#b0b0ac'), c('Dark wood', 'কালো কাঠ', 'wood', 41, '#5a3c28'),
  c('Hay', 'খড়ের গাদা', 'thing', 42, '#dcb450', 'cube', 25, 25), c('Books', 'বইয়ের তাক', 'thing', 10, '#a8543a', 'cube', 43, 10), c('Jute rug', 'পাটি', 'thing', 44, '#d8b87a', 'rug'), c('Signal lamp', 'সংকেত বাতি', 'light', 45, '#ff8a4a'), c('Crate', 'কাঠের বাক্স', 'thing', 46, '#a8743e'), c('Old brick', 'পুরোনো ইট', 'wall', 47, '#8f6a52'), c('Hedge', 'ঝোপ', 'plant', 48, '#3f7a36', 'leaves'), c('Brick steps', 'ইটের সিঁড়ি', 'roof', 6, '#b4553c', 'stairs'),
];
export const LAYERS = 49, solid = (v: number) => { const i = v & ID; return i !== 0 && i !== B.water && !['plant', 'rug'].includes(defs[i]!.shape); }, opaque = (v: number) => { const i = v & ID; return i !== 0 && defs[i]!.shape === 'cube'; };
/** Blocks that give light, and how far. */
export const shine = (v: number) => { const i = v & ID; return i === B.lamp || i === B.lantern ? 7.5 : i === B.signal ? 10 : 0; };
export type Box = [number, number, number, number, number, number];
const spin = ([x0, y0, z0, x1, y1, z1]: Box, r: number): Box => (r === 0 ? [x0, y0, z0, x1, y1, z1] : r === 1 ? [1 - z1, y0, x0, 1 - z0, y1, x1] : r === 2 ? [1 - x1, y0, 1 - z1, 1 - x0, y1, 1 - z0] : [z0, y0, 1 - x1, z1, y1, 1 - x0]);
/** The boxes a block is drawn from, inside a unit cell. Slopes and plants have their own shape in `mesh.ts`. */
export function boxes(v: number): Box[] {
  const i = v & ID, r = rotOf(v), s = defs[i]?.shape; if (!i || !s || s === 'water' || s === 'plant') return [];
  if (s === 'door') return [spin([0, 0, 0.42, 1, 1, 0.58], isOpen(v) ? (r + 1) & 3 : r).map((n, k) => (isOpen(v) ? n + ([[-0.42, 0, 0, -0.42, 0, 0], [0, 0, -0.42, 0, 0, -0.42], [0.42, 0, 0, 0.42, 0, 0], [0, 0, 0.42, 0, 0, 0.42]][r]![k] ?? 0) : n)) as Box];
  if (s === 'stairs' || s === 'slope') return [[0, 0, 0, 1, 0.5, 1], spin([0, 0.5, 0.5, 1, 1, 1], r)];
  if (s === 'slab') return [[0, 0, 0, 1, 0.5, 1]]; if (s === 'post') return [[0.36, 0, 0.36, 0.64, 1, 0.64]]; if (s === 'rug') return [[0.02, 0, 0.02, 0.98, 0.06, 0.98]];
  if (s === 'rail') return [spin([0, 0.72, 0.43, 1, 0.86, 0.57], r), spin([0, 0.32, 0.45, 1, 0.42, 0.55], r), spin([0.06, 0, 0.42, 0.2, 1, 0.58], r), spin([0.56, 0, 0.42, 0.7, 1, 0.58], r)];
  if (s === 'pane') return [spin([0, 0, 0.38, 1, 1, 0.62], r)]; if (s === 'lantern') return [[0.34, 0.2, 0.34, 0.66, 0.66, 0.66], [0.3, 0.66, 0.3, 0.7, 0.74, 0.7], [0.3, 0.12, 0.3, 0.7, 0.2, 0.7], [0.48, 0.74, 0.48, 0.52, 1, 0.52]];
  if (s === 'jar') return [[0.3, 0, 0.3, 0.7, 0.1, 0.7], [0.16, 0.1, 0.16, 0.84, 0.52, 0.84], [0.26, 0.52, 0.26, 0.74, 0.66, 0.74], [0.36, 0.66, 0.36, 0.64, 0.76, 0.64], [0.28, 0.76, 0.28, 0.72, 0.84, 0.72]];
  return [[0, 0, 0, 1, 1, 1]];
}
/** What stops a walker. A thin rug and a flower do not. */
export const walls = (v: number): Box[] => { const i = v & ID, s = defs[i]?.shape; return s === 'rug' || s === 'lantern' ? [] : s === 'rail' ? [spin([0, 0, 0.42, 1, 1, 0.58], rotOf(v))] : s === 'jar' ? [[0.16, 0, 0.16, 0.84, 0.84, 0.84]] : boxes(v); };
