import type { StageId } from '../campaign/campaign';
import type { Fighter, SimEvent, World } from '../sim/types';
import { Bed } from './bed';
import { Effects } from './effects';
import { Mixer } from './mixer';
import { CHANNELS, gainOf, loadVolume, saveVolume, type Channel, type Volume } from './volume';
import { Music, type Cue, type Mood } from './music';
import { Reel } from './reel';
import type { Take } from './mixer';
import type { LevelId } from '../sim/levels';

/** Lo que el sonido necesita saber en cada fotograma. */
export interface Scene { stage: StageId; world: World | null }

export function moodOf(w: World): Mood {
  const last = w.level.encounters.length - 1;
  if (w.phase === 'fight') return w.encounter >= last ? 'jefe' : 'pelea';
  if (w.phase === 'prowl') return 'acecho';
  if (w.phase === 'walk') return w.encounter >= last ? 'silencio' : 'camino';
  return 'silencio';
}

/** Por dónde va la pelea: con el jefe, según su vida; con los demás, según lo cerca que quede él. */
export function heatOf(w: World): number {
  const last = w.level.encounters.length - 1;
  if (w.encounter < last) return last > 1 ? Math.max(0, w.encounter) / (last - 1) : 1;
  const boss = w.foes.find((f) => f.kind === w.level.boss);
  return boss ? 1 - Math.max(0, boss.hp) / boss.maxHp : 1;
}

/** Todo lo que suena sobre un contexto dado; vale también para grabarlo sin altavoces. */
export class Stage {
  readonly mix: Mixer;
  readonly reel: Reel;
  private readonly effects: Effects;
  private readonly music: Music;
  private readonly bed: Bed;
  private fallen = false;
  readonly ready: Promise<unknown>;

  constructor(ctx: BaseAudioContext) {
    this.mix = new Mixer(ctx);
    this.effects = new Effects(this.mix);
    this.music = new Music(this.mix);
    this.bed = new Bed(this.mix);
    this.reel = new Reel(this.mix);
    this.ready = this.mix.ready;
  }

  /** Lo que mide cada paso: tiene que sonar lo que se ve. */
  paced(pace: (f: Fighter) => number): void { this.effects.pace = pace; }

  play(events: readonly SimEvent[], w: World): void {
    this.effects.play(events, w);
    for (const e of events) if (e.type === 'finisher' || e.type === 'clear') this.bed.cheer(1); else if (e.type === 'fall') this.bed.cheer(0.5);
  }

  announce(cue: Cue, stage: StageId): void { this.music.announce(cue, stage); }
  hush(): void { this.music.hush(); }
  around(place: LevelId | 'mapa'): void { this.bed.enter(place); }

  update({ stage, world }: Scene): void {
    this.bed.enter(world ? world.level.id : 'mapa');
    const dead = world?.phase === 'dead';
    if (dead && !this.fallen) this.announce('caida', stage);
    else if (this.fallen && !dead) this.music.dismiss('caida');
    this.fallen = dead;
    this.music.tick({ mood: world ? moodOf(world) : 'mapa', stage, place: world?.level.id ?? null, heat: world ? heatOf(world) : 0 });
    if (world) this.effects.tick(world);
  }
}

/** El sonido del juego en el navegador, que solo deja sonar tras un gesto. */
export class Sound {
  private ctx: AudioContext | null = null;
  private stage: Stage | null = null;
  private pace: ((f: Fighter) => number) | null = null;
  private held = false;
  readonly volume: Volume = loadVolume();
  get muted(): boolean { return this.volume.muted; }

  unlock(): void {
    if (this.ctx) { if (!this.held && this.ctx.state !== 'running') void this.ctx.resume().catch(() => {}); return; }
    try {
      // En el iPhone, sin esto, el interruptor de silencio deja mudo el juego.
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'playback';
      this.ctx = new AudioContext({ latencyHint: 'interactive' });
      this.stage = new Stage(this.ctx);
      if (this.pace) this.stage.paced(this.pace);
      this.stage.mix.volume(this.muted ? 0 : 1);
      for (const { id } of CHANNELS) this.stage.mix.level(id, gainOf(this.volume[id]));
    } catch { this.ctx = null; this.stage = null; }
  }

  setMuted(m: boolean): void {
    this.volume.muted = m;
    this.stage?.mix.volume(m ? 0 : 1);
    saveVolume(this.volume);
  }

  setLevel(c: Channel, v: number): void {
    this.volume[c] = v;
    this.stage?.mix.level(c, gainOf(v));
    saveVolume(this.volume);
  }

  /** Una muestra, para oír cuánto es: la música ya suena sola. */
  sample(c: Channel): void { if (c === 'fx') this.stage?.mix.play('acero', { vol: 0.7 }); else if (c === 'bed') this.stage?.mix.play('trueno', { vol: 0.6, bus: 'bed' }); }

  pause(on: boolean): void {
    this.held = on;
    if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {});
  }

  paced(pace: (f: Fighter) => number): void { this.pace = pace; this.stage?.paced(pace); }
  update(scene: Scene): void { if (!this.held) this.stage?.update(scene); }
  play(events: readonly SimEvent[], w: World): void { this.stage?.play(events, w); }
  announce(cue: Cue, stage: StageId): void { this.stage?.announce(cue, stage); }
  /** Para la intro: su música y su voz, el silencio de lo demás, los golpes sueltos y el ambiente. */
  reel(): Reel | null { return this.stage?.reel ?? null; }
  hush(): void { this.stage?.hush(); }
  take(t: Take, vol: number): void { this.stage?.mix.play(t, { vol, wet: 0.5, bus: t === 'trueno' ? 'bed' : 'fx' }); }
  bed(place: LevelId | 'mapa'): void { this.stage?.around(place); }
  coins(): void { this.stage?.mix.play('monedas', { vol: 0.45 }); }
  click(): void { this.stage?.mix.play('clic', { vol: 0.3 }); }

  thunder(): void { this.stage?.mix.play('trueno', { vol: 0.8, delay: 0.45, wet: 0.5, bus: 'bed' }); }
}
