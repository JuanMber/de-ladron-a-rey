import type { LevelId } from '../sim/levels';
import { ATTACKS, FEEL, RULES, KINDS, TELL } from '../sim/tuning';
import { isFighting, isGone, isRed, shielded, timing } from '../sim/fighter';
import { beatOf } from '../sim/patterns';
import type { Fighter, Kind, SimEvent, World } from '../sim/types';
import { canFinish, grabTarget, handAt, heldFoe, isDrunk, VIEW_W } from '../sim/world';
import { Effects } from './fx';
import { drawWolf, WOLF } from './wolf';
import { isWild, live, type Breed, type Life, type Shape } from './wild';
import { joints, weaponLength, type FigureState } from './figure';
import { drawPuppet } from './puppet';
import { drawSevered, SEVERED } from './severed';
import { drawFiend, FIEND } from './fiend';
import { drawIron, IRON } from './iron';
import { drawNaga, NAGA } from './naga';
import { drawSpider, drawWeb, SPIDER } from './spider';
import type { Look } from './limbs';
import { rigOf, type Mien } from './rigs';
import { glow, lamp, lamps } from './blaze';
import { hushed, sheenOf } from './gleam';
import { Bench, castShade, type Cutout, type Lit, litBy, smear, streak } from './light';
import { Lens } from './lens';
import { detail, FONT, INK, LIGHT, MOODS, Pace, type Screen, SHADE } from './look';
import { sweep } from './brush';
import { drawBehind, drawRings, drawSting, drawWound, covered, drawYou, maskedThreat, windingUp, OURS, UPFRONT } from './crowd';
import { drawAims, drawHazards, drawShots } from './hazards';
import { drawTurn, drawWatch } from './watch';
import { choreAt, inShade } from '../sim/chores';
import { hasKeys, marked } from '../sim/goals';
import { tips } from '../sim/river';
import { choreWord, hitchWord, drawBanner, drawBoulder, drawErrand, drawGaps, drawPointer, drawSorcery, drawSpots, drawToil, drawTorchMark } from './chores';
import { drawDrop } from './items';
import { drawGate, drawGatePost } from './siege';
import { gateKeep } from './crown';
import { barnKeep, drawKeep } from './village';
import { blend, type Pose } from './pose';
import { joltsOf, nudge, shaken } from './body';
import { advance, heaving, isLying, newAnim, renewed, type Anim, type Motion } from './motion';
import { scaleOf } from './stance';
import { GROUND, rain, VIEW_H, vignette, type Scene } from './scene';
import { art, type PictureName } from './art';
import { paintAquilonia, paintFrontier, paintMap } from './map';
import type { StageId } from '../campaign/campaign';
import { paintLevel } from './backdrop';

type Ctx = CanvasRenderingContext2D;
/** Quien no es un muñeco de nueve piezas: cómo se pinta, su sombra (de pie y en el suelo) y lo alto que llega. */
interface Creature { draw: (ctx: Ctx, f: Fighter, s: Look, scale: number) => void; shade: number; flat: number; tall: number; /** Cómo se mueve de la forma nueva. */ breed: Breed<Shape> }
export const CREATURES: Partial<Record<Kind, Creature>> = {
  wolf: { draw: drawWolf, shade: 56, flat: 82, tall: 104, breed: WOLF },
  severed: { draw: (ctx, f, s, k) => drawSevered(ctx, f, f.lift / k, s), shade: 26, flat: 26, tall: 62, breed: SEVERED },
  fiend: { draw: drawFiend, shade: 78, flat: 90, tall: 168, breed: FIEND },
  iron: { draw: drawIron, shade: 58, flat: 96, tall: 214, breed: IRON },
  naga: { draw: drawNaga, shade: 104, flat: 110, tall: 218, breed: NAGA },
  spider: { draw: (ctx, f, s, k) => drawSpider(ctx, f, f.lift / k, s), shade: 98, flat: 78, tall: 124, breed: SPIDER },
};

/** Puntos de estela por fotograma. */
const TRAIL = 4;
/** Desde aquí, el suelo está lo bastante mojado como para salpicar. */
const WET = 0.5;

/** Lo que mueve a la figura, y lo que deja al pasar. */
interface Trace extends Anim {
  trail: { x: number; y: number; bx: number; by: number }[];
  /** Lo deprisa que gira el arma, de 0 a 1. */
  rush: number;
  /** Ya ha dado contra el suelo. */
  landed: boolean;
}

export interface ViewOptions {
  calm: boolean;
  /** Cómo se mueve el héroe. Sin decir nada, como hasta ahora. */
  motion?: Motion;
  /** Reflejos en las hojas. */
  gleam?: boolean;
  /** Se cuenta una historia: ni rótulos ni flechas encima de la imagen. */
  quiet?: boolean;
  grabLabel: string;
  screen: Screen;
  /** Lo que ocupan el consejo y el marcador, en píxeles de la escena: los rótulos no se escriben debajo. */
  covers: readonly { left: number; right: number; bottom: number }[];
  /** Lo que se recorta por arriba al llenar la pantalla. */
  crop: number;
  /** Lo que tapan a la derecha los botones táctiles. */
  pads: number;
}

export class View {
  private readonly ctx: CanvasRenderingContext2D;
  private scene!: Scene;
  private loaded: LevelId | null = null;
  private readonly maps: Partial<Record<StageId, ReturnType<typeof paintMap>>> = {};
  private readonly anims = new Map<Fighter, Trace>();
  /** Las criaturas, aparte: no tienen postura de persona. */
  private readonly lives = new Map<Fighter, Life>();
  readonly fx = new Effects();
  private readonly lens = new Lens();
  private readonly bench = new Bench();
  /** Las figuras de este fotograma, ya con su luz. */
  private readonly cuts = new Map<Fighter, Cutout>();
  /** Baja la calidad automática si el equipo no llega. */
  readonly pace = new Pace();
  private time = 0;
  /** Cuánto se nota la borrachera, de 0 a 1. */
  private tipsy = 0;
  /** Lo que les queda a los tuyos del grito. */
  private heart = 0;
  private war = false;
  private flash = 0;
  /** El cuadro que se está viendo y desde cuándo. */
  private shown: PictureName | null = null;
  private shownAt = 0;
  /** Rótulos ya puestos en este fotograma. */
  private readonly taken: { x: number; y: number; half: number }[] = [];
  private nextFlash = 4;
  /** Avisa de los truenos para que suenen. */
  onLightning: () => void = () => {};

  constructor(private readonly canvas: HTMLCanvasElement, private readonly opts: ViewOptions) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
  }

  /** Pinta el decorado de una incursión. Tarda: conviene avisar antes. */
  load(id: LevelId): void {
    this.reset();
    if (this.loaded === id) return;
    this.scene = paintLevel(id, Math.min(1.5, window.devicePixelRatio || 1));
    this.loaded = id;
  }


  resize(cssWidth: number): void {
    const px = Math.min(1920, Math.max(480, Math.round(cssWidth * Math.min(2, window.devicePixelRatio || 1))));
    const h = Math.round((px * VIEW_H) / VIEW_W);
    if (this.canvas.width === px && this.canvas.height === h) return;
    this.canvas.width = px;
    this.canvas.height = h;
  }

  setMotion(motion: Motion): void { this.opts.motion = motion; this.lives.clear(); }

  setGleam(on: boolean): void { this.opts.gleam = on; }

  reset(): void { this.anims.clear(); this.lives.clear(); this.fx.clear(); this.lens.reset(); }

  /** Un paso de animación por cada paso de simulación. */
  step(w: World, events: readonly SimEvent[]): void {
    this.time += 1 / 60;
    this.tipsy += ((isDrunk(w) ? 1 : 0) - this.tipsy) * 0.03;
    if (!isDrunk(w) && this.tipsy < 0.02) this.tipsy = 0;
    if (this.scene.stormy) {
      this.nextFlash -= 1 / 60;
      if (this.nextFlash <= 0) { this.flash = this.opts.screen.intense ? 1 : 0; this.nextFlash = 7 + Math.random() * 9; this.onLightning(); }
      this.flash = this.flash > 0.03 ? this.flash * (Math.random() < 0.12 ? 1.25 : 0.9) : 0;
      this.flash = Math.min(1, this.flash);
    }
    this.fx.handle(w, events);
    this.lens.step(w);
    if (this.opts.screen.intense && events.some((e) => e.type === 'finisher')) this.lens.strike(w.hero.x);
    const all = everyone(w);
    const struck = this.strike(all, events);
    // El fotograma del contacto se dibuja entero, con el arma encima y el herido cediendo; el resto de la pausa casi no se mueve.
    const frozen = w.hitstop > 0;
    const contact = frozen && struck;
    if (frozen && !contact) this.fx.hold(); else this.fx.step();
    for (const f of all) {
      const a = this.anim(w, f);
      const was = a.pose;
      const beat = advance(a, w, f, this.time, this.opts.motion ?? 'antes', { frozen, contact });
      const beast = CREATURES[f.kind];
      if (beast && isWild(this.opts.motion ?? 'antes', f)) this.creature(beast, live(this.lives.get(f), beast.breed, w, f, this.time, { frozen, contact }), w, f);
      a.rush += (Math.min(1, Math.abs(a.pose.w + a.pose.rot - was.w - was.rot) / 0.09) - a.rush) * 0.3;
      // En la pausa, la estela se recoge: lo que tiene que verse es el golpe.
      if (!beat) { a.trail.splice(0, 2); continue; }
      const lying = isLying(f) || f.state === 'down';
      if (beat.landed.length && !this.opts.calm && MOODS[w.level.id].wet >= WET) for (const i of beat.landed) this.fx.splash(f.x + a.facing * (i ? a.pose.f2x : a.pose.f1x) * scaleOf(f), f.z + (i ? a.pose.f2z : a.pose.f1z) * scaleOf(f), f.vx);
      // El polvo salta cuando el cuerpo toca el suelo, no cuando empieza a caer.
      if (lying && !CREATURES[f.kind] && a.pose.rot < -1.25 && !a.landed) { a.landed = true; this.fx.land(f.x - 50 * f.facing, f.z); }
      if (!lying) a.landed = false;
      this.trace(w, f, a, was);
    }
    const alive = new Set<Fighter>(everyone(w));
    for (const f of this.anims.keys()) if (!alive.has(f)) { this.anims.delete(f); this.lives.delete(f); }
  }

  /** Lo que deja una criatura en el suelo: salpica donde pisa y levanta polvo donde cae. */
  private creature(beast: Creature, life: Life, w: World, f: Fighter): void {
    this.lives.set(f, life);
    if (life.thud) this.fx.land(f.x - (f.kind === 'iron' ? 90 : 0) * life.side, f.z);
    if (life.landed.length && !this.opts.calm && MOODS[w.level.id].wet >= WET && beast.breed.paws.length < 5) for (const i of life.landed) this.fx.splash(f.x + life.side * life.paws[i]!.x * scaleOf(f), f.z + life.paws[i]!.z, f.vx);
  }

  /** Reparte los golpes del fotograma entre los cuerpos. Devuelve si ha habido alguno. */
  private strike(all: readonly Fighter[], events: readonly SimEvent[]): boolean {
    let any = false;
    for (const e of events) {
      for (const [f, jolt] of joltsOf(e, (id) => all.find((o) => o.id === id))) {
        const a = this.anims.get(f);
        if (!a) continue;
        any = true;
        if (!a.jolt || a.jolt.k < jolt.k) a.jolt = jolt;
        if (jolt.how === 'stopped') { a.rebound = f.state === 'stagger'; a.stopped = !a.rebound; }
      }
    }
    return any;
  }

  private anim(w: World, f: Fighter): Trace {
    let a = this.anims.get(f);
    if (!a) { a = { ...newAnim(w, f, this.time), trail: [], rush: 0, landed: isLying(f) }; this.anims.set(f, a); }
    return a;
  }

  /** La estela del arma. Entre un fotograma y otro el filo recorre un arco: se pintan también los puntos de en medio. */
  private trace(w: World, f: Fighter, a: Trace, was: Pose): void {
    let cutting = f.state === 'finish' && f.t > 26 && f.t < 38;
    if (f.state === 'attack' && f.attack) {
      const { windup, active } = timing(w, f, f.attack);
      cutting = f.t >= windup - 3 && f.t < windup + active + 3;
    }
    if (cutting && !CREATURES[f.kind]) {
      const rig = rigOf(f, w.level.id, marked(w, 'arnes'))!;
      const s = scaleOf(f);
      const len = weaponLength(f.kind, f.kind === 'hero' ? w.weapon : undefined);
      const turn = spin(w, f);
      // Al girar, el filo pasa por delante y por detrás: la estela sube y baja con él.
      const swing = Math.sin(turnAt(w, f)) * 0.2;
      const px = (lx: number): number => f.x + lx * s * f.facing * turn;
      const py = (ly: number, lx = 0): number => GROUND + f.z - (f.kind === 'hero' ? f.lift : 0) + (ly - a.pose.lift + Math.abs(lx) * swing) * s;
      for (const part of [0.25, 0.5, 0.75, 1]) {
        const j = joints(part < 1 ? blend(was, a.pose, part) : a.pose, rig);
        const [x, y] = [j.hand.x + j.tipDir.x * len, j.hand.y + j.tipDir.y * len];
        const [bx, by] = [j.hand.x + j.tipDir.x * len * 0.35, j.hand.y + j.tipDir.y * len * 0.35];
        a.trail.push({ x: px(x), y: py(y, x), bx: px(bx), by: py(by, bx) });
      }
      const long = (f.attack === 'whirl' ? 9 : 6) * TRAIL;
      if (a.trail.length > long) a.trail.splice(0, a.trail.length - long);
    } else a.trail.splice(0, TRAIL);
  }

  /** Mientras se mira el mapa: mismo lienzo, sin mundo. */
  drawMap(stage: StageId): void {
    const map = this.maps[stage] ??= stage === 'ladron' ? paintMap() : stage === 'rey' ? paintAquilonia() : paintFrontier();
    this.time += 1 / 60;
    const k = this.canvas.width / VIEW_W;
    this.ctx.setTransform(k, 0, 0, k, 0, 0);
    map(this.ctx, this.opts.calm ? 0 : this.time);
  }

  /** Un cuadro entero: la portada o uno de la historia. Se acerca muy despacio, y sobre la portada llueve. */
  drawPicture(name: PictureName): void {
    if (this.shown !== name) { this.shown = name; this.shownAt = this.time; }
    this.time += 1 / 60;
    const { ctx } = this;
    const k = this.canvas.width / VIEW_W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const still = this.opts.calm;
    // En la portada va y viene; en la historia solo se acerca.
    const near = still ? 0 : name === 'portada' ? 0.5 - 0.5 * Math.cos((this.time - this.shownAt) * 0.12) : 1 - Math.exp(-(this.time - this.shownAt) / 14);
    const zoom = 1 + near * 0.045;
    const [fx, fy] = [VIEW_W * 0.68, VIEW_H * 0.4];
    ctx.drawImage(art(name), fx - fx * zoom, fy - fy * zoom, VIEW_W * zoom, VIEW_H * zoom);
    if (name === 'portada' && !still) { rain(ctx, 0, this.time, false); rain(ctx, 0, this.time); }
    vignette(ctx);
  }

  draw(w: World): void {
    // Lo que se ve se aparta un poco de lo que manda el juego. Se presta solo mientras se pinta.
    const { camX } = w;
    w.camX = this.lens.x(w);
    try { this.paint(w); } finally { w.camX = camX; }
  }

  private paint(w: World): void {
    const { ctx } = this;
    detail.fine = this.pace.fine(this.opts.screen);
    lamps.length = 0;
    this.cuts.clear();
    this.bench.begin();
    const k = this.canvas.width / VIEW_W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const { intense, shake: jolted } = this.opts.screen;
    const shake = w.shake * jolted;
    const sx = Math.sin(w.shake * 7.3 + w.hitstop * 2.1) * shake * 0.7;
    const sy = Math.cos(w.shake * 5.1 + w.hitstop * 2.9) * shake * 0.45;
    // Margen para que la sacudida no enseñe los bordes.
    // Borracho, el mundo se mece.
    const tipsy = intense ? this.tipsy : 0;
    const zoom = 1 + shake * 0.0022 + tipsy * 0.045;
    ctx.translate(VIEW_W / 2 + sx, VIEW_H / 2 + sy);
    ctx.scale(zoom, zoom);
    if (tipsy > 0) ctx.rotate(Math.sin(this.time * 1.7) * 0.02 * tipsy);
    ctx.translate(-VIEW_W / 2, -VIEW_H / 2);

    const camX = w.camX;
    // Los acercamientos crecen desde el suelo, para que nadie pierda pie.
    const near = this.lens.zoom(camX);
    if (intense && near.k > 0.001) { ctx.translate(near.x, GROUND + 40); ctx.scale(1 + near.k, 1 + near.k); ctx.translate(-near.x, -GROUND - 40); }
    this.heart = w.heart;
    this.war = w.phase === 'fight';
    this.scene.heat?.(w.ward ? 1 - w.ward.hp / w.ward.maxHp : 0);
    this.scene.draw(ctx, camX, this.time, this.flash, w.crowd / 100, (spot) => marked(w, spot));
    this.fx.drawGround(ctx, camX);
    if (w.ward) drawKeep(ctx, w.level.id === 'shamar' ? gateKeep() : barnKeep(), w.ward, camX, this.opts.calm ? 0 : this.time, w.phase === 'fight' && !choreAt(w));
    for (const d of w.drops) if (d.x > camX - 60 && d.x < camX + VIEW_W + 60) drawDrop(ctx, d.item, d.x - camX, GROUND + d.z, d.t, this.time);
    drawSpots(ctx, w, this.time);
    if (w.phase === 'prowl') drawWatch(ctx, w, this.time);
    drawBanner(ctx, w, this.opts.calm ? 0 : this.time);
    drawGaps(ctx, w, this.time);
    drawHazards(ctx, w, this.time);
    const gate = w.foes.find((f) => f.kind === 'gate');
    const gated = w.level.id === 'fortaleza';
    if (gated) drawGate(ctx, gate, camX);

    const all = everyone(w)
      .filter((f) => f.kind !== 'gate' && f.state !== 'gone' && !f.overboard && f.x > camX - 160 && f.x < camX + VIEW_W + 160)
      .sort((a, b) => layer(a) + over(w, a) - layer(b) - over(w, b));
    if (detail.fine) this.light(w, all, camX);
    for (const f of all) this.shadow(f, camX);
    drawRings(ctx, w);
    drawSorcery(ctx, w, this.time);
    for (const f of all) this.figure(w, f);
    // Quien va a pegar no se esconde detrás de otro.
    if (w.phase === 'fight') for (const f of all) { const k = f.kind === 'hero' ? 0 : maskedThreat(w, f); if (k > 0) this.figure(w, f, TELL.ghost * k); }
    // Tapado por otros cuerpos, el héroe se trasluce: se ve si paras, ruedas o estás en el suelo.
    const hid = w.phase === 'fight' || w.phase === 'dead' ? covered(w) : 0;
    if (hid > 0) this.figure(w, w.hero, 0.7 * hid);
    drawYou(ctx, w, hid);
    drawWound(ctx, w, this.fx.sting.side, this.fx.sting.k);
    drawAims(ctx, w);
    drawBehind(ctx, w);
    drawShots(ctx, w, this.time);
    drawBoulder(ctx, w);
    if (tipsy > 0.02) this.seeDouble(tipsy);
    this.fx.drawAir(ctx, camX);
    this.taken.length = 0;
    this.bars(w, all);
    for (const f of all) this.marker(w, f);
    const mute = w.phase === 'dead' || this.opts.quiet;
    const word = mute ? '' : choreWord(w);
    const hitch = word || mute ? '' : hitchWord(w);
    if (word) this.label(this.key(word), w.hero.x - camX, this.top(w.hero) - 14, INK.gold, 22);
    else if (hitch) this.label(hitch, w.hero.x - camX, this.top(w.hero) - 14, '#cfc3b2', 18);
    if (w.hero.state === 'toil') drawToil(ctx, w, this.top(w.hero) + 40);
    if (gated) drawGatePost(ctx, camX);
    this.scene.front(ctx, camX, this.time);
    if (w.ward && !this.opts.quiet) drawPointer(ctx, w, w.level.id === 'shamar' ? 'Puerta' : 'Granero', this.opts.calm ? 0 : this.time, this.opts.crop ? this.opts.crop + 104 : undefined);
    if (w.phase === 'fight' || w.phase === 'dead') drawSting(ctx, this.fx.sting.side, this.fx.sting.k, VIEW_H);
    if (w.phase === 'walk' && !w.level.encounters[w.encounter]?.wait && w.encounter > 0 && w.phaseT > 60) this.goArrow();
  }

  /** Monta las figuras con la luz que les toca y, si el suelo está mojado, las refleja. */
  private light(w: World, all: readonly Fighter[], camX: number): void {
    const { ctx } = this;
    const mood = MOODS[w.level.id];
    for (const f of all) if (f.kind === 'torcher' && isFighting(f)) lamp(f.x - camX + 40 * f.facing, GROUND + f.z - 120, 190, 'fire', 0.5);
    for (const h of w.hazards) if (h.kind === 'fire' && h.t > RULES.hazardWarn) lamp(h.x - camX, GROUND + h.z - 30, 200, 'witch', 0.8); else if (h.kind === 'blaze' && h.t > RULES.hazardWarn && h.t < RULES.hazardWarn + RULES.blazeFor) lamp(h.x - camX, GROUND + h.z - 30, 210, 'fire', 0.8);
    const k = this.canvas.width / VIEW_W;
    for (const f of all) {
      const s = scaleOf(f);
      const feet = GROUND + f.z;
      const x = f.x - camX;
      const [left, right, high] = this.reach(w, f);
      if (x + right < 0 || x - left > VIEW_W) continue;
      const lit = litBy(lamps, x, feet - 90 * s);
      const c = this.bench.cut([x - left, feet - high, left + right, high + 26], k, (at) => this.body(at, w, f, lit));
      const strong = isLying(f) ? 0.45 : f.kind === 'hero' ? LIGHT.hero : windingUp(w, f) ? LIGHT.threat : 1;
      this.bench.shine(c, mood, lit, k, x, feet - f.lift, strong * (1 + this.flash * 0.9));
      this.cuts.set(f, c);
    }
    if (mood.wet <= 0) return;
    for (const l of lamps) if (l.y < GROUND) streak(ctx, l.x, l.hue, mood.wet, l.power, this.time);
    for (const f of all) if (!f.hidden && this.cuts.has(f)) this.bench.mirror(ctx, this.cuts.get(f)!, GROUND + f.z + (f.lift > 1 ? f.lift * 0.5 : 0), mood.wet * (isLying(f) ? 0.4 : 1), this.time, k);
  }

  /** Hasta dónde llega una figura a su izquierda, a su derecha y hacia arriba. Cuanto más justo, menos cuesta darle luz. */
  private reach(w: World, f: Fighter): [left: number, right: number, high: number] {
    const s = scaleOf(f);
    const a = this.anim(w, f);
    const lying = isLying(f) || f.state === 'down';
    const len = CREATURES[f.kind] ? 0 : weaponLength(f.kind, f.kind === 'hero' ? w.weapon : undefined);
    const wide = (CREATURES[f.kind] ? 230 : Math.max(185, 128 + len)) * s;
    // Con el báculo en alto llega más arriba; y el hilo de la araña sube hasta el techo.
    const high = f.kind === 'spider' ? GROUND + f.z : (lying ? 200 : (CREATURES[f.kind]?.tall ?? 186) + Math.max(84, len + 60)) * s + f.lift;
    const loose: [number, number, number] = [wide, wide, high];
    // Derecho y de pie se sabe dónde está el arma; caído, volcado o girando, sitio de sobra.
    if (CREATURES[f.kind] || lying || f.lift > 1 || this.tipsy > 0 || Math.abs(a.turn) < 1 || Math.abs(a.pose.rot) > 0.3 || a.jolt || !['idle', 'walk', 'block'].includes(f.state)) return loose;
    const j = joints(a.pose, rigOf(f, w.level.id, marked(w, 'arnes'))!);
    const [tx, ty] = [j.hand.x + j.tipDir.x * len, j.hand.y + j.tipDir.y * len - a.pose.lift];
    const ahead = Math.min(wide, Math.max(120, tx + 44, j.hand.x + 84) * s);
    const back = Math.min(wide, Math.max(120, 44 - tx, 84 - j.hand.x) * s);
    const top = Math.min(high, Math.max(226, 44 - ty) * s);
    return f.facing > 0 ? [back, ahead, top] : [ahead, back, top];
  }

  /** Se ve doble: la propia imagen, encima y corrida. */
  private seeDouble(k: number): void {
    const { ctx, canvas } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.32 * k;
    ctx.drawImage(canvas, Math.sin(this.time * 1.1) * canvas.width * 0.014, Math.sin(this.time * 0.8 + 1) * canvas.width * 0.004);
    ctx.restore();
  }

  private shadow(f: Fighter, camX: number): void {
    // Lo único que delata a las copias.
    if (f.illusion) return;
    const { ctx } = this;
    const lying = isLying(f) || f.state === 'down';
    const s = scaleOf(f);
    const beast = CREATURES[f.kind];
    if (beast) {
      if (f.hidden || (f.kind === 'fiend' && f.state === 'dead')) return;
      if (f.kind === 'spider' && f.lift > 40 && !lying) {
        // Su sombra avisa de dónde va a caer: crece y enrojece antes de soltarse.
        const soon = f.attack === 'drop' ? Math.min(1, f.t / ATTACKS.drop.windup) : 0;
        const [x, y, r] = [f.x - camX, GROUND + f.z + 2, (46 + soon * 44) * s];
        const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
        g.addColorStop(0, `rgba(4,2,5,${0.72 + soon * 0.2})`); g.addColorStop(0.7, `rgba(${8 + soon * 90},4,6,${0.55 + soon * 0.25})`); g.addColorStop(1, 'rgba(8,4,6,0)');
        ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.24); ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2);
        if (soon > 0) { ctx.strokeStyle = `rgba(255,74,40,${0.35 + soon * 0.6})`; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, 7); ctx.stroke(); }
        ctx.restore();
        return;
      }
      // Más pequeña y más tenue cuanto más alto está.
      const k = Math.max(0.3, 1 - f.lift / 420);
      const wide = (lying ? beast.flat : beast.shade) * s * k;
      const [x, y, thick] = [f.x - camX - (f.kind === 'naga' ? 42 * f.facing * s : 0), GROUND + f.z + 2, Math.max(6, Math.min(11, wide * 0.14)) * s];
      if (detail.fine) {
        castShade(ctx, x, y, wide, thick, litBy(lamps, x, y - 60), k);
        // Cada pata que pisa, con su mancha: es lo que la clava al suelo.
        const life = this.lives.get(f);
        if (life && !lying && f.lift < 1 && life.paws.length < 5) for (const p of life.paws) smear(ctx, f.x + life.pace.off - camX + p.x * s * life.side, y + p.z * s, (f.kind === 'iron' ? 24 : 11) * s, (f.kind === 'iron' ? 6 : 3.5) * s, SHADE.foot * Math.max(0, 1 - p.h / 10));
        return;
      }
      ctx.fillStyle = `rgba(6,4,7,${0.55 * k})`;
      ctx.beginPath(); ctx.ellipse(x, y, wide, thick, 0, 0, 7); ctx.fill();
      return;
    }
    const high = f.kind === 'hero' ? 1 - f.lift / 240 : 1;
    const [x, y, rx, ry] = [f.x - camX - (lying ? 60 * f.facing * s : 0), GROUND + f.z + 2, (lying ? 82 : 42) * s * high, 8 * s * high];
    // Entre sus copias, la suya se alarga y oscurece: es lo que hay que buscar.
    if (beatOf(f)?.mirror) { ctx.fillStyle = 'rgba(3,2,5,.8)'; ctx.beginPath(); ctx.ellipse(x + 16, y + 3, 78 * s, 13 * s, 0, 0, 7); ctx.fill(); }
    if (detail.fine) {
      castShade(ctx, x, y, rx, ry, litBy(lamps, x, y - 60), high);
      const pose = this.anims.get(f)?.pose;
      const side = this.anims.get(f)?.facing ?? f.facing;
      // Cada pie que pisa, con su mancha: es lo que clava la figura al suelo.
      if (pose && !lying && f.lift < 1) for (const [fx, fy, fz] of [[pose.f1x, pose.f1y, pose.f1z], [pose.f2x, pose.f2y, pose.f2z]] as const) smear(ctx, f.x - camX + (fx + 5) * s * side, y + fz * s, 21 * s, 5.5 * s, SHADE.foot * Math.max(0, 1 - fy / 12));
    }
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 7);
    if (!detail.fine) { ctx.fillStyle = 'rgba(6,4,7,.55)'; ctx.fill(); }
    // Un aro azul a los pies distingue a los tuyos en el barullo; en calma, apenas se nota.
    if (f.ally && !lying) { ctx.strokeStyle = `rgba(${OURS},${this.war ? 0.8 : 0.35})`; ctx.lineWidth = this.war ? 2.5 : 2; ctx.stroke(); if (this.heart > 0) glow(ctx, f.x - camX, GROUND + f.z - 6, 150 * s, 70 * s, 0.55 * Math.min(1, this.heart / 60)); }
  }

  /** Con `ghost`, solo una transparencia por encima de lo ya pintado. */
  private figure(w: World, f: Fighter, ghost = 0): void {
    const { ctx } = this;
    if (!ghost) sweep(ctx, this.anim(w, f).trail, w.camX, f.kind === 'hero' ? '255,222,176' : '206,220,236', f.kind === 'hero' ? 1 : 0.8);
    const alpha = ghost || this.alphaOf(w, f);
    const cut = this.cuts.get(f);
    if (cut) { this.bench.place(ctx, cut, alpha, this.canvas.width / VIEW_W); return; }
    ctx.globalAlpha = alpha;
    this.body(ctx, w, f);
    ctx.globalAlpha = 1;
  }

  private alphaOf(w: World, f: Fighter): number {
    // A la sombra apenas asoma: así se sabe que no lo ven.
    if (f.kind === 'hero' && w.phase === 'prowl' && inShade(w)) return 0.5;
    if (isOld(f)) return 0.85;
    // Invulnerable tras un golpe: parpadeo suave.
    if (f.kind === 'hero' && f.safe > 0 && f.state !== 'dodge' && f.state !== 'finish' && Math.floor(this.time * 14) % 2) return 0.6;
    return 1;
  }

  private body(ctx: Ctx, w: World, f: Fighter, lit?: Lit): void {
    const a = this.anim(w, f);
    const s = scaleOf(f);
    let tell = 0;
    let danger = false;
    // Las criaturas se mueven con esto: la dificultad lo cambia.
    const armed = f.attack ? timing(w, f, f.attack).windup : 0;
    if (f.kind !== 'hero' && !f.ally && f.state === 'attack' && f.attack) {
      const { windup } = timing(w, f, f.attack);
      danger = isRed(f.attack);
      const left = windup - f.t;
      // Asoma ya visible y crece hasta el golpe.
      if (left > 0 && left < RULES.glint) tell = 1 - (left / RULES.glint) * 0.7;
    }
    // Quien recibe el golpe tiembla mientras dura la pausa.
    const flash = this.fx.flashes.get(f.id) ?? 0;
    const reaction = w.tuning.reaction;
    const shiver = a.jolt && a.jolt.how !== 'stopped' ? (a.jolt.heavy ? FEEL.tremble.heavy : FEEL.tremble.light) * reaction * Math.min(1, w.hitstop / 5) : 0;
    const jolt = !this.opts.screen.intense ? 0 : w.hitstop % 2 ? shiver : -shiver;
    ctx.save();
    const steady = this.lives.get(f)?.pace.off ?? a.pace?.off ?? 0;
    ctx.translate(f.x + steady - w.camX + jolt, GROUND + f.z - (f.kind === 'hero' ? f.lift : 0));
    // Borracho, se bambolea sobre los pies.
    if (f.kind === 'hero' && this.tipsy > 0 && !isLying(f) && f.state !== 'down') ctx.rotate(Math.sin(this.time * 2.6) * 0.075 * this.tipsy);
    const beast = CREATURES[f.kind];
    // Al volverse se estrecha un instante, en vez de aparecer mirando al otro lado.
    const life = this.lives.get(f);
    const facing = life ? life.side * Math.max(FEEL.thin, Math.abs(life.turn)) : beast ? f.facing : (a.turn < 0 ? -1 : 1) * Math.max(FEEL.thin, Math.abs(a.turn));
    ctx.scale(s * facing * spin(w, f), s);
    if (beast) { const n = nudge(a.jolt, f, reaction); ctx.translate(n.x, 0); ctx.rotate(n.turn); }
    if (beast) beast.draw(ctx, f, { flash, tell, danger, time: this.time + f.id * 0.7, windup: armed, life }, s);
    // Con los destellos quitados, tampoco los hay en las hojas.
    const sheen = lit && this.opts.gleam && !this.opts.calm && this.opts.screen.intense ? sheenOf(MOODS[w.level.id], lit, facing * spin(w, f) < 0 ? -1 : 1, hushed(f, f.attack ? armed + timing(w, f, f.attack).active : 0)) : undefined;
    if (!beast) drawPuppet(ctx, f, rigOf(f, w.level.id, marked(w, 'arnes'))!, { sheen, rush: a.rush, pose: shaken(a.pose, a.jolt, reaction), tell, danger, flash, time: this.time + f.id * 0.7, sway: a.sway, weapon: f.kind === 'hero' ? w.weapon : undefined, shield: f.kind === 'hero' && shielded(w), item: f.kind === 'hero' && f.t < RULES.useAt + (w.using === 'veneno' ? 14 : 0) ? w.using : null, venom: f.kind === 'hero' && w.venom > 0, ...stunt(w, f), ...(renewed(this.opts.motion ?? 'antes', f) ? { ...(f.kind === 'hero' && { tuck: a.melt > 0 ? a.tuck : null, melt: a.melt }), look: a.look, hang: this.opts.calm ? 0 : a.hang.x } : {}), mien: renewed(this.opts.motion ?? 'antes', f) && heaving(a, f) ? 'fury' : mienOf(w, f, a.jolt !== null && a.jolt.how !== 'stopped') });
    if (f.kind === 'hero' && w.webbed > 0) drawWeb(ctx, w.webbed / RULES.webFor, this.time);
    ctx.restore();
  }

  private top(f: Fighter): number { return GROUND + f.z - (CREATURES[f.kind]?.tall ?? 186) * scaleOf(f) - f.lift; }

  /** Las barras de vida, sin pisarse: la que caería sobre otra sube un renglón. Los rótulos las esquivan después. */
  private bars(w: World, all: readonly Fighter[]): void {
    const { ctx } = this;
    const put: { x: number; y: number }[] = [];
    for (const f of [...all].reverse()) {
      if (f.kind === 'hero' || (!f.ally && KINDS[f.kind].boss) || !isFighting(f) || isGone(f) || f.sinceHit >= 150) continue;
      const x = f.x - w.camX;
      let y = this.top(f);
      while (put.some((q) => Math.abs(q.x - x) < 58 && Math.abs(q.y - y) < 10)) y -= 10;
      put.push({ x, y });
      ctx.fillStyle = 'rgba(10,7,10,.8)';
      ctx.fillRect(x - 27, y - 2, 54, 7);
      ctx.fillStyle = f.ally ? `rgb(${OURS})` : canFinish(w, f) && !KINDS[f.kind].beast ? '#e8a24e' : '#a3231b';
      ctx.fillRect(x - 25, y, 50 * Math.max(0, f.hp / f.maxHp), 3);
      this.taken.push({ x, y: y + 4, half: 27 });
    }
  }

  private marker(w: World, f: Fighter): void {
    const { ctx } = this;
    const x = f.x - w.camX;
    const top = this.top(f);
    ctx.textAlign = 'center';
    if (!f.aware && !isGone(f)) { if (f.dozes) this.snore(x + f.facing * 16, top + 34, f.id); this.eye(x, top - 6, f.suspicion); drawTurn(ctx, f, x, top - 30); }
    if (w.ward && KINDS[f.kind].arson && w.phase === 'fight' && isFighting(f) && !isGone(f)) { drawTorchMark(ctx, x, top - 4 - (f.sinceHit < 150 ? 12 : 0), this.time + f.id); this.taken.push({ x, y: top - 14, half: 16 }); }
    // Los avisos van encima de la barra de vida, no sobre ella.
    const sign = top - (f.sinceHit < 150 && f.aware && !KINDS[f.kind].boss ? 14 : 0);
    const word = this.fx.words.find((q) => q.id === f.id);
    if (!word && w.phase === 'fight' && isFighting(f) && !isGone(f) && (f.calls || (f.runs && !w.ward))) { drawErrand(ctx, x, sign - 6, f.calls ? 'cuerno' : 'aviso', this.time); this.taken.push({ x, y: sign - 14, half: 18 }); }
    if (!word && f.keys && !isGone(f) && !hasKeys(w)) drawErrand(ctx, x, sign - (f.aware ? 6 : 26), 'llaves', this.time);
    if (word) {
      ctx.globalAlpha = Math.min(1, word.life / 25);
      this.label(word.text, x, top - 12 - (95 - word.life) * 0.12, word.color, word.size ?? 21);
      ctx.globalAlpha = 1;
    }
    const held = heldFoe(w);
    if (held === f && w.hero.state === 'grab') this.label(this.key(tips(w, f) ? 'Al río' : canFinish(w, f) ? 'Rematar' : 'Lanzar'), x, top - 34, INK.gold, 22);
    // El jefe es más alto y el consejo le queda encima: su rótulo va sobre quien roba.
    else if (!held && !f.aware && grabTarget(w) === f) {
      if (KINDS[f.kind].boss) this.label(this.key('Quitarle la bolsa'), w.hero.x - w.camX - 70, this.top(w.hero) - 12, INK.gold, 22);
      else this.label(this.key('Robar'), x, top - 34, INK.gold, 22);
    }
    // Al jefe que se tambalea también se le echa mano: dura un instante, así que se avisa.
    else if (!held && w.phase === 'fight' && this.grabs(w) === f && (canFinish(w, f) || KINDS[f.kind].boss || choreAt(w))) this.label(this.key('Agarrar'), x, top - 34, INK.gold, 22);
  }

  /** «I: Rematar». En pantalla táctil, con el nombre del botón. */
  private key(word: string): string { return word === this.opts.grabLabel ? word : `${this.opts.grabLabel}: ${word}`; }
  /** A quién se agarraría: nadie, si la mano va a otra cosa. */
  private grabs(w: World): Fighter | null { const hand = handAt(w); return hand && 'foe' in hand ? hand.foe : null; }

  private label(text: string, x: number, y: number, color: string, size: number): void {
    const { ctx } = this;
    ctx.font = `600 ${size}px ${FONT}`;
    // Entero dentro de la pantalla y sin pisar otro rótulo: si no cabe, sube un renglón.
    const half = ctx.measureText(text).width / 2 + 6;
    x = Math.min(VIEW_W - half - 6, Math.max(half + 6, x));
    const roof = Math.max(this.opts.crop, ...this.opts.covers.filter((b) => x + half > b.left && x - half < b.right).map((b) => b.bottom)) + size;
    const clash = (): boolean => this.taken.some((q) => Math.abs(q.x - x) < q.half + half && Math.abs(q.y - y) < size);
    let by = -(size + 1);
    // Tapado no se lee nada: se baja, y desde ahí se busca hueco hacia abajo.
    if (y < roof) { y = roof; by = size + 1; }
    for (let i = 0; i < 6 && clash(); i++) {
      if (y + by < roof) { y = roof; by = size + 1; if (!clash()) break; }
      y += by;
    }
    this.taken.push({ x, y, half });
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(12,8,10,.85)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  /** Duerme: tres zetas que suben. */
  private snore(x: number, y: number, id: number): void {
    const { ctx } = this;
    for (let i = 0; i < 3; i++) {
      const k = (this.time * 0.35 + i / 3 + id * 0.13) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI);
      ctx.font = `600 ${13 + k * 11}px ${FONT}`;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12,8,10,.8)'; ctx.fillStyle = '#c9d4ea';
      ctx.strokeText('z', x + k * 26, y - k * 44); ctx.fillText('z', x + k * 26, y - k * 44);
    }
    ctx.globalAlpha = 1;
  }

  /** Ojo que se va abriendo: cuánto le falta a un centinela para verte. */
  private eye(x: number, y: number, k: number): void {
    const { ctx } = this;
    const open = 3 + k * 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(12,8,10,.85)';
    ctx.fillStyle = k > 0.66 ? '#ff7a45' : k > 0.05 ? '#f0c070' : '#a89a88';
    ctx.beginPath();
    ctx.moveTo(-14, 0); ctx.quadraticCurveTo(0, -open * 1.6, 14, 0); ctx.quadraticCurveTo(0, open * 1.6, -14, 0);
    ctx.stroke(); ctx.fill();
    ctx.fillStyle = '#140c0c';
    ctx.beginPath(); ctx.arc(0, 0, Math.min(4, open * 0.7), 0, 7); ctx.fill();
    ctx.restore();
  }

  private goArrow(): void {
    const { ctx } = this;
    const push = Math.abs(Math.sin(this.time * 3)) * 10;
    ctx.save();
    ctx.translate(880 - this.opts.pads + push, 250);
    ctx.fillStyle = '#f0b468';
    ctx.strokeStyle = 'rgba(12,8,10,.8)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-34, -7); ctx.lineTo(6, -7); ctx.lineTo(2, -22); ctx.lineTo(36, 0); ctx.lineTo(2, 22); ctx.lineTo(6, 7); ctx.lineTo(-34, 7);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
}

/** Por dónde va el molinete: de 0 a una vuelta entera. */
function turnAt(w: World, f: Fighter): number {
  if (f.state !== 'attack' || f.attack !== 'whirl') return 0;
  const { windup, active } = timing(w, f, 'whirl');
  return Math.min(1, Math.max(0, (f.t - windup + 3) / (active + 3))) * Math.PI * 2;
}
/** Estrecha y da la vuelta a la figura para que parezca que gira sobre los pies. De perfil, un cuerpo sigue teniendo fondo. */
function spin(w: World, f: Fighter): number {
  const c = Math.cos(turnAt(w, f));
  return (c < 0 ? -1 : 1) * Math.hypot(c, 0.5 * Math.sqrt(1 - c * c));
}

/** La cara que pone: dolor mientras acusa el golpe, furia mientras arma y suelta el suyo. */
export function mienOf(w: World, f: Fighter, jolted: boolean): Mien | undefined {
  if (CREATURES[f.kind]) return undefined;
  if (jolted || f.state === 'stagger' || f.state === 'down' || f.state === 'held' || isLying(f)) return 'hurt';
  if (f.state !== 'attack' || !f.attack) return undefined;
  // El héroe no grita en cada tajo ligero: serían tres gritos por segundo.
  if (f.kind === 'hero' && f.attack === 'light') return undefined;
  const { windup, active } = timing(w, f, f.attack);
  return f.t < windup + active + 8 ? 'fury' : undefined;
}

/** Qué piezas especiales tocan: el ovillo de la voltereta, la espalda del molinete o la boca abierta. */
function stunt(w: World, f: Fighter): Pick<FigureState, 'behind' | 'shout' | 'tuck' | 'empty'> {
  if (f.kind !== 'hero') return { empty: beatOf(f)?.waits && f.t > timing(w, f, f.attack!).windup };
  if (f.state === 'dodge') {
    const k = (f.t / RULES.dodgeFrames - 0.12) / 0.62;
    if (k < 0 || k > 1) return {};
    return { tuck: (f.vx * f.facing < 0 ? -1 : 1) * (0.5 + k * (Math.PI * 2 - 0.5)) };
  }
  if (f.state === 'finish') return { shout: f.t > RULES.finishImpact - 6 && f.t < RULES.finishImpact + 16 };
  if (f.state !== 'attack') return {};
  const { windup, active } = timing(w, f, f.attack!);
  if (f.attack === 'whirl') return { behind: Math.cos(turnAt(w, f)) < 0 };
  return { shout: (f.attack === 'cry' || f.attack === 'leap') && f.t >= windup - 6 && f.t < windup + active + (f.attack === 'cry' ? 22 : 10) };
}

const everyone = (w: World): Fighter[] => [w.hero, ...w.allies, ...w.foes];
/** El tajo de Conan se ve cruzar por delante de quien lo recibe. La estocada, no: lo atraviesa. */
const over = (w: World, f: Fighter): number => {
  if (f.kind !== 'hero') return 0;
  const front = w.phase === 'fight' ? UPFRONT : 0;
  if (f.state !== 'attack' || (f.attack === 'light' && f.swing === 2)) return front;
  return f.t >= timing(w, f, f.attack!).windup - FEEL.lead.hero ? RULES.heroDepth : front;
};
const isOld = (f: Fighter): boolean => isLying(f) && f.t > 60;
/** Los caídos se pintan debajo de los que siguen en pie. */
const layer = (f: Fighter): number => (isLying(f) ? -500 : f.lift > 100 ? 300 : f.hidden ? -300 : 0) + f.z;
