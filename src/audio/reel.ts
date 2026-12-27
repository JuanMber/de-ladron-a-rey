import { LINES } from '../campaign/intro';
import type { Mixer } from './mixer';

const FOLDER = './intro/';
const bytes = new Map<string, Promise<ArrayBuffer | null>>();
/** Trae un archivo. Se puede pedir antes de que el navegador deje sonar nada. */
const bring = (name: string): Promise<ArrayBuffer | null> => {
  let b = bytes.get(name);
  if (!b) bytes.set(name, b = fetch(`${FOLDER}${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null).then((x) => { if (!x) bytes.delete(name); return x; }));
  return b;
};
export const bringReel = (): void => { void bring('musica'); void bring('voz'); };

/** Con la voz encima, la música se aparta. */
const ALONE = 1.15;
const UNDER = 0.62;
const VOICE = 0.95;

interface Playing { sources: AudioBufferSourceNode[]; out: GainNode[]; zero: number }

/** La música y la voz de la intro, que van a la par. */
export class Reel {
  private music: AudioBuffer | null = null;
  private voice: AudioBuffer | null = null;
  private playing: Playing | null = null;
  ready = false;

  constructor(private readonly m: Mixer) {}

  /** Si falta la voz, suena la música sola; si falta la música, no se oye nada y se lee. */
  async load(): Promise<void> {
    if (this.ready) return;
    const open = async (name: string): Promise<AudioBuffer | null> => {
      const raw = await bring(name);
      return raw ? this.m.ctx.decodeAudioData(raw.slice(0)).catch(() => null) : null;
    };
    [this.music, this.voice] = await Promise.all([open('musica'), open('voz')]);
    this.ready = this.music !== null;
  }

  /** Empieza por el segundo `at`: puede llegar tarde, con los cuadros ya en marcha. */
  start(at: number): void {
    const { ctx, bus, now } = this.m;
    if (!this.ready || this.playing) return;
    const zero = now + 0.03 - at;
    const p: Playing = { sources: [], out: [], zero };
    for (const [buffer, to, vol] of [[this.music, bus.music, ALONE], [this.voice, bus.fx, VOICE]] as const) {
      if (!buffer || at >= buffer.duration) continue;
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      src.buffer = buffer;
      g.gain.setValueAtTime(vol, now);
      src.connect(g).connect(to);
      src.start(zero + at, at);
      p.sources.push(src);
      p.out.push(g);
      if (to !== bus.music) continue;
      for (const l of LINES) {
        if (l.until <= at) continue;
        g.gain.setTargetAtTime(UNDER, Math.max(now, zero + l.from - 0.25), 0.15);
        g.gain.setTargetAtTime(ALONE, Math.max(now, zero + l.until), 0.3);
      }
    }
    this.playing = p;
  }

  /** Por qué segundo va lo que se oye. `null` si no suena nada. */
  get at(): number | null { return this.playing && this.m.ctx.state === 'running' ? this.m.now - this.playing.zero : null; }

  /** Se retira sin golpe. Un minuto de música abierta ocupa mucho: se suelta. */
  stop(): void {
    const p = this.playing;
    const { now } = this.m;
    this.playing = null;
    this.music = this.voice = null;
    this.ready = false;
    if (!p) return;
    for (const g of p.out) { g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, 0.3); }
    for (const s of p.sources) s.stop(now + 2.2);
    if (p.sources[0]) p.sources[0].onended = () => { for (const g of p.out) g.disconnect(); };
  }
}
