/* Petits bruitages d'arcade synthétisés (aucun fichier son à charger) */

type Tone = { f: number; to?: number; d: number; type?: OscillatorType; v?: number; at?: number };

export class Sfx {
  private ctx: AudioContext | null = null;
  muted = false;

  private audio() {
    if (this.muted) return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  /** À appeler sur un clic ou une touche, pour que le navigateur autorise le son */
  unlock() {
    this.audio();
  }

  private play(tones: Tone[]) {
    const ctx = this.audio();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const t of tones) {
      const start = now + (t.at ?? 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = t.type ?? "square";
      osc.frequency.setValueAtTime(t.f, start);
      if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, start + t.d);
      gain.gain.setValueAtTime(t.v ?? 0.06, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + t.d);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + t.d + 0.02);
    }
  }

  jump() {
    this.play([{ f: 320, to: 760, d: 0.16, v: 0.04 }]);
  }
  bump() {
    this.play([{ f: 140, to: 70, d: 0.12, type: "triangle", v: 0.12 }]);
  }
  flip() {
    this.play([{ f: 520, to: 260, d: 0.14, v: 0.05 }]);
  }
  kick() {
    this.play([
      { f: 660, d: 0.07, v: 0.05 },
      { f: 990, d: 0.12, v: 0.05, at: 0.06 },
    ]);
  }
  token() {
    this.play([
      { f: 988, d: 0.06, type: "square", v: 0.04 },
      { f: 1319, d: 0.22, type: "square", v: 0.04, at: 0.06 },
    ]);
  }
  f5() {
    this.play([
      { f: 90, to: 40, d: 0.45, type: "sawtooth", v: 0.12 },
      { f: 60, to: 30, d: 0.5, type: "triangle", v: 0.15 },
    ]);
  }
  death() {
    this.play([
      { f: 700, to: 500, d: 0.15, v: 0.05 },
      { f: 500, to: 300, d: 0.18, v: 0.05, at: 0.16 },
      { f: 300, to: 90, d: 0.4, v: 0.05, at: 0.36 },
    ]);
  }
  phase() {
    [523, 659, 784, 1047].forEach((f, i) => this.play([{ f, d: 0.13, v: 0.04, at: i * 0.11 }]));
  }
  clear() {
    [784, 988, 1175, 1568].forEach((f, i) => this.play([{ f, d: 0.16, v: 0.045, at: i * 0.09, type: "triangle" }]));
  }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.play([{ f, d: 0.28, v: 0.05, at: i * 0.22, type: "triangle" }]));
  }
  extra() {
    [784, 1047, 1319, 1568, 2093].forEach((f, i) => this.play([{ f, d: 0.1, v: 0.035, at: i * 0.07 }]));
  }

  dispose() {
    void this.ctx?.close();
    this.ctx = null;
  }
}
