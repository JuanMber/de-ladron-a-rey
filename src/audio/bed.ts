import type { LevelId } from '../sim/levels';
import type { Mixer, Room } from './mixer';

type Layer = 'lluvia' | 'viento' | 'rio' | 'gentio' | 'fuego' | 'grillos' | 'gotas' | 'zumbido';

/** Qué se oye en cada sitio, y con qué eco. */
const PLACES: Record<LevelId | 'mapa', readonly [Room, Partial<Record<Layer, number>>]> = {
  mapa: ['campo', { viento: 0.5 }],
  callejon: ['calle', { lluvia: 1, viento: 0.4, fuego: 0.4 }],
  caravana: ['campo', { grillos: 1, viento: 0.5, fuego: 0.8 }],
  mazmorras: ['cripta', { gotas: 1, zumbido: 0.8, fuego: 0.3 }],
  torre: ['sala', { viento: 0.8, zumbido: 0.8, lluvia: 0.4 }],
  aldea: ['campo', { viento: 0.7, fuego: 0.7, grillos: 0.4 }],
  puente: ['campo', { rio: 1, viento: 0.6 }],
  foso: ['calle', { gentio: 1, fuego: 0.5 }],
  fortaleza: ['calle', { lluvia: 1, viento: 0.7, fuego: 0.4 }],
  alcoba: ['sala', { viento: 0.6, fuego: 0.5, gotas: 0.2 }],
  shamar: ['calle', { viento: 0.6, fuego: 0.9, gentio: 0.35 }],
  shamu: ['campo', { viento: 1, zumbido: 0.4, fuego: 0.4 }],
  trono: ['sala', { viento: 0.4, fuego: 0.7 }],
};

/** El ambiente: capas continuas de ruido y detalles sueltos de vez en cuando. */
export class Bed {
  private place: LevelId | 'mapa' | null = null;
  private out: GainNode | null = null;
  private running: AudioScheduledSourceNode[] = [];
  private due = 0;
  /** Vaivenes de las capas; se mueven a pasos porque hacerlo muestra a muestra gasta mucho. */
  private swells: ((t: number) => void)[] = [];
  private beat = 0;

  constructor(private readonly m: Mixer) {}

  enter(place: LevelId | 'mapa'): void {
    if (place === this.place) return;
    this.place = place;
    const { m } = this;
    const { ctx } = m;
    const [room, layers] = PLACES[place];
    m.enter(room);
    if (this.out) this.out.gain.setTargetAtTime(0, m.now, 0.15);
    for (const s of this.running) s.stop(m.now + 1);
    this.running = [];
    this.swells = [];
    const out = this.out = ctx.createGain();
    out.gain.setValueAtTime(0, m.now);
    out.gain.setTargetAtTime(1, m.now, 0.5);
    out.connect(m.bus.bed);
    const { lluvia, viento, rio, gentio, zumbido } = layers;
    if (lluvia) { this.wash(1500, 0.4, 0.17 * lluvia); this.wash(5200, 0.7, 0.06 * lluvia, 0.31, 0.2); }
    if (viento) this.wash(420, 1.8, 0.24 * viento, 0.11, 0.55, 190);
    if (rio) { this.wash(520, 0.5, 0.24 * rio, 0.4, 0.15); this.wash(1700, 0.8, 0.08 * rio, 0.7, 0.3); }
    if (gentio) { this.wash(480, 2.2, 0.55 * gentio, 0.23, 0.35, 60); this.wash(900, 3, 0.3 * gentio, 0.37, 0.5, 90); }
    if (zumbido) this.wash(130, 3, 0.7 * zumbido, 0.07, 0.4, 25);
  }

  /** Ruido continuo que sube y baja despacio. */
  private wash(freq: number, q: number, vol: number, speed = 0, swell = 0, drift = 0): void {
    const { ctx, noise } = this.m;
    const s = ctx.createBufferSource();
    s.buffer = noise; s.loop = true; s.playbackRate.value = 0.8 + Math.random() * 0.3;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    s.connect(f).connect(g).connect(this.out!);
    s.start(0, Math.random());
    this.running.push(s);
    if (speed) this.swells.push((t) => {
      const k = Math.sin(2 * Math.PI * speed * t);
      g.gain.setTargetAtTime(vol * (1 + swell * k), t, 0.12);
      if (drift) f.frequency.setTargetAtTime(freq + drift * k, t, 0.12);
    });
  }

  /** Gente que jalea en la arena. */
  cheer(vol: number): void {
    if (this.place !== 'foso') return;
    for (let i = 0; i < 5; i++) this.m.voice(150 + Math.random() * 130, 0.9 + Math.random() * 0.6, vol * 0.13, 1, 0.5, { bus: 'bed', pan: Math.random() * 1.6 - 0.8, delay: Math.random() * 0.18, wet: 0.7 }, 0.9);
    this.m.hiss(700, 1100, 1.6, vol * 0.7, 0.8, 0.25, { bus: 'bed', wet: 0.5 });
  }

  tick(): void {
    const { m } = this;
    if (!this.place || m.now < this.due) return;
    this.due = m.now + 0.07;
    if (++this.beat % 4 === 0) for (const s of this.swells) s(m.now);
    const [, { fuego = 0, gotas = 0, grillos = 0 }] = PLACES[this.place];
    const pan = Math.random() * 1.6 - 0.8;
    if (Math.random() < fuego * 0.4) m.hiss(1500 + Math.random() * 3000, 900, 0.02 + Math.random() * 0.03, fuego * (0.15 + Math.random() * 0.5), 1.5, 0.05, { bus: 'bed', pan: pan * 0.5 });
    if (Math.random() < gotas * 0.045) m.tone(900 + Math.random() * 900, 1500 + Math.random() * 900, 0.05, 0.4, 'sine', { bus: 'bed', pan, wet: 1.6 });
    if (Math.random() < grillos * 0.07) for (let i = 0; i < 3; i++) m.tone(4300, 4350, 0.035, 0.09 * grillos, 'sine', { bus: 'bed', pan, delay: i * 0.055 });
  }
}
