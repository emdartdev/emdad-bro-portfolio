import type { Content, ProjectDetail, Track } from '@room/shared';
import type { IconName } from '../render/icons.ts';
import type { OsRoute } from './route.ts';

export type OsSize = { w: number; h: number; compact: boolean; top: number; bottom: number; row: number };
export const LANDSCAPE: OsSize = { w: 512, h: 384, compact: false, top: 36, bottom: 40, row: 32 };
export const PORTRAIT: OsSize = { w: 320, h: 240, compact: true, top: 34, bottom: 42, row: 42 };

export type OsAction =
  | { type: 'go'; path: string }
  | { type: 'link'; url: string }
  | { type: 'image'; index: number }
  | { type: 'video'; url: string }
  | { type: 'do'; name: 'sound' | 'fullscreen' | 'toggle' | 'next' | 'prev' | 'power' | 'retry' | 'lite' | 'skip' }
  | { type: 'station'; name: string }
  | { type: 'song'; slug: string }
  | { type: 'scroll'; id: string; by: number };

export type Font = 'head' | 'body';
type Box = { id: string; x: number; y: number; w: number; h: number };
export type OsNode = Box & (
  | { kind: 'rect'; fill?: string; stroke?: string }
  | { kind: 'text'; lines: string[]; font: Font; size: number; color: string; align?: 'left' | 'center' | 'right'; level?: 1 | 2 | 3; lineH: number }
  | { kind: 'icon'; icon: IconName; accent?: string }
  | { kind: 'image'; src: string | null; alt: string; fit: 'cover' | 'contain'; /** a picture that is cut keeps its upper part, where the faces are */ top?: boolean; dither?: boolean; empty?: string }
  | { kind: 'button'; look: 'plain' | 'main' | 'tab' | 'row' | 'icon' | 'tile' | 'bar' | 'ghost'; label: string; sub?: string; icon?: IconName; accent?: string; on?: boolean; action: OsAction; image?: string | null; disabled?: boolean; aria?: string }
  | { kind: 'progress'; value: number; label: string }
  | { kind: 'tuner'; stops: number; at: number }
  | { kind: 'skyline' }
  | { kind: 'scroll'; content: number; offset: number; children: OsNode[]; label: string }
);

export type Player = {
  track: Track | null; list: Track[]; station: string; stations: string[];
  playing: boolean; time: number; duration: number; error: boolean;
};
export type OsData = {
  content: Content; status: 'loading' | 'ready' | 'error';
  detail: ProjectDetail | null; detailError: boolean;
  player: Player; muted: boolean; contact: 'dial' | 'form'; imageUrl: (p: string | null, w: 480 | 1080) => string | null;
};
export type OsState = { route: OsRoute; focus: string | null; scroll: Record<string, number> };
export type Measure = (text: string, font: Font, size: number) => number;
export type Ctx = { state: OsState; data: OsData; size: OsSize; measure: Measure };
export type Program = { title: (c: Ctx) => string; icon: IconName; accent?: (c: Ctx) => string | undefined; layout: (c: Ctx) => OsNode[] };
