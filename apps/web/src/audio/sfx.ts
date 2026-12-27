/** Every room and computer sound, made from soft bells, wood taps and air. */
export type SfxName = 'hover' | 'tap' | 'move' | 'open' | 'back' | 'enter' | 'leave' | 'near' | 'far' | 'lampOn' | 'lampOff' | 'soundOn' | 'soundOff' | 'glass' | 'clock' | 'dial' | 'sent' | 'error' | 'strum';

/** F major pentatonic: "Silent Serenity" lives in F and B flat, so these notes fit anywhere in it. */
const N = { F4: 349.23, G4: 392, A4: 440, C5: 523.25, D5: 587.33, F5: 698.46, G5: 783.99, A5: 880, C6: 1046.5, D6: 1174.66, F6: 1396.91, C7: 2093, F7: 2793.83 } as const;
type Note = keyof typeof N;
const TAPS: Note[] = ['C5', 'D5', 'F5', 'G5', 'F5', 'D5'];

/** Set by measuring: small sounds sit just above the music, the big moments a little higher, none jumps out. */
const TRIM: Partial<Record<SfxName, number>> = { hover: 1.5, move: 1.3, tap: 1.15, enter: 0.75, leave: 0.85, soundOn: 0.85, soundOff: 1.1, clock: 1.3, sent: 0.68, strum: 0.6 };
/** The sound channel's level next to the background music, and over a song on Emdad FM. */
export const SOUNDS = { music: 0.8, radio: 1.8 };

export class Sfx {
  private room: AudioNode; private hiss: AudioBuffer; private strings: AudioBuffer[] = []; private trim = 1; private n = 0; private last: Partial<Record<SfxName, number>> = {};
  constructor(private c: BaseAudioContext, private out: AudioNode) {
    const len = Math.floor(c.sampleRate * 1.3), ir = c.createBuffer(2, len, c.sampleRate), verb = c.createConvolver(), low = c.createBiquadFilter(), send = c.createGain();
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    verb.buffer = ir; low.type = 'lowpass'; low.frequency.value = 2600; send.gain.value = 0.3; send.connect(verb).connect(low).connect(out); this.room = send;
    this.hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const h = this.hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  }
  private env(level: number, at: number, attack: number, t: number) {
    const v = level * this.trim, g = this.c.createGain(), n = this.c.currentTime + at; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + attack); g.gain.exponentialRampToValueAtTime(0.0001, n + attack + t);
    g.connect(this.out); g.connect(this.room); return g;
  }
  /** A small wooden bell: a pure note with two faint overtones that fade first. */
  private bell(note: Note, v: number, at = 0, t = 0.5) {
    for (const [k, a, d] of [[1, 1, 1], [2, 0.18, 0.5], [3.98, 0.07, 0.22]] as const) {
      const o = this.c.createOscillator(), n = this.c.currentTime + at; o.frequency.value = N[note] * k; o.connect(this.env(v * a, at, 0.006, t * d)); o.start(n); o.stop(n + t * d + 0.05);
    }
  }
  private wood(v: number, at = 0, f = 210) {
    const o = this.c.createOscillator(), n = this.c.currentTime + at; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * 0.5, n + 0.05); o.connect(this.env(v, at, 0.002, 0.06)); o.start(n); o.stop(n + 0.1);
    this.air(0.018, 1500, 1100, v * 0.5, at, 0.002);
  }
  private air(t: number, from: number, to: number, v: number, at = 0, attack = t * 0.45) {
    const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), n = this.c.currentTime + at; s.buffer = this.hiss; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(from, n); f.frequency.exponentialRampToValueAtTime(to, n + t); s.connect(f).connect(this.env(v, at, attack, t - attack + 0.02)); s.start(n, Math.random() * 0.5); s.stop(n + t + 0.08);
  }
  /** One guitar string: a burst of noise that softens each time it travels along the string. */
  private string(f: number, k: number, v: number, at: number) {
    const sr = this.c.sampleRate, len = Math.floor(sr * 1.8), size = Math.round(sr / f);
    if (!this.strings[k]) {
      const b = this.c.createBuffer(1, len, sr), d = b.getChannelData(0); let low = 0;
      for (let i = 0; i < size; i++) { low += 0.35 * (Math.random() * 2 - 1 - low); d[i] = low; }
      for (let i = size; i < len; i++) d[i] = 0.4985 * (d[i - size]! + d[Math.max(0, i - size - 1)]!);
      for (let i = 0; i < len; i++) d[i]! *= Math.min(1, (len - i) / (sr * 0.5)); this.strings[k] = b;
    }
    const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = this.strings[k]!; g.gain.value = v * this.trim; s.connect(g); g.connect(this.out); g.connect(this.room); s.start(this.c.currentTime + at);
  }
  play(name: SfxName) {
    const now = this.c.currentTime; if (now - (this.last[name] ?? -1) < (name === 'hover' ? 0.09 : 0.045)) return; this.last[name] = now; this.trim = TRIM[name] ?? 1;
    switch (name) {
      case 'hover': this.bell('C6', 0.028, 0, 0.16); break;
      case 'move': this.bell('F5', 0.045, 0, 0.14); break;
      case 'tap': this.wood(0.16); this.bell(TAPS[this.n++ % TAPS.length]!, 0.075, 0.004, 0.26); break;
      case 'open': this.air(0.22, 500, 1500, 0.05); this.bell('F5', 0.085, 0.03, 0.4); this.bell('C6', 0.075, 0.1, 0.55); break;
      case 'back': this.air(0.2, 1400, 480, 0.045); this.bell('C6', 0.065, 0.02, 0.35); this.bell('F5', 0.08, 0.09, 0.5); break;
      case 'near': this.air(0.5, 260, 1100, 0.085); this.bell('F4', 0.07, 0.06, 0.6); this.bell('C5', 0.075, 0.2, 0.75); break;
      case 'far': this.air(0.5, 1100, 240, 0.08); this.bell('C5', 0.07, 0.05, 0.6); this.bell('F4', 0.08, 0.19, 0.85); break;
      case 'enter': this.air(0.6, 220, 1500, 0.09); this.wood(0.16, 0, 130); (['F4', 'C5', 'F5', 'A5', 'C6'] as const).forEach((x, i) => this.bell(x, 0.07, 0.12 + i * 0.075, 0.9)); break;
      case 'leave': this.air(0.6, 1300, 220, 0.085); (['C6', 'A5', 'F5', 'C5'] as const).forEach((x, i) => this.bell(x, 0.062, 0.03 + i * 0.075, 0.8)); break;
      case 'lampOn': this.wood(0.22, 0, 260); this.bell('A5', 0.06, 0.05, 0.6); this.bell('F6', 0.03, 0.1, 0.6); break;
      case 'lampOff': this.wood(0.22, 0, 190); this.bell('D5', 0.06, 0.05, 0.6); break;
      case 'soundOn': (['F5', 'A5', 'C6'] as const).forEach((x, i) => this.bell(x, 0.07, i * 0.09, 0.6)); break;
      case 'soundOff': this.bell('C6', 0.06, 0, 0.2); this.bell('F5', 0.07, 0.08, 0.25); break;
      case 'glass': this.bell('F7', 0.035, 0, 0.7); this.bell('C7', 0.045, 0.012, 0.9); break;
      case 'clock': [0, 0.14, 0.28, 0.42].forEach((at) => { this.bell('C7', 0.028, at, 0.12); this.bell('F6', 0.03, at, 0.14); }); break;
      case 'dial': (['F5', 'A5', 'G5', 'C6', 'D6', 'C6', 'F6'] as const).forEach((x, i) => { this.wood(0.05, i * 0.13); this.bell(x, 0.055, i * 0.13, 0.22); }); this.air(0.6, 400, 1700, 0.05, 1); this.bell('F5', 0.06, 1.35, 0.8); this.bell('C6', 0.06, 1.43, 0.9); break;
      case 'sent': (['C5', 'F5', 'A5', 'C6', 'F6'] as const).forEach((x, i) => this.bell(x, 0.075, i * 0.085, 1)); break;
      case 'strum': [174.61, 261.63, 349.23, 440, 523.25, 698.46].forEach((f, i) => this.string(f, i, 0.16, i * 0.034)); break;
      case 'error': this.bell('D5', 0.08, 0, 0.3); this.bell('G4', 0.09, 0.12, 0.5); break;
    }
  }
}

/** How loud the background music is, set by measuring it next to the sounds above. */
export const MUSIC = 0.1;
/** Background music is evened out and loses some brightness, which leaves room for the sounds and never surprises. */
export function musicChain(c: BaseAudioContext, src: AudioNode): AudioNode {
  const shelf = c.createBiquadFilter(), low = c.createBiquadFilter(), k = c.createDynamicsCompressor();
  low.type = 'highpass'; low.frequency.value = 55; shelf.type = 'highshelf'; shelf.frequency.value = 2200; shelf.gain.value = -7;
  k.threshold.value = -30; k.knee.value = 18; k.ratio.value = 3.5; k.attack.value = 0.08; k.release.value = 0.6; return src.connect(low).connect(shelf).connect(k);
}
