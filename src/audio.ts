import type { SimEvent } from './sim/types';

/** Sonidos provisionales sintetizados. Sirven para juzgar el peso, no son el sonido final. */
export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private storm: GainNode | null = null;
  private raining = true;
  muted = false;

  /** El navegador solo deja sonar tras un gesto de quien juega. */
  unlock(): void {
    if (this.ctx) { void this.ctx.resume().catch(() => {}); return; }
    try {
      const ctx = new AudioContext();
      this.ctx = ctx;
      const comp = ctx.createDynamicsCompressor();
      comp.connect(ctx.destination);
      this.out = ctx.createGain();
      this.out.gain.value = this.muted ? 0 : 0.7;
      this.out.connect(comp);
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      this.rain();
    } catch { this.ctx = null; }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.out) this.out.gain.value = m ? 0 : 0.7;
  }

  pause(on: boolean): void { if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }

  private rain(): void {
    const { ctx, out, noise } = this;
    if (!ctx || !out || !noise) return;
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.value = this.raining ? 0.035 : 0;
    this.storm = g;
    s.connect(f).connect(g).connect(out);
    s.start();
  }

  private burst(freq: number, len: number, vol: number, type: BiquadFilterType = 'lowpass', q = 0.8, sweep = 0.4, delay = 0): void {
    const { ctx, out, noise } = this;
    if (!ctx || !out || !noise) return;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random() * 0.5, len + 0.05);
  }

  private tone(from: number, to: number, len: number, vol: number, type: OscillatorType = 'sine'): void {
    const { ctx, out } = this;
    if (!ctx || !out) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len + 0.02);
  }

  private steel(vol: number): void {
    for (const f of [1870, 2790, 4130]) this.tone(f * (0.97 + Math.random() * 0.06), f * 0.98, 0.28, vol, 'triangle');
    this.burst(5200, 0.06, vol * 2, 'highpass');
  }

  /** Bajo techo y en la estepa no se oye llover. */
  setRain(on: boolean): void {
    this.raining = on;
    if (this.storm) this.storm.gain.value = on ? 0.035 : 0;
  }

  coins(): void { for (const f of [2100, 2640, 3180]) this.tone(f, f * 0.99, 0.18, 0.06, 'triangle'); }

  thunder(): void { this.burst(180, 2.6, 0.5, 'lowpass', 0.5, 0.3, 0.5); }

  play(events: readonly SimEvent[]): void {
    if (!this.ctx) return;
    for (const e of events) {
      switch (e.type) {
        case 'alarm': this.tone(220, 150, 0.3, 0.35, 'sawtooth'); break;
        case 'robbed': this.coins(); break;
        case 'drink': this.burst(500, 0.18, 0.3, 'bandpass', 3, 0.6); break;
        case 'weaponBreak': this.steel(0.2); this.burst(1600, 0.3, 0.7); break;
        case 'collapse': this.tone(90, 40, 0.25, 0.4); this.burst(500, 0.2, 0.35); break;
        case 'cast': this.tone(180, 420, 0.4, 0.28, 'triangle'); this.burst(2600, 0.4, 0.14, 'bandpass', 3, 1.6); break;
        case 'erupt': this.burst(700, 0.45, 0.55, 'lowpass', 0.8, 0.25); this.tone(70, 40, 0.4, 0.5); break;
        case 'blink': case 'vanish': this.tone(700, 160, 0.35, 0.2, 'triangle'); break;
        case 'summon': this.tone(62, 88, 0.9, 0.4, 'sawtooth'); break;
        case 'howl': this.tone(330, 620, 0.9, 0.26, 'triangle'); break;
        case 'signal': this.tone(196, 262, 0.7, 0.3, 'sawtooth'); break;
        case 'thud': this.tone(95, 42, 0.22, 0.7); this.burst(420, 0.14, 0.5); break;
        case 'gateBreak': this.tone(80, 26, 0.9, 1); this.burst(1200, 0.7, 0.9); break;
        case 'wardHit': this.burst(900, 0.5, 0.4, 'bandpass', 0.8, 0.5); break;
        case 'wardLost': this.burst(500, 1.6, 0.9); break;
        case 'fallen': this.tone(150, 60, 0.4, 0.4, 'triangle'); break;
        case 'shove': this.burst(520, 0.16, 0.5); break;
        case 'swing': {
          if (e.attack === 'shoot') { this.tone(320, 120, 0.12, 0.3, 'triangle'); break; }
          if (e.attack === 'bite') { this.tone(140, 90, 0.2, 0.3, 'sawtooth'); break; }
          const big = e.attack === 'heavy' || e.attack === 'smash' || e.attack === 'execute';
          this.burst(big ? 700 : 1500, big ? 0.26 : 0.14, big ? 0.35 : 0.22, 'bandpass', 1.4, 0.45);
          break;
        }
        case 'hit':
          this.tone(e.heavy ? 130 : 170, 38, e.heavy ? 0.32 : 0.16, e.heavy ? 0.95 : 0.55);
          this.burst(e.heavy ? 1500 : 2300, e.heavy ? 0.2 : 0.1, e.heavy ? 0.7 : 0.45);
          break;
        case 'block': this.steel(0.11); this.tone(120, 60, 0.1, 0.4); break;
        case 'clang': this.steel(0.15); break;
        case 'guardBreak': case 'shieldBreak':
          this.steel(0.12); this.tone(110, 32, 0.4, 0.9); this.burst(900, 0.35, 0.8); break;
        case 'finisher': this.tone(105, 27, 0.7, 1); this.burst(1900, 0.4, 0.8); break;
        case 'throw': this.burst(600, 0.2, 0.4); break;
        case 'fall': this.tone(85, 34, 0.2, 0.6); this.burst(420, 0.18, 0.4); break;
        case 'dodge': this.burst(900, 0.16, 0.16, 'bandpass', 0.8, 0.5); break;
        case 'grab': this.burst(700, 0.08, 0.35); break;
        case 'encounter': this.tone(72, 58, 1.1, 0.5, 'sawtooth'); this.tone(108, 87, 1.1, 0.25, 'sawtooth'); break;
        case 'kneel': this.tone(92, 46, 1.6, 0.6, 'triangle'); break;
        case 'clear': this.tone(64, 60, 0.6, 0.5); break;
        default: break;
      }
    }
  }
}
