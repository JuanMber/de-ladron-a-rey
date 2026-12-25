import type { StageId } from '../campaign/campaign';
import type { Mixer } from './mixer';

/** `silencio`: justo antes del jefe no suena nada; es el aviso. */
export type Mood = 'mapa' | 'camino' | 'acecho' | 'pelea' | 'jefe' | 'silencio';

const BPM: Record<Mood, number> = { mapa: 68, camino: 76, acecho: 60, pelea: 104, jefe: 118, silencio: 60 };

/** Un compás en semicorcheas. T y t: tambor grande; m: timbal; r: aro; x: hierro. */
const BEATS: Record<StageId, Record<'pelea' | 'jefe', readonly string[]>> = {
  ladron: {
    pelea: ['T..t..T...t.T...', '..m...m..m....mm', 'r.rrr.r.r.rrr.r.'],
    jefe: ['T..T..T.T..T.tTt', '..mm..m...mm.mmm', 'rrr.rrr.rrr.rrrr', 'x.......x.......'],
  },
  mercenario: {
    pelea: ['T...T..tT...T.tt', '......m.......mm', 'x.......x.......', 'r...r...r...r.r.'],
    jefe: ['T.t.T.tTT.t.T.TT', '..m...m...m.mmmm', 'x...x...x...x.x.', 'r.r.r.r.r.r.r.r.'],
  },
  rey: {
    pelea: ['T.....T.T.....tt', '..r.r...r.r.r...', '....m.......m.mm', 'x...............'],
    jefe: ['T.tT..T.T.tT..TT', '....m..m....mmmm', 'x.....x.x.....x.', 'rr.rrr.rrr.rrr.r'],
  },
};

/** Semitonos sobre re. Zamora suena a oriente; la frontera, a norte; la corona, a lo que pesa. */
const SCALES: Record<StageId, readonly number[]> = { ladron: [0, 1, 4, 5, 7, 8, 10, 12, 13], mercenario: [0, 2, 3, 5, 7, 9, 10, 12, 14], rey: [0, 2, 3, 5, 7, 8, 11, 12, 14] };
/** Frases en corcheas: grados de la escala; -1 calla. */
const PHRASES: readonly (readonly number[])[] = [
  [4, -1, 5, 4, 3, -1, 2, -1], [0, -1, -1, 2, 3, 2, 1, 0], [7, -1, 6, 5, 4, -1, -1, -1], [2, 3, 4, -1, 3, 2, 1, -1], [0, -1, 4, -1, -1, 3, 1, 0], [4, 5, 7, -1, 5, 4, 5, -1],
];
const RIFFS: Record<StageId, readonly number[]> = { ladron: [0, 0, 1, 0, 0, 0, -2, -1], mercenario: [0, 0, 3, 0, 0, 0, -2, -4], rey: [0, 3, 5, 3, 0, -4, -5, -1] };
const D2 = 73.42;
const hz = (semi: number): number => D2 * 2 ** (semi / 12);

/** Música compuesta sobre la marcha: percusión, cuerda pulsada, cuernos y un bordón. */
export class Music {
  private readonly drums: Record<'T' | 't' | 'm' | 'r' | 'x', AudioBuffer>;
  private readonly string: AudioBuffer;
  private readonly choir: AudioBuffer;
  private mood: Mood | null = null;
  private stage: StageId = 'ladron';
  private step = 0;
  private next = 0;
  private phrase: readonly number[] | null = null;

  constructor(private readonly m: Mixer) {
    const drum = (len: number, from: number, to: number, skin: number, bright: number): AudioBuffer => this.render(len, (t, s) => {
      s.phase += (to + (from - to) * Math.exp(-t * 28)) / m.ctx.sampleRate;
      s.y += (Math.random() * 2 - 1 - s.y) * bright;
      const body = Math.sin(s.phase * 2 * Math.PI) + 0.4 * Math.sin(s.phase * 2 * Math.PI * 1.59) * Math.exp(-t * 9) + 0.25 * Math.sin(s.phase * 2 * Math.PI * 2.92) * Math.exp(-t * 16);
      return body * Math.exp(-t * (3.6 / len)) * 0.62 + s.y * Math.exp(-t * 45) * skin;
    });
    const big = drum(1.3, 150, 58, 1.1, 0.3);
    this.drums = {
      T: big, t: big, m: drum(0.6, 210, 118, 0.9, 0.4), r: drum(0.09, 900, 620, 0.8, 0.7),
      x: this.render(1.4, (t) => [523, 1187, 1693, 2411, 3307].reduce((a, f, i) => a + Math.sin(2 * Math.PI * f * t + i) * Math.exp(-t * (4 + i * 2.2)), 0) * 0.22),
    };
    // Coro: dos gargantas algo desafinadas. Se suman armónicos que caben enteros en el bucle, para que no chasque.
    const loop = 4;
    const throats = [73.25, 73.75].map((f) => Array.from({ length: 16 }, (_, n) => {
      const h = f * (n + 1);
      const mouth = [[250, 110, 1], [480, 70, 1.5], [860, 90, 0.8]].reduce((a, [c, w, l]) => a + l! * Math.exp(-(((h - c!) / w!) ** 2)), 0.05);
      return [2 * Math.PI * h, (mouth / (n + 1)) * 1.5, Math.random() * 6.3] as const;
    }).filter(([, a]) => a > 0.012)).flat();
    this.choir = this.render(loop, (t) => { let v = 0; for (const [w, a, p] of throats) v += a * Math.sin(w * t + p); return v; }, false, 8000);
    // Cuerda pulsada (Karplus-Strong), afinada en re.
    const period = Math.round(m.ctx.sampleRate / (D2 * 2));
    const ring = Float32Array.from({ length: period }, () => Math.random() * 2 - 1);
    let k = 0;
    this.string = this.render(1.9, (t) => {
      const v = ring[k]!;
      const n = (k + 1) % period;
      ring[k] = (v * 0.52 + ring[n]! * 0.48) * 0.9965;
      k = n;
      return v * Math.min(1, t * 400) * Math.exp(-t * 1.3) * 0.8;
    });
  }

  private render(len: number, f: (t: number, s: { phase: number; y: number }) => number, fade = true, rate = this.m.ctx.sampleRate): AudioBuffer {
    const { ctx } = this.m;
    const b = ctx.createBuffer(1, Math.floor(rate * len), rate);
    const d = b.getChannelData(0);
    const s = { phase: 0, y: 0 };
    for (let i = 0; i < d.length; i++) d[i] = f(i / rate, s) * (fade ? Math.min(1, (d.length - i) / 400) : 1);
    return b;
  }

  /** Se llama en cada fotograma: programa con un poco de adelanto lo que toca sonar. */
  tick(mood: Mood, stage: StageId): void {
    const { m } = this;
    const loud = (x: Mood | null): boolean => x === 'pelea' || x === 'jefe';
    if (mood !== this.mood || stage !== this.stage) {
      // La pelea entra de golpe; lo demás espera al siguiente compás.
      if (loud(mood) !== loud(this.mood) || mood === 'silencio' || this.mood === null || stage !== this.stage) { this.step = 0; this.next = m.now + 0.06; }
      this.mood = mood;
      this.stage = stage;
    }
    if (this.next < m.now - 0.3) this.next = m.now + 0.05;
    while (this.next < m.now + 0.18) {
      this.sound(this.next - m.now, mood, stage);
      this.next += 60 / BPM[mood] / 4;
      this.step++;
    }
  }

  private sound(delay: number, mood: Mood, stage: StageId): void {
    const { m } = this;
    const s = this.step % 16;
    const bar = Math.floor(this.step / 16);
    const long = (60 / BPM[mood]) * 4;
    delay = Math.max(0, delay);
    if (mood === 'silencio') { if (s === 0 && bar % 2 === 0) this.pad([0], long * 2, 0.05, delay); return; }

    if (mood === 'pelea' || mood === 'jefe') {
      for (const line of BEATS[stage][mood]) {
        const c = line[s] as 'T' | 't' | 'm' | 'r' | 'x' | '.';
        if (c === '.') continue;
        const vol = { T: 0.95, t: 0.5, m: 0.6, r: 0.3, x: 0.35 }[c] * (0.9 + Math.random() * 0.2);
        m.buffer(this.drums[c], { bus: 'music', vol, delay, pan: { T: 0, t: -0.1, m: 0.25, r: -0.35, x: 0.4 }[c], wet: 0.18, rate: 0.98 + Math.random() * 0.04 });
      }
      // Cada cuatro compases respira la melodía; con el jefe no descansa.
      const riff = RIFFS[stage][(Math.floor(this.step / 4)) % 8]!;
      if (s % 4 === 0 && (mood === 'jefe' || bar % 4 >= 2)) this.horn(riff, long / 4 * 0.9, mood === 'jefe' ? 0.2 : 0.15, delay);
      if (s === 0 && bar % 2 === 0) this.pad(mood === 'jefe' ? [0, 7, 12] : [0, 7], long * 2, 0.12, delay);
      return;
    }

    if (s === 0 && bar % 2 === 0) this.pad(bar % 8 === 6 ? [{ ladron: 1, mercenario: -2, rey: -4 }[stage], 5] : [0, 7], long * 2.1, 0.14, delay);
    if (s === 0 || (s === 10 && mood !== 'mapa')) m.buffer(this.drums.t, { bus: 'music', vol: s === 0 ? 0.42 : 0.24, delay, wet: 0.5, rate: 0.85 });
    if (mood === 'acecho') { if (s === 8 && bar % 2 === 1) this.pluck(0, 0.3, delay); return; }
    if (s === 0) this.phrase = Math.random() < 0.68 ? PHRASES[Math.floor(Math.random() * PHRASES.length)]! : null;
    if (s % 2 === 0 && this.phrase) {
      const g = this.phrase[s / 2]!;
      if (g < 0) return;
      const note = SCALES[stage][g]!;
      if (stage === 'ladron') this.pluck(note, 0.5, delay);
      // El norte toca la mitad de notas, más largas.
      else if (s % 4 === 0) this.horn(note + 12, long / 4 * 1.3, 0.12, delay);
      else this.pluck(note - 5, 0.16, delay);
    }
  }

  private pluck(semi: number, vol: number, delay: number): void {
    this.m.buffer(this.string, { bus: 'music', vol: vol * (0.85 + Math.random() * 0.3), delay: delay + Math.random() * 0.012, rate: 2 ** (semi / 12), wet: 0.45, pan: -0.15 });
  }

  /** Cuerno: tres sierras algo desafinadas que se abren al soplar. */
  private horn(semi: number, len: number, vol: number, delay: number): void {
    const { m } = this;
    const { ctx } = m;
    const t = m.now + delay;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(260, t);
    f.frequency.linearRampToValueAtTime(1250, t + Math.min(0.14, len * 0.4));
    f.frequency.linearRampToValueAtTime(500, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.05);
    g.gain.setValueAtTime(vol, t + len * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.15);
    for (const cents of [-7, 0, 8]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = hz(semi + 12); o.detune.value = cents;
      o.connect(f); o.start(t); o.stop(t + len + 0.2);
    }
    f.connect(g);
    m.route(g, { bus: 'music', wet: 0.5, pan: 0.12 });
  }

  /** Bordón: voces graves en «o» que entran y salen despacio. */
  private pad(semis: readonly number[], len: number, vol: number, delay: number): void {
    const { m } = this;
    const t = m.now + delay;
    const g = m.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + len * 0.3);
    g.gain.setValueAtTime(vol, t + len * 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t + len * 1.15);
    for (const s of semis) {
      const o = m.ctx.createBufferSource();
      o.buffer = this.choir; o.loop = true; o.playbackRate.value = 2 ** (s / 12);
      o.connect(g); o.start(t, Math.random()); o.stop(t + len * 1.16);
    }
    m.route(g, { bus: 'music', wet: 0.5 });
  }
}
