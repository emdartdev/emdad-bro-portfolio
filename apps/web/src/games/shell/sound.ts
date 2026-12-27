import type { GameAudio } from '../../audio/engine.ts';

/** Sounds the new games share, made on the spot. `v` is loudness, 1 for something next to the player. */
export class Sound {
  private buf: AudioBuffer | null = null; private last = new Map<string, number>(); private live: { stop(): void }[] = [];
  constructor(private a: GameAudio) { const c = a.ctx; if (c) { this.buf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } }
  /** Keeps the same sound from piling up when many things happen in one frame. */
  private ok(k: string, gap: number) { const t = this.a.ctx?.currentTime ?? 0; if (t - (this.last.get(k) ?? -1) < gap) return false; this.last.set(k, t); return true; }
  /** Filtered noise that slides from one pitch to another. */
  hiss(t: number, from: number, to: number, v: number, type: BiquadFilterType = 'lowpass', at = 0, q = 0.7) {
    const c = this.a.ctx; if (!c || !this.buf || !this.a.out || v < 0.004) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), n = c.currentTime + at; s.buffer = this.buf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, n); f.frequency.exponentialRampToValueAtTime(to, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0001, n + t); s.connect(f).connect(g).connect(this.a.out); s.start(n, Math.random() * 0.5); s.stop(n + t + 0.02);
  }
  shot(kind: 'pistol' | 'smg' | 'rifle' | 'shotgun' | 'sniper' | 'zap', v = 1) {
    if (v < 0.02 || !this.ok(kind + (v > 0.6), 0.03)) return; const k = { pistol: [0.16, 2600, 150, 0.4], smg: [0.11, 3200, 190, 0.32], rifle: [0.2, 2800, 120, 0.45], shotgun: [0.34, 1900, 85, 0.65], sniper: [0.5, 2300, 70, 0.65], zap: [0.14, 5200, 700, 0.12] }[kind] as [number, number, number, number];
    this.hiss(k[0], k[1], 240, k[3] * v); if (kind === 'zap') this.a.tone(1500, 0.14, { type: 'sawtooth', to: 260, v: 0.06 * v }); else { this.a.tone(k[2], k[0], { type: 'triangle', to: 45, v: 0.32 * v }); this.hiss(k[0] * 2.6, 900, 160, k[3] * 0.22 * v, 'lowpass', 0.04); }
  }
  boom(v = 1) { if (v < 0.02 || !this.ok('boom', 0.05)) return; this.hiss(1.1, 1400, 60, 0.85 * v); this.a.tone(95, 0.7, { to: 28, v: 0.5 * v }); this.hiss(0.12, 5000, 1200, 0.3 * v); }
  punch(v = 1) { if (!this.ok('punch', 0.03)) return; this.hiss(0.09, 1900, 260, 0.55 * v); this.a.tone(170, 0.12, { to: 60, v: 0.34 * v }); }
  heavy(v = 1) { this.hiss(0.2, 1500, 110, 0.75 * v); this.a.tone(120, 0.28, { to: 38, v: 0.5 * v }); }
  block(v = 1) { this.hiss(0.07, 3000, 1400, 0.25 * v, 'bandpass'); this.a.tone(420, 0.09, { type: 'triangle', to: 280, v: 0.13 * v }); }
  swing(v = 1) { this.hiss(0.16, 500, 2600, 0.12 * v, 'bandpass', 0, 1.4); }
  wood(v = 1) { this.a.tone(260, 0.09, { type: 'triangle', to: 130, v: 0.22 * v }); this.hiss(0.06, 1400, 500, 0.3 * v, 'bandpass'); }
  smash(v = 1) { for (let i = 0; i < 4; i++) this.hiss(0.1, 1600 - i * 250, 400, 0.3 * v, 'bandpass', i * 0.04); this.a.tone(150, 0.2, { to: 60, v: 0.25 * v }); }
  step(v = 1) { this.hiss(0.05, 700, 300, 0.09 * v, 'bandpass'); }
  tick(v = 1) { this.a.tone(1500, 0.03, { type: 'square', v: 0.03 * v }); }
  click(v = 1) { this.hiss(0.03, 3500, 1800, 0.2 * v, 'bandpass'); this.a.tone(700, 0.03, { type: 'triangle', v: 0.06 * v }); }
  coin(v = 1) { if (!this.ok('coin', 0.04)) return; this.a.tone(988, 0.07, { type: 'triangle', v: 0.11 * v }); this.a.tone(1319, 0.2, { type: 'triangle', v: 0.11 * v, at: 0.06 }); }
  pick(v = 1) { [523, 784].forEach((f, i) => this.a.tone(f, 0.12, { type: 'triangle', v: 0.13 * v, at: i * 0.06 })); }
  power(v = 1) { this.a.tone(180, 0.5, { type: 'sawtooth', to: 900, v: 0.08 * v }); this.hiss(0.5, 400, 3500, 0.16 * v, 'bandpass'); }
  splash(v = 1) { this.hiss(0.5, 2600, 500, 0.24 * v, 'bandpass'); }
  roar(v = 1) { this.a.tone(150, 0.9, { type: 'sawtooth', to: 52, v: 0.24 * v }); this.a.tone(163, 0.9, { type: 'sawtooth', to: 57, v: 0.2 * v }); this.hiss(0.9, 1100, 200, 0.4 * v, 'bandpass'); }
  no() { this.a.tone(220, 0.14, { type: 'triangle', to: 160, v: 0.13 }); }
  bell(v = 1) { [880, 1760, 2637].forEach((f, i) => this.a.tone(f, 0.9 - i * 0.2, { v: (0.14 * v) / (i + 1) })); }
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.a.tone(f, 0.35, { type: 'triangle', v: 0.15, at: i * 0.1 })); }
  lose() { [440, 392, 330, 262].forEach((f, i) => this.a.tone(f, 0.4, { type: 'triangle', v: 0.13, at: i * 0.17 })); }
  /** An engine or rotor that runs until the game ends. */
  engine(type: OscillatorType = 'sawtooth') {
    const c = this.a.ctx, out = this.a.out; if (!c || !out) return { set: (_f: number, _v: number) => {} }; const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = type; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(out); o.start(); o2.start(); this.live.push({ stop() { o.stop(); o2.stop(); g.disconnect(); } });
    return { set: (hz: number, v: number) => { const n = c.currentTime; o.frequency.setTargetAtTime(hz, n, 0.05); o2.frequency.setTargetAtTime(hz * 0.502, n, 0.05); f.frequency.setTargetAtTime(260 + hz * 5, n, 0.05); g.gain.setTargetAtTime(v, n, 0.06); } };
  }
  /** Steady noise, such as wind, rain or tyres. */
  wash(hz: number, q = 0.6) {
    const c = this.a.ctx, out = this.a.out; if (!c || !out || !this.buf) return { set: (_v: number, _hz?: number) => {} }; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(); this.live.push({ stop() { s.stop(); g.disconnect(); } });
    return { set: (v: number, h?: number) => { g.gain.setTargetAtTime(v, c.currentTime, 0.06); if (h) f.frequency.setTargetAtTime(h, c.currentTime, 0.08); } };
  }
  dispose() { for (const l of this.live) l.stop(); this.live = []; }
}
