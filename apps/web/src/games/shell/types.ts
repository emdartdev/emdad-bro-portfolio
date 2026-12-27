import type { GameAudio } from '../../audio/engine.ts';
export interface GameModule { mount(el: HTMLElement, ctx: GameContext): Promise<GameHandle> }
export interface GameContext {
  slug: string; /** The language the visitor chose for games. */ lang: 'en' | 'bn';
  quality: 'high' | 'medium' | 'low'; input: 'keyboard' | 'touch'; reduced: boolean; audio: GameAudio;
  save: { get<T>(key: string): T | null; set<T>(key: string, value: T): void };
  /** Opens the shell's pause menu. */
  pause(): void;
  onExit(): void;
}
export interface GameHandle { /** Prepares the first picture while the loading screen is up. */ warm(): Promise<void>; pause(): void; resume(): void; dispose(): void }
