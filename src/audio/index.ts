import type { StageId } from '../campaign/campaign';
import type { SimEvent, World } from '../sim/types';
import { Bed } from './bed';
import { Effects } from './effects';
import { Mixer } from './mixer';
import { Music } from './music';
import type { Cue, Mood } from './score';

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
    this.ready = Promise.all([this.mix.ready, this.music.loaded]);
  }

  play(events: readonly SimEvent[], w: World): void {
    this.effects.play(events, w);
    for (const e of events) if (e.type === 'finisher' || e.type === 'clear') this.bed.cheer(1); else if (e.type === 'fall') this.bed.cheer(0.5);
  }

  announce(cue: Cue, stage: StageId): void { this.music.announce(cue, stage); }

  update({ stage, world }: Scene): void {
    this.bed.enter(world ? world.level.id : 'mapa');
    this.bed.tick();
    const dead = world?.phase === 'dead';
    if (dead && !this.fallen) this.announce('caida', stage);
    this.fallen = dead;
    this.music.tick({ mood: world ? moodOf(world) : 'mapa', stage, place: world?.level.id ?? null, heat: world ? heatOf(world) : 0 });
    if (world) this.effects.tick(world);
  }
}

/** El sonido del juego en el navegador, que solo deja sonar tras un gesto. */
export class Sound {
  private ctx: AudioContext | null = null;
  private stage: Stage | null = null;
  private held = false;
  muted = false;

  unlock(): void {
    if (this.ctx) { if (!this.held && this.ctx.state !== 'running') void this.ctx.resume().catch(() => {}); return; }
    try {
      // En el iPhone, sin esto, el interruptor de silencio deja mudo el juego.
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'playback';
      this.ctx = new AudioContext({ latencyHint: 'interactive' });
      this.stage = new Stage(this.ctx);
      this.setMuted(this.muted);
    } catch { this.ctx = null; this.stage = null; }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    this.stage?.mix.volume(m ? 0 : 1);
  }

  pause(on: boolean): void {
    this.held = on;
    if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {});
  }

  update(scene: Scene): void { if (!this.held) this.stage?.update(scene); }
  play(events: readonly SimEvent[], w: World): void { this.stage?.play(events, w); }
  announce(cue: Cue, stage: StageId): void { this.stage?.announce(cue, stage); }
  coins(): void { this.stage?.mix.play('monedas', { vol: 0.6 }); }
  click(): void { this.stage?.mix.play('hoja', { vol: 0.35 }); this.stage?.mix.play('clic', { vol: 0.22 }); }

  thunder(): void {
    const m = this.stage?.mix;
    if (!m) return;
    m.hiss(300, 70, 3, 1, 0.5, 0.06, { delay: 0.5, wet: 0.8, bus: 'bed' });
    m.hiss(1100, 200, 0.7, 0.35, 0.6, 0.03, { delay: 0.45, wet: 0.8, bus: 'bed' });
  }
}
