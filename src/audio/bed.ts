import type { LevelId } from '../sim/levels';
import type { Mixer, Room } from './mixer';

const FILES = import.meta.glob<string>('./ambiente/*.mp3', { query: '?inline', import: 'default', eager: true });
/** Cada grabación lleva a los lados un poco de más, para que el bucle no chasque. */
const EDGE = 0.1;

/** `cripta`: goteo y aire de piedra. `presencia`: un rumor que no es de este mundo. */
export const LAYERS = ['cripta', 'fuego', 'gentio', 'grillos', 'lluvia', 'presencia', 'rio', 'viento'] as const;
type Layer = typeof LAYERS[number];

/** Qué se oye en cada sitio, y con qué eco. */
const PLACES: Record<LevelId | 'mapa', readonly [Room, Partial<Record<Layer, number>>]> = {
  mapa: ['campo', { viento: 0.4 }],
  callejon: ['calle', { lluvia: 1, viento: 0.3, fuego: 0.4 }],
  caravana: ['campo', { grillos: 0.6, viento: 0.4, fuego: 0.9 }],
  mazmorras: ['cripta', { cripta: 1, fuego: 0.4 }],
  torre: ['sala', { viento: 0.7, presencia: 0.8, lluvia: 0.3 }],
  aldea: ['campo', { viento: 0.6, fuego: 0.8, grillos: 0.3 }],
  puente: ['campo', { rio: 1, viento: 0.4 }],
  foso: ['calle', { gentio: 1, fuego: 0.4 }],
  fortaleza: ['calle', { lluvia: 1, viento: 0.6, fuego: 0.4 }],
  alcoba: ['sala', { viento: 0.4, fuego: 0.7, presencia: 0.4 }],
  shamar: ['calle', { viento: 0.5, fuego: 1, gentio: 0.3 }],
  shamu: ['campo', { viento: 1, presencia: 0.5, fuego: 0.4 }],
  trono: ['sala', { viento: 0.3, fuego: 0.8 }],
};

/** El ambiente: capas que se repiten sin parar. */
export class Bed {
  private place: LevelId | 'mapa' | null = null;
  private out: GainNode | null = null;
  private running: AudioBufferSourceNode[] = [];
  private readonly open = new Map<Layer, Promise<AudioBuffer | null>>();

  constructor(private readonly m: Mixer) {}

  enter(place: LevelId | 'mapa'): void {
    if (place === this.place) return;
    this.place = place;
    const { m } = this;
    const [room, layers] = PLACES[place];
    m.enter(room);
    this.out?.gain.setTargetAtTime(0, m.now, 0.15);
    for (const s of this.running) s.stop(m.now + 1);
    this.running = [];
    const out = this.out = m.ctx.createGain();
    out.gain.setValueAtTime(0, m.now);
    out.connect(m.bus.bed);
    void Promise.all((Object.entries(layers) as [Layer, number][]).map(async ([name, vol]) => {
      const buffer = await this.load(name);
      if (buffer && this.out === out) this.layer(buffer, vol, out);
    })).then(() => { if (this.out === out) out.gain.setTargetAtTime(1, m.now, 0.5); });
  }

  /** Se abre la primera vez que hace falta. */
  private load(name: Layer): Promise<AudioBuffer | null> {
    let b = this.open.get(name);
    if (!b) this.open.set(name, b = this.m.decode(FILES[`./ambiente/${name}.mp3`]!).then((t) => t?.buffer ?? null));
    return b;
  }

  private layer(buffer: AudioBuffer, vol: number, out: GainNode): void {
    const { ctx } = this.m;
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true; s.loopStart = EDGE; s.loopEnd = buffer.duration - EDGE;
    const g = ctx.createGain();
    g.gain.value = vol;
    s.connect(g).connect(out);
    s.start(0, EDGE + Math.random() * (buffer.duration - 2 * EDGE));
    this.running.push(s);
  }

  /** Gente que jalea en la arena. */
  cheer(vol: number): void {
    if (this.place === 'foso') this.m.play('publico', { vol: vol * 0.9, bus: 'bed', wet: 0.4 });
  }
}
