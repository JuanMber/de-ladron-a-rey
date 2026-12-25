import type { StageId } from '../campaign/campaign';
import type { LevelId } from '../sim/levels';
import type { Mixer } from './mixer';
import { CUES, pieceFor, read, type Cue, type Drum, type Mood, type Part, type Piece, type Section, type Who } from './score';

const FILES = import.meta.glob<string>('./orquesta/*.mp3', { query: '?inline', import: 'default', eager: true });

/** Sitio en el escenario, cuánto va al eco, cuánto tarda en entrar la nota y cuánto en irse. */
const SEATS: Record<Who | 'coro', readonly [pan: number, wet: number, attack: number, release: number]> = {
  cello: [0.3, 0.5, 0.08, 0.35], arco: [0.22, 0.25, 0.004, 0.12], violin: [-0.35, 0.55, 0.07, 0.35], tremolo: [-0.2, 0.55, 0.15, 0.5],
  trompa: [-0.15, 0.55, 0.03, 0.22], trombon: [0.25, 0.45, 0.02, 0.2], golpe: [0.2, 0.4, 0.004, 0.15], trompeta: [0.1, 0.45, 0.015, 0.16],
  oboe: [-0.1, 0.5, 0.02, 0.16], arpa: [-0.4, 0.5, 0.002, 0.9], coro: [0, 0.35, 0.6, 1],
};
/** Quien suele llevar la melodía va por delante del acompañamiento. */
const FORWARD: Partial<Record<Who | 'coro', number>> = { oboe: 1.5, trompeta: 1.55, trompa: 1.45, violin: 1.8, trombon: 1.15 };
const DRUM_PAN: Partial<Record<Drum, number>> = { caja: -0.3, tek: 0.3, mano: -0.2, yunque: 0.4, pandereta: 0.45, cascabel: -0.45, tambor: 0.12 };
/** El timbal grabado da un do sostenido algo alto; todo está en re. */
const TIMPANI = 2 ** (0.62 / 12);
const HIT: Record<string, number> = { X: 1, x: 0.62, o: 0.36 };
/** Lo más que da de sí una grabación antes de que empiece a apagarse. */
const AHEAD = 0.18;

interface Event { at: number; len: number; part: Part; keys: number[] }
interface Ready { len: number; notes: Map<number, Event[]> }
/** Cuánto se oye cada momento: el mapa se escucha, el camino acompaña. */
const LOUD: Record<Mood, number> = { mapa: 1.3, camino: 1.5, acecho: 1.6, pelea: 1.05, jefe: 1.2, silencio: 1.5 };
/** Lo que está sonando ahora; al cambiar de música se apaga entero sin cortar el eco de golpe. */
interface Strand { dry: GainNode; wet: GainNode; seats: Map<string, AudioNode> }

export interface Moment { mood: Mood; stage: StageId; place: LevelId | null; /** Por dónde va la pelea, de 0 a 1. */ heat: number }

const sections = new WeakMap<Section, Ready>();
function ready(s: Section, bar: number): Ready {
  let r = sections.get(s);
  if (r) return r;
  const len = s.bars * bar;
  const notes = new Map<number, Event[]>();
  for (const part of s.parts) {
    const line = read(part.line, bar);
    for (let from = 0; from < len; from += line.len) {
      for (const n of line.notes) {
        const at = from + n.at;
        const e = { at, len: n.len, part, keys: n.keys };
        if (notes.has(at)) notes.get(at)!.push(e); else notes.set(at, [e]);
      }
    }
  }
  sections.set(s, r = { len, notes });
  return r;
}

/** Toca la partitura con las notas grabadas y va cambiando con la pelea. */
export class Music {
  private readonly zones = new Map<string, { key: number; buffer: AudioBuffer; start: number }[]>();
  private readonly hits = new Map<string, { buffer: AudioBuffer; start: number }>();
  private readonly choir: AudioBuffer;
  private strand: Strand | null = null;
  private piece: Piece | null = null;
  private cue: Piece | null = null;
  private part = 0;
  private step = 0;
  private next = 0;
  readonly loaded: Promise<void>;

  constructor(private readonly m: Mixer) {
    this.choir = this.throats();
    this.loaded = Promise.all(Object.entries(FILES).map(async ([path, url]) => {
      const take = await m.decode(url);
      if (!take) return;
      const [, name, key] = /([a-z]+)(?:-(\d+))?\.mp3$/.exec(path)!;
      if (!key) { this.hits.set(name!, take); return; }
      const zone = this.zones.get(name!) ?? [];
      zone.push({ key: Number(key), ...take });
      this.zones.set(name!, zone);
    })).then(() => {});
  }

  /** Coro: dos gargantas algo desafinadas en re. Los armónicos caben enteros en el bucle, para que no chasque. */
  private throats(): AudioBuffer {
    const rate = 8000;
    const b = this.m.ctx.createBuffer(1, rate * 4, rate);
    const d = b.getChannelData(0);
    const waves = [73.25, 73.75].flatMap((f) => Array.from({ length: 16 }, (_, n) => {
      const h = f * (n + 1);
      const mouth = [[250, 110, 1], [480, 70, 1.5], [860, 90, 0.8]].reduce((a, [c, w, l]) => a + l! * Math.exp(-(((h - c!) / w!) ** 2)), 0.05);
      return [2 * Math.PI * h, (mouth / (n + 1)) * 1.5, Math.random() * 6.3] as const;
    })).filter(([, a]) => a > 0.012);
    for (let i = 0; i < d.length; i++) for (const [w, a, p] of waves) d[i]! += a * Math.sin((w * i) / rate + p);
    // A la misma altura que las notas grabadas.
    const loud = Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length);
    for (let i = 0; i < d.length; i++) d[i]! *= 0.11 / loud;
    return b;
  }

  /** Se llama en cada fotograma: programa con un poco de adelanto lo que toca sonar. */
  tick({ mood, stage, place, heat }: Moment): void {
    const { m } = this;
    const piece = this.cue ?? pieceFor(mood, stage, place);
    if (piece !== this.piece) this.start(piece, this.cue ? 1.15 : LOUD[mood]);
    // Tras una pausa larga no se recupera lo perdido.
    if (this.next < m.now - 0.3) this.next = m.now + 0.05;
    while (this.next < m.now + AHEAD) {
      const s = piece.form[this.part]!;
      const r = ready(s, piece.bar);
      this.sound(s, r, piece, heat, Math.max(m.now, this.next));
      this.next += 15 / piece.bpm;
      if (++this.step < r.len) continue;
      this.step = 0;
      if (++this.part < piece.form.length) continue;
      this.part = piece.loop;
      if (this.cue) { this.cue = null; return; }
    }
  }

  /** Suena una vez por encima de todo; al acabar vuelve lo que toque. */
  announce(cue: Cue, stage: StageId): void { this.cue = CUES[stage][cue]; }

  private start(piece: Piece, loud: number): void {
    const { m } = this;
    const { ctx } = m;
    if (this.strand) {
      for (const g of [this.strand.dry, this.strand.wet]) { g.gain.setTargetAtTime(0, m.now, 0.28); setTimeout(() => g.disconnect(), 4000); }
    }
    const dry = ctx.createGain();
    const wet = ctx.createGain();
    dry.gain.value = loud;
    wet.gain.value = loud * 0.7;
    dry.connect(m.bus.music);
    wet.connect(m.reverb);
    this.strand = { dry, wet, seats: new Map() };
    this.piece = piece;
    this.part = 0;
    this.step = 0;
    this.next = m.now + 0.06;
  }

  /** La silla de cada instrumento: su sitio en estéreo y su eco. */
  private seat(name: string, pan: number, wet: number): AudioNode {
    const { ctx } = this.m;
    const s = this.strand!;
    const known = s.seats.get(name);
    if (known) return known;
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    p.connect(s.dry);
    const send = ctx.createGain();
    send.gain.value = wet;
    p.connect(send).connect(s.wet);
    s.seats.set(name, p);
    return p;
  }

  private sound(s: Section, r: Ready, piece: Piece, heat: number, t: number): void {
    const step = 15 / piece.bpm;
    for (const e of r.notes.get(this.step) ?? []) {
      if ((e.part.heat ?? 0) > heat) continue;
      // En un acorde se reparte la fuerza entre las notas.
      const vol = (e.part.vol / Math.sqrt(e.keys.length)) * (0.93 + Math.random() * 0.14);
      for (const key of e.keys) this.note(e.part.who, key, e.len * step, vol, t + Math.random() * 0.01);
    }
    for (const b of s.beats) {
      if ((b.heat ?? 0) > heat) continue;
      const c = b.line[this.step % b.line.length]!;
      if (c !== '.') this.drum(b.drum, b.vol * HIT[c]! * (0.92 + Math.random() * 0.16), t + Math.random() * 0.006);
    }
  }

  private note(who: Who | 'coro', key: number, len: number, vol: number, t: number): void {
    const { m } = this;
    const [pan, wet, attack, release] = SEATS[who];
    vol *= FORWARD[who] ?? 1;
    const src = m.ctx.createBufferSource();
    let start = 0;
    let rate: number;
    if (who === 'coro') {
      src.buffer = this.choir; src.loop = true; start = Math.random() * 3;
      rate = 2 ** ((key - 38) / 12);
    } else {
      const zone = this.zones.get(who)?.reduce((a, b) => (Math.abs(b.key - key) < Math.abs(a.key - key) ? b : a));
      if (!zone) return;
      src.buffer = zone.buffer; start = zone.start;
      rate = 2 ** ((key - zone.key) / 12);
    }
    if (!m.admit(src, 'music')) return;
    src.playbackRate.value = rate;
    const g = m.ctx.createGain();
    const rise = Math.min(attack, len * 0.4);
    // El arpa se deja vibrar; los demás callan cuando acaba la nota.
    const off = t + (who === 'arpa' ? Math.max(len, 0.7) : len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + rise);
    g.gain.setValueAtTime(vol, Math.max(t + rise, off - release * 0.35));
    g.gain.linearRampToValueAtTime(0.0001, off + release);
    src.connect(g).connect(this.seat(who, pan, wet));
    src.start(t, start);
    src.stop(off + release + 0.02);
  }

  private drum(name: Drum, vol: number, t: number): void {
    const { m } = this;
    const hit = this.hits.get(name);
    if (!hit) return;
    const src = m.ctx.createBufferSource();
    if (!m.admit(src, 'music')) return;
    src.buffer = hit.buffer;
    src.playbackRate.value = name === 'timbal' || name === 'redoble' ? TIMPANI : 0.98 + Math.random() * 0.04;
    const g = m.ctx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(this.seat(name, DRUM_PAN[name] ?? 0, 0.3));
    src.start(t, hit.start);
  }
}
