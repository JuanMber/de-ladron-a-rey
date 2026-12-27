import type { StageId } from '../campaign/campaign';
import type { LevelId } from '../sim/levels';
import type { Mixer } from './mixer';

/** Las pistas pesan demasiado para ir dentro de la página: se piden aparte. Abriendo el archivo suelto no hay música. */
const FOLDER = './pistas/';

/** Desde y hasta qué segundo se repite cada pista. Las que no lo dicen suenan una vez. */
export const TRACKS = {
  tema: null, ascenso: null, caida: null, 'victoria-ladron': null, 'victoria-mercenario': null, 'victoria-rey': null,
  'mapa-ladron': [29.6054, 61.2011], 'mapa-mercenario': [9.1254, 69.2077], 'mapa-rey': [6.3507, 69.9039],
  'camino-ladron': [17.1828, 44.3318], 'camino-mercenario': [7.651, 34.9063], 'camino-rey': [3.3785, 55.378],
  'pelea-ladron': [26.4359, 67.8286], 'pelea-mercenario': [3.3785, 47.8312], 'pelea-rey': [5.0503, 49.0556],
  acecho: [3.2508, 48.9697], silencio: [4.0287, 31.9955],
  'jefe-callejon': [18.8778, 47.3537], 'jefe-caravana': [14.7679, 69.7327], 'jefe-mazmorras': [18.9359, 50.0389], 'jefe-torre': [18.9359, 51.1516],
  'jefe-aldea': [16.579, 53.2407], 'jefe-puente': [4.5047, 58.2413], 'jefe-foso': [1.8344, 59.2118], 'jefe-fortaleza': [11.2501, 36.7102],
  'jefe-alcoba': [21.0024, 51.4916], 'jefe-shamar': [9.3112, 36.9987], 'jefe-shamu': [11.2965, 45.569], 'jefe-trono': [19.5396, 65.9884],
} as const satisfies Record<string, readonly [number, number] | null>;
export type Track = keyof typeof TRACKS;

export type Mood = 'mapa' | 'camino' | 'acecho' | 'pelea' | 'jefe' | 'silencio';
export type Cue = 'victoria' | 'ascenso' | 'caida';
export interface Moment { mood: Mood; stage: StageId; place: LevelId | null; /** Por dónde va la pelea, de 0 a 1. */ heat: number }

export function trackFor(mood: Mood, stage: StageId, place: LevelId | null): Track {
  if (mood === 'acecho' || mood === 'silencio') return mood;
  if (mood === 'jefe') return place ? `jefe-${place}` : `pelea-${stage}`;
  return `${mood}-${stage}`;
}
export function cueFor(cue: Cue, stage: StageId): Track { return cue === 'victoria' ? `victoria-${stage}` : cue; }

/** Cuánto se oye cada momento: el camino acompaña, el jefe manda. */
const LOUD: Record<Mood | 'aviso', number> = { mapa: 0.9, camino: 0.7, acecho: 0.75, pelea: 0.85, jefe: 1, silencio: 0.7, aviso: 1.1 };
/** Lo que viene después de cada momento, para tenerlo listo. */
const NEXT: Partial<Record<Mood, Mood>> = { camino: 'pelea', acecho: 'pelea', pelea: 'camino', silencio: 'jefe' };
/** Un minuto abierto ocupa más de veinte megas. */
const OPEN = 4;

interface Playing { id: Track; src: AudioBufferSourceNode; gain: GainNode; tone: BiquadFilterNode; since: number; from: number }

/** Pone la pista que toca y pasa de una a otra sin cortes. */
export class Music {
  private readonly bytes = new Map<Track, Promise<ArrayBuffer | null>>();
  private readonly open = new Map<Track, AudioBuffer>();
  private readonly opening = new Set<Track>();
  /** Si una pista no llega, no se vuelve a pedir en cada fotograma. */
  private readonly missing = new Map<Track, number>();
  /** Por dónde iba cada pista al dejarla: la pelea y el camino siguen donde estaban. */
  private readonly left = new Map<Track, number>();
  private playing: Playing | null = null;
  private cue: Track | null = null;
  /** El tema entero se oye una vez, al abrir el mapa. */
  private opened = false;
  private place: LevelId | null = null;

  constructor(private readonly m: Mixer) {}

  /** Se llama en cada fotograma. Mientras la pista nueva no esté lista, sigue la anterior. */
  tick({ mood, stage, place, heat }: Moment): void {
    const { m } = this;
    if (mood !== 'mapa' && this.playing?.id === 'tema') this.opened = true;
    if (place !== this.place) {
      this.place = place;
      this.left.clear();
      if (place) for (const x of ['camino', 'pelea', 'silencio', 'jefe'] as const) void this.fetch(trackFor(x, stage, place));
      if (place) for (const c of ['victoria', 'caida'] as const) void this.fetch(cueFor(c, stage));
    }
    const usual = mood === 'mapa' && !this.opened ? 'tema' : trackFor(mood, stage, place);
    let id = this.cue ?? usual;
    if (this.failed(id)) {
      if (id === this.cue) this.cue = null; else if (id === 'tema') this.opened = true;
      id = trackFor(mood, stage, place);
    }
    if (this.playing?.id !== id) {
      const buffer = this.open.get(id);
      if (buffer) this.start(id, buffer);
      else void this.ready(id);
    }
    const p = this.playing;
    if (!p) return;
    // La pelea empieza más apagada y se abre según avanza.
    const fight = mood === 'pelea' || mood === 'jefe';
    p.gain.gain.setTargetAtTime(LOUD[p.id === this.cue || p.id === 'tema' ? 'aviso' : mood] * (fight ? 0.85 + 0.15 * heat : 1), m.now, 0.25);
    p.tone.frequency.setTargetAtTime(fight ? 6000 + 14000 * heat : 20000, m.now, 0.8);
    const next = NEXT[mood];
    if (next && !this.cue && p.id === id) void this.ready(trackFor(next, stage, place));
  }

  /** Suena una vez por encima de todo; al acabar vuelve lo que toque. */
  announce(cue: Cue, stage: StageId): void {
    this.cue = cueFor(cue, stage);
    this.missing.delete(this.cue);
    // Hace sitio al momento, aunque la pista tarde.
    this.fade(0.25);
  }

  /** Calla un aviso que ya no viene a cuento: te has levantado antes de que acabara. */
  dismiss(cue: Cue): void {
    if (this.cue !== cue) return;
    this.cue = null;
  }

  /** Calla para dejar sitio a la intro, que trae su propio tema: al abrir el mapa ya no hace falta el otro. */
  hush(): void { this.opened = true; this.cue = null; this.fade(0.3); }

  private failed(id: Track): boolean { return this.m.now < (this.missing.get(id) ?? -1); }

  private fetch(id: Track): Promise<ArrayBuffer | null> {
    let b = this.bytes.get(id);
    if (!b) {
      b = fetch(`${FOLDER}${id}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
      this.bytes.set(id, b);
    }
    return b;
  }

  /** Trae y abre una pista. Solo se guardan abiertas las últimas. */
  async ready(id: Track): Promise<void> {
    if (this.open.has(id) || this.opening.has(id) || this.failed(id)) return;
    this.opening.add(id);
    try {
      const raw = await this.fetch(id);
      if (!raw) throw new Error(id);
      // Abrir la pista gasta la copia; la buena se queda.
      const buffer = await this.m.ctx.decodeAudioData(raw.slice(0));
      this.open.set(id, buffer);
      for (const old of this.open.keys()) {
        if (this.open.size <= OPEN) break;
        if (old !== id && old !== this.playing?.id) this.open.delete(old);
      }
    } catch {
      this.bytes.delete(id);
      this.missing.set(id, this.m.now + 20);
    }
    this.opening.delete(id);
  }

  private fade(time: number): void {
    const p = this.playing;
    if (!p) return;
    const { now } = this.m;
    const loop = TRACKS[p.id];
    let at = p.from + now - p.since;
    if (loop && at > loop[1]) at = loop[0] + ((at - loop[0]) % (loop[1] - loop[0]));
    if (loop && !p.id.startsWith('jefe')) this.left.set(p.id, at);
    p.src.onended = () => { p.gain.disconnect(); };
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setTargetAtTime(0, now, time);
    p.src.stop(now + time * 7);
    this.playing = null;
  }

  private start(id: Track, buffer: AudioBuffer): void {
    const { ctx, now, bus } = this.m;
    const once = !TRACKS[id];
    this.fade(once ? 0.15 : 0.4);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const loop = TRACKS[id];
    if (loop) { src.loop = true; [src.loopStart, src.loopEnd] = loop; }
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass'; tone.frequency.value = 20000;
    const gain = ctx.createGain();
    const from = this.left.get(id) ?? 0;
    // Si se retoma a medias, entra poco a poco; si empieza, con su propio arranque.
    gain.gain.setValueAtTime(from ? 0 : LOUD.camino, now);
    src.connect(tone).connect(gain).connect(bus.music);
    src.start(now, from);
    src.onended = () => {
      gain.disconnect();
      if (this.playing?.src !== src) return;
      this.playing = null;
      if (id === 'tema') this.opened = true;
      if (id === this.cue) this.cue = null;
    };
    this.playing = { id, src, gain, tone, since: now, from };
  }
}
