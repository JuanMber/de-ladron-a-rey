/** Mesa de mezclas: grabaciones, ruido y tonos por tres canales, con el eco del lugar. */

const FILES = import.meta.glob<string>('./sounds/*.mp3', { query: '?inline', import: 'default', eager: true });

/** Las grabaciones que hay; cada una tiene varias tomas numeradas en `sounds/`. */
export const TAKES = [
  'astilla', 'blando', 'campana', 'chapa', 'clic', 'correa', 'crujido', 'cuero', 'desenvaina', 'filo', 'hierba', 'hoja', 'madera',
  'mazazo', 'metal', 'monedas', 'olla', 'paso', 'placa', 'puno', 'ropa', 'seco', 'tabla', 'tajo', 'tintineo',
] as const;
export type Take = typeof TAKES[number];

export type Room = 'calle' | 'cripta' | 'campo' | 'sala';
/** Segundos de cola, brillo del eco y cuánto se oye. */
const ROOMS: Record<Room, readonly [tail: number, bright: number, wet: number]> = {
  calle: [0.9, 0.35, 0.5], cripta: [2.6, 0.2, 1.1], campo: [0.6, 0.2, 0.2], sala: [1.7, 0.28, 0.8],
};

export type Bus = 'fx' | 'music' | 'bed';
export interface Touch {
  vol?: number; rate?: number; pan?: number; delay?: number;
  /** Cuánto va al eco. */
  wet?: number;
  /** Quita agudos por encima de esta frecuencia. */
  low?: number;
  bus?: Bus;
}

/** Lo que puede sonar a la vez sin ahogar un móvil. La música lleva su propia cuenta para no comerse los golpes. */
const MAX_VOICES = { fx: 40, music: 44 };
/** Los golpes van muy por encima de la música y del ambiente. */
const LEVELS: Record<Bus, number> = { fx: 1.15, music: 0.45, bed: 0.3 };

export class Mixer {
  readonly noise: AudioBuffer;
  readonly bus: Record<Bus, GainNode>;
  private readonly master: GainNode;
  private readonly echo: ConvolverNode;
  private readonly echoLevel: GainNode;
  private readonly takes = new Map<string, { buffer: AudioBuffer; start: number }[]>();
  private readonly last = new Map<string, number>();
  private room: Room | null = null;
  private readonly voices = { fx: 0, music: 0 };
  readonly ready: Promise<void>;

  constructor(readonly ctx: BaseAudioContext) {
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 8;
    limit.attack.value = 0.002; limit.release.value = 0.16;
    this.master = ctx.createGain();
    this.master.connect(limit).connect(ctx.destination);
    const line = (v: number): GainNode => { const g = ctx.createGain(); g.gain.value = v; g.connect(this.master); return g; };
    this.bus = { fx: line(LEVELS.fx), music: line(LEVELS.music), bed: line(LEVELS.bed) };
    this.echo = ctx.createConvolver();
    this.echoLevel = line(0.5);
    this.echo.connect(this.echoLevel);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.enter('calle');
    this.ready = this.load();
  }

  get now(): number { return this.ctx.currentTime; }
  /** La entrada al eco del lugar. */
  get reverb(): AudioNode { return this.echo; }
  volume(v: number): void { this.master.gain.setTargetAtTime(v, this.now, 0.03); }

  private async load(): Promise<void> {
    await Promise.all(Object.entries(FILES).map(async ([path, url]) => {
      const take = await this.decode(url);
      if (!take) return;
      const name = path.replace(/^.*\/(.+)-\d+\.mp3$/, '$1');
      this.takes.set(name, [...this.takes.get(name) ?? [], take]);
    }));
  }

  /** Abre una grabación y busca dónde empieza a sonar. Si falla, suenan las demás. */
  async decode(url: string): Promise<{ buffer: AudioBuffer; start: number } | null> {
    try {
      const raw = atob(url.slice(url.indexOf(',') + 1));
      const bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      const buffer = await this.ctx.decodeAudioData(bytes.buffer);
      // El MP3 añade un silencio al principio; con él, el golpe sonaría tarde.
      const data = buffer.getChannelData(0);
      let i = 0;
      while (i < data.length && Math.abs(data[i]!) < 0.02) i++;
      return { buffer, start: Math.max(0, i / buffer.sampleRate - 0.001) };
    } catch { return null; }
  }

  /** Cambia el eco al del lugar. */
  enter(room: Room): void {
    if (room === this.room) return;
    this.room = room;
    const { ctx } = this;
    const [tail, bright, wet] = ROOMS[room];
    const n = Math.floor(ctx.sampleRate * tail);
    const buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let y = 0;
      for (let i = 0; i < n; i++) {
        const k = i / n;
        // La cola se va apagando y perdiendo brillo.
        y += (Math.random() * 2 - 1 - y) * (bright * (1 - k) + 0.04);
        d[i] = y * (1 - k) ** 3;
      }
    }
    this.echo.buffer = buf;
    this.echoLevel.gain.value = wet;
  }

  /** Encamina una fuente: volumen, sitio en estéreo y eco. */
  route(node: AudioNode, { pan = 0, wet = 0.15, bus = 'fx' }: Touch): void {
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    node.connect(p).connect(this.bus[bus]);
    if (wet > 0) {
      const send = this.ctx.createGain();
      send.gain.value = wet;
      p.connect(send).connect(this.echo);
    }
  }

  /** Lleva la cuenta de lo que suena para no saturar un móvil. */
  admit(src: AudioScheduledSourceNode, who: 'fx' | 'music' = 'fx'): boolean {
    if (this.voices[who] >= MAX_VOICES[who]) return false;
    this.voices[who]++;
    src.onended = () => { this.voices[who]--; };
    return true;
  }

  play(name: Take, o: Touch = {}): void {
    const takes = this.takes.get(name);
    if (!takes?.length) return;
    // Nunca la misma toma dos veces seguidas si hay más.
    let i = Math.floor(Math.random() * takes.length);
    if (takes.length > 1 && i === this.last.get(name)) i = (i + 1) % takes.length;
    this.last.set(name, i);
    const { buffer, start } = takes[i]!;
    this.buffer(buffer, { ...o, rate: (o.rate ?? 1) * (0.94 + Math.random() * 0.12) }, start);
  }

  buffer(buffer: AudioBuffer, o: Touch = {}, offset = 0): void {
    const { ctx } = this;
    const s = ctx.createBufferSource();
    if (!this.admit(s)) return;
    s.buffer = buffer;
    s.playbackRate.value = o.rate ?? 1;
    const g = ctx.createGain();
    g.gain.value = o.vol ?? 1;
    if (o.low) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = o.low;
      s.connect(f).connect(g);
    } else s.connect(g);
    this.route(g, o);
    s.start(this.now + (o.delay ?? 0), offset);
  }

  /** Ruido filtrado. `rise` es la parte de la duración que tarda en llegar a su punto más fuerte. */
  hiss(from: number, to: number, len: number, vol: number, q = 1, rise = 0.02, o: Touch = {}): void {
    const { ctx } = this;
    const s = ctx.createBufferSource();
    if (!this.admit(s)) return;
    const t = this.now + (o.delay ?? 0);
    s.buffer = this.noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.max(0.003, len * rise));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g);
    this.route(g, o);
    s.start(t, Math.random() * 1.5);
    s.stop(t + len + 0.02);
  }

  tone(from: number, to: number, len: number, vol: number, type: OscillatorType = 'sine', o: Touch = {}, attack = 0.004): void {
    const { ctx } = this;
    const s = ctx.createOscillator();
    if (!this.admit(s)) return;
    const t = this.now + (o.delay ?? 0);
    s.type = type;
    s.frequency.setValueAtTime(from, t);
    s.frequency.exponentialRampToValueAtTime(to, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    if (o.low) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = o.low;
      s.connect(f).connect(g);
    } else s.connect(g);
    this.route(g, o);
    s.start(t);
    s.stop(t + len + 0.02);
  }

  /** Una garganta: zumbido y aire a través de tres resonancias. `mouth` abre la boca de «u» (0) a «a» (1). */
  voice(pitch: number, len: number, vol: number, mouth: number, rough: number, o: Touch = {}, bend = 0.7): void {
    const { ctx } = this;
    const buzz = ctx.createOscillator();
    if (!this.admit(buzz)) return;
    const t = this.now + (o.delay ?? 0);
    const p = pitch * (0.93 + Math.random() * 0.14);
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(p * 0.9, t);
    buzz.frequency.linearRampToValueAtTime(p * 1.12, t + len * 0.18);
    buzz.frequency.exponentialRampToValueAtTime(p * bend, t + len);
    // La voz humana tiembla; la de una bestia, más.
    const shake = ctx.createOscillator();
    shake.frequency.value = 22 + rough * 14;
    const depth = ctx.createGain();
    depth.gain.value = p * 0.12 * rough;
    shake.connect(depth).connect(buzz.frequency);
    const air = ctx.createBufferSource();
    air.buffer = this.noise; air.loop = true;
    const breath = ctx.createGain();
    breath.gain.value = 0.25 + rough * 0.45;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    env.gain.setValueAtTime(vol, t + len * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, t + len);
    for (const [hz, q, level] of [[330 + mouth * 400, 5, 1], [820 + mouth * 420, 7, 0.7], [2450, 8, 0.3]] as const) {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = level * 2.4;
      buzz.connect(f); air.connect(breath).connect(f);
      f.connect(g).connect(env);
    }
    this.route(env, o);
    for (const n of [buzz, shake]) { n.start(t); n.stop(t + len + 0.02); }
    air.start(t, Math.random()); air.stop(t + len + 0.02);
  }

  /** Baja la música un instante para que el golpe se oiga. */
  duck(depth = 0.35, back = 0.5): void {
    const g = this.bus.music.gain;
    g.cancelScheduledValues(this.now);
    g.setTargetAtTime(LEVELS.music * depth, this.now, 0.015);
    g.setTargetAtTime(LEVELS.music, this.now + 0.12, back / 3);
  }
}
