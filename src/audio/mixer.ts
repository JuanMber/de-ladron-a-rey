/** Mesa de mezclas: las grabaciones por tres canales, con el eco del lugar. */

const FILES = import.meta.glob<string>('./sounds/*.mp3', { query: '?inline', import: 'default', eager: true });

/** Las grabaciones que hay; cada una tiene varias tomas numeradas en `sounds/`. */
export const TAKES = [
  'acero', 'aire', 'arana', 'arco', 'ariete', 'aullido', 'bolsa', 'caida-cuerpo', 'caida-hierro', 'campana', 'clic', 'conjuro', 'corte',
  'cuerno', 'cura', 'demonio', 'derrumbe', 'desenvaina', 'escudo', 'escudo-roto', 'esfumo', 'espada-cae', 'flechas', 'frasco', 'fundido',
  'hachazo', 'heroe-dolor', 'heroe-esfuerzo', 'heroe-grito', 'heroe-muerte', 'hoja-rota', 'hombre-dolor', 'hombre-esfuerzo',
  'hombre-grito', 'hombre-muerte', 'huesos', 'invoca', 'jadeo', 'latido', 'llamarada', 'lobo', 'lobo-dolor', 'mazazo', 'monedas',
  'muerto', 'mujer', 'paso', 'paso-hierro', 'publico', 'puerta-rota', 'puno', 'remate', 'risa', 'sierpe', 'simio', 'tambor', 'tela',
  'tierra', 'transforma', 'tropa', 'trueno', 'vino', 'voltereta',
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

/** Lo que puede sonar a la vez sin ahogar un móvil. */
const MAX_VOICES = 32;
/** Los golpes van muy por encima de la música y del ambiente. */
const LEVELS: Record<Bus, number> = { fx: 1.15, music: 0.45, bed: 0.3 };

export class Mixer {
  readonly bus: Record<Bus, GainNode>;
  /** Lo que ha elegido quien juega, después de la mezcla y antes del eco: ni el golpe que agacha la música ni la cola del eco se lo saltan. */
  private readonly dial: Record<Bus, GainNode>;
  private readonly sends: Record<Bus, GainNode>;
  private readonly master: GainNode;
  private readonly echo: ConvolverNode;
  private readonly echoLevel: GainNode;
  private readonly takes = new Map<string, { buffer: AudioBuffer; start: number }[]>();
  private readonly last = new Map<string, number>();
  private room: Room | null = null;
  private voices = 0;
  readonly ready: Promise<void>;

  constructor(readonly ctx: BaseAudioContext) {
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 8;
    limit.attack.value = 0.002; limit.release.value = 0.16;
    this.master = ctx.createGain();
    this.master.connect(limit).connect(ctx.destination);
    const line = (v: number): GainNode => { const g = ctx.createGain(); g.gain.value = v; g.connect(this.master); return g; };
    this.dial = { fx: line(1), music: line(1), bed: line(1) };
    const bus = (b: Bus): GainNode => { const g = ctx.createGain(); g.gain.value = LEVELS[b]; g.connect(this.dial[b]); return g; };
    this.bus = { fx: bus('fx'), music: bus('music'), bed: bus('bed') };
    this.echo = ctx.createConvolver();
    const send = (): GainNode => { const g = ctx.createGain(); g.connect(this.echo); return g; };
    this.sends = { fx: send(), music: send(), bed: send() };
    this.echoLevel = line(0.5);
    this.echo.connect(this.echoLevel);
    this.enter('calle');
    this.ready = this.load();
  }

  get now(): number { return this.ctx.currentTime; }
  volume(v: number): void { this.master.gain.setTargetAtTime(v, this.now, 0.03); }

  /** Sube o baja un canal entero, eco incluido. */
  level(b: Bus, v: number): void { for (const g of [this.dial[b], this.sends[b]]) g.gain.setTargetAtTime(v, this.now, 0.03); }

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
  private route(node: AudioNode, { pan = 0, wet = 0.15, bus = 'fx' }: Touch): void {
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    node.connect(p).connect(this.bus[bus]);
    if (wet > 0) {
      const send = this.ctx.createGain();
      send.gain.value = wet;
      p.connect(send).connect(this.sends[bus]);
    }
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

  private buffer(buffer: AudioBuffer, o: Touch, offset: number): void {
    const { ctx } = this;
    const s = ctx.createBufferSource();
    if (this.voices >= MAX_VOICES) return;
    this.voices++;
    s.onended = () => { this.voices--; };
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

  /** Baja la música un instante para que el golpe se oiga. */
  duck(depth = 0.35, back = 0.5): void {
    const g = this.bus.music.gain;
    g.cancelScheduledValues(this.now);
    g.setTargetAtTime(LEVELS.music * depth, this.now, 0.015);
    g.setTargetAtTime(LEVELS.music, this.now + 0.12, back / 3);
  }
}
