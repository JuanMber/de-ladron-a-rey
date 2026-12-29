import { timing } from '../sim/fighter';
import { ATTACKS, FEEL, KINDS, RULES } from '../sim/tuning';
import type { Fighter, World } from '../sim/types';
import { joltDecay, plant, stepUp, swapSides, type Jolt } from './body';
import { ACTS, clipFor, ease, FEET, isLine, phaseOf, poseAt, type Clip } from './clips';
import { swayed, type Hang } from './cloth';
import { actOf, blowOf, isFolk } from './folk';
import { blend, intent, lerp, p, poseFor, type Extra, type Pose } from './pose';
import { paceOf, scaleOf, stanceOf, strideOf, treadOf } from './stance';
import { beatOf } from '../sim/patterns';
import { isHeadless } from '../sim/severed';
import { drag, footwork, newPace, paced, placeFeet, still, strideTo, type Foot, type Pace, type Walk } from './steps';

/**
 * Cómo se mueven. `antes`: de una pose a otra. `ahora`, lo que hay en el juego: todos los que andan sobre dos
 * piernas, con poses intermedias, peso y pasos de verdad. `todo`: además, lo que esté a prueba.
 */
export type Motion = 'antes' | 'ahora' | 'todo';

/** A quién le toca lo nuevo. */
export const renewed = (motion: Motion, f: Fighter): boolean => motion !== 'antes' && (f.kind === 'hero' || isLine(f.kind) || (isFolk(f.kind) && (motion === 'todo' || !isHeadless(f))));

export const isLying = (f: Fighter): boolean => f.state === 'dead' || f.state === 'finished' || f.state === 'out';

export interface Anim {
  pose: Pose; sway: number; lastX: number; lastZ: number;
  /** Lo que aún le dura el último golpe. */
  jolt: Jolt | null;
  /** Hacia dónde da la cara: pasa de -1 a 1 al volverse. */
  turn: number;
  /** El lado en que está contada la postura. */
  facing: 1 | -1;
  /** Se tambalea porque su golpe ha rebotado. */
  rebound: boolean;
  /** Le han parado el golpe que aún está dando. */
  stopped: boolean;
  /** Lo que hace, y desde qué postura empezó a hacerlo. */
  act: string; t: number; from: Pose; phase: number;
  /** Lo que hacía justo antes; si el golpe lo empuja hacia delante, y si lo levanta del suelo. */
  before: string; pushed: boolean; flung: boolean;
  feet: [Foot, Foot];
  walk: Walk; walking: boolean;
  /** A dónde va de verdad, si se le cuenta el paso así. */
  pace: Pace | null;
  /** La velocidad que el cuerpo ya ha hecho suya: lo que le falta es lo que lo vence hacia un lado. */
  carried: number;
  hang: Hang;
  /** Hacia dónde mira la cabeza respecto al cuerpo. */
  look: number;
  /** Cuánto es ya un ovillo, y lo que lleva girado. */
  melt: number; tuck: number;
}

export const newAnim = (w: World, f: Fighter, time: number): Anim => {
  const { pose } = poseFor(w, f, time);
  return {
    pose, sway: 0, lastX: f.x, lastZ: f.z, jolt: null, turn: f.facing, facing: f.facing, rebound: false, stopped: false,
    act: '', t: 0, from: pose, phase: 0, before: '', pushed: false, flung: false, feet: [still(), still()], walk: { n: 0, from: 0, dir: { x: 1, z: 0 } }, walking: false, pace: null,
    carried: 0, hang: { x: 0, v: 0 }, look: 1, melt: 0, tuck: 0,
  };
};

/** Lo que sabe el dibujo de este fotograma: a cuánto está de quien golpea. */
export function extraOf(w: World, f: Fighter, a: Anim): Extra {
  const plain = { rebound: a.rebound, stopped: a.stopped };
  if (f.kind !== 'hero' || f.state !== 'attack' || w.aim === null) return plain;
  const foe = w.foes.find((o) => o.id === w.aim);
  return { ...plain, gap: foe && !KINDS[foe.kind].still ? Math.abs(foe.x - f.x) : undefined };
}

/** Lo que ha pasado en el fotograma: los pies que pisan. `null`, si el mundo está parado por un golpe. */
export type Beat = { landed: (0 | 1)[] } | null;
/** `frozen`: pausa del impacto; `contact`: el fotograma en que se da. */
export interface Pause { frozen: boolean; contact: boolean }

/** Un paso de animación de una figura. Solo lee el juego: nunca lo cambia. */
export function advance(a: Anim, w: World, f: Fighter, time: number, motion: Motion, { frozen, contact }: Pause): Beat {
  if (f.state !== 'stagger') a.rebound = false;
  if (f.state !== 'attack' || f.t < 2) a.stopped = false;
  const extra = extraOf(w, f, a);
  const now = renewed(motion, f);
  if (motion !== 'todo') a.pace = null; else a.pace ??= newPace();
  const { pose, rate, play } = now ? newPose(a, w, f, time, extra) : { ...poseFor(w, f, time, extra), play: null };
  if (frozen && !contact) {
    if (a.jolt) a.pose = keepFeet(blend(a.pose, pose, FEEL.creep), a.pose, now);
    if (a.jolt && now && f.lift < 1 && f.state !== 'down') withinReach(a.pose, false);
    return null;
  }
  if (a.jolt && !contact) a.jolt = joltDecay(a.jolt);
  const brisk = contact && a.jolt ? Math.max(rate, FEEL.snap) : rate;
  if (now) return { landed: renew(a, f, pose, brisk, play) };

  if (f.facing !== a.facing) { swapSides(a.pose); a.facing = f.facing; }
  const lying = isLying(f) || f.state === 'down';
  const moved = (f.x - a.lastX) * f.facing;
  if (!lying && f.lift < 1) plant(a.pose, moved / scaleOf(f));
  a.pose = blend(a.pose, pose, brisk);
  if (!lying && f.lift < 1 && f.state !== 'stagger') stepUp(a.pose, pose);
  a.turn = Math.max(-1, Math.min(1, a.turn + (f.facing * 2) / FEEL.turn));
  [a.lastX, a.lastZ] = [f.x, f.z];
  a.sway += (Math.max(-6, Math.min(9, moved * 2.6)) - a.sway) * 0.15;
  return { landed: [] };
}

const keepFeet = (to: Pose, from: Pose, keep: boolean): Pose => { if (keep) for (const c of FEET) to[c] = from[c]; return to; };

/** Fotogramas de una vuelta entera. */
const TURN = 8;
/** Cuando toca pelear no hay vuelta que valga: ya mira a donde pega. */
const READY = ['attack', 'dodge', 'reach', 'grab', 'finish', 'block', 'stagger', 'down', 'held'];
/** Lo que se hace con los pies en el suelo y a su aire. */
const CALM = ['idle', 'walk', 'sneak', 'block'];

/** La secuencia que toca, y por dónde va. `ahead`: lo que aún va a avanzar el cuerpo mientras da. */
interface Play { clip: Clip; phase: number; ahead: number; rest: Pose }

/** El golpe que está dando, si es de los contados por poses. */
function swinging(a: Anim, w: World, f: Fighter): Play | null {
  const id = f.attack!;
  const clip = clipFor(f.kind, id, f.swing, a.from) ?? blowOf(f.kind, id);
  const beat = beatOf(f);
  // Provocar, rezar y esperar a que vuelva el hacha tienen su propia postura.
  if (!clip || beat?.bait || beat?.chant) return null;
  const { windup, active, total } = timing(w, f, id);
  if (beat?.waits && f.t > windup + 6) return null;
  return { clip, phase: phaseOf(f.t, windup, active, total), ahead: ATTACKS[id].lunge * Math.max(0, Math.min(active, windup + active - f.t)), rest: p(stanceOf(f).rest) };
}
/** Lo que tarda en reaccionar no depende de lo que dure el golpe recibido. */
const RECOIL = 10;
const FALL = 28;
const RISE = 20;
/** Lo demás que hace contado por poses: rematar, echar mano, beber, encajar, caer y levantarse. */
function acting(a: Anim, f: Fighter, extra: Extra): Play | null {
  const play = (act: keyof typeof ACTS, phase: number): Play => ({ clip: actOf(f.kind, act), phase: Math.max(0, Math.min(3, phase)), ahead: 0, rest: p(stanceOf(f).rest) });
  // El golpe se acusa en el mismo fotograma en que llega: es lo que se ve durante la pausa del impacto.
  const t = ['finish', 'reach', 'drink'].includes(f.state) ? f.t : f.t + 5;
  // Quien ya estaba en el suelo no vuelve a caer.
  const lain = a.from.rot < -1;
  switch (f.state) {
    case 'finish': return play('finish', phaseOf(t, RULES.finishImpact, 8, RULES.finishFrames));
    case 'reach': return play('reach', phaseOf(t, RULES.grabWindup, 8, RULES.grabMiss));
    case 'drink': return play('drink', phaseOf(t, 13, RULES.drinkFrames - 24, RULES.drinkFrames));
    case 'stagger': {
      if (extra.rebound) return null;
      const long = Math.max(1, f.duration);
      if (heaving(a, f)) return play('heave', (3 * f.t) / long);
      return play(a.pushed ? 'pitched' : 'reeling', long < RECOIL * 2 ? (3 * t) / long : t < RECOIL ? t / RECOIL : 1 + (2 * (t - RECOIL)) / (long - RECOIL));
    }
    case 'down': {
      {
        const up = Math.max(1, f.duration - RISE + 5);
        const fall = Math.min(FALL, up);
        return play('thrown', t >= up ? 2 + (t - up) / Math.max(1, f.duration + 5 - up) : lain ? 1 + t / up : t < fall ? t / fall : 1 + (t - fall) / Math.max(1, up - fall));
      }
    }
    // De un golpe que lo levanta, sale despedido; si no, se le doblan las rodillas.
    case 'dead': return play(a.flung ? 'slain' : 'crumpled', lain ? 3 : t / FALL);
    case 'finished': return play('skewered', lain ? 3 : t < 22 ? t / 22 : 1 + (t - 22) / 20);
    case 'out': return play('crumpled', lain ? 3 : t / 24);
    default: return null;
  }
}
/** Suelta a quien tenía agarrado: el juego lo cuenta como un tropiezo, pero es un empujón. */
export const heaving = (a: Anim, f: Fighter): boolean => f.kind === 'hero' && f.state === 'stagger' && a.before.startsWith('grab') && !a.jolt;

function newPose(a: Anim, w: World, f: Fighter, time: number, extra: Extra): { pose: Pose; rate: number; play: Play | null } {
  const act = `${f.state} ${f.attack ?? ''} ${f.swing}`;
  if (act !== a.act || f.t < a.t) {
    [a.before, a.act] = [a.act, act];
    a.from = { ...a.pose };
    a.phase = 0;
    a.pushed = f.vx * f.facing > 0.5;
    a.flung = Math.abs(f.vx) > 5;
  }
  a.t = f.t;
  const play = f.state === 'attack' ? (extra.stopped ? null : swinging(a, w, f)) : acting(a, f, extra);
  if (play) {
    const { clip, phase, rest } = play;
    // Si ya ha pedido el siguiente golpe, no vuelve a la guardia: se queda armado donde está.
    const again = f.kind === 'hero' && f.state === 'attack' && phase > 2.3 && (w.buffer?.action === 'light' || w.buffer?.action === 'heavy');
    const pose = poseAt(clip, again ? 2.3 + (phase - 2.3) * 0.25 : phase, a.from, rest);
    // Pegado a quien golpea, echa el cuerpo atrás: es el filo lo que llega, no el puño.
    if (extra.gap !== undefined) pose.hx -= Math.max(0, Math.min(24, FEEL.elbowRoom - extra.gap / scaleOf(f))) * near(phase);
    // Quien encaja sale de donde estuviera: el brazo cae, no aparece caído.
    const soft = f.state === 'attack' ? phase > 2 : ['stagger', 'down', 'dead', 'finished', 'out'].includes(f.state) && f.t < RECOIL;
    return { pose, rate: soft ? 0.6 : 1, play };
  }
  if (f.state === 'dodge') return { ...rolling(f), play };
  if (a.pace && f.kind !== 'hero' && !f.exhausted && (f.mood === 'firm' || f.mood === 'flee') && (f.state === 'walk' || f.state === 'idle')) {
    if (a.pace.on) return { pose: intent(w, f, going(a, f)), rate: 0.5, play };
    if (f.state === 'walk') return { ...poseFor(w, { ...f, state: 'idle' }, time, extra), play };
  }
  const { pose, rate } = poseFor(w, f, time, extra);
  if (f.state === 'walk' && !f.exhausted && (f.kind === 'hero' || f.mood === 'firm')) return { pose: f.kind === 'hero' ? gait(a, pose) : intent(w, f, isFolk(f.kind) ? amble(a, f) : march(a, f)), rate: 0.5, play };
  return { pose, rate, play };
}
/** Solo alrededor del contacto. */
const near = (phase: number): number => ease(Math.max(0, Math.min(1, phase < 1.5 ? (phase - 0.7) / 0.3 : (2.6 - phase) / 0.6)));

/** Se agacha hacia donde va, rueda y sale de rodillas, ya con el peso delante. */
function rolling(f: Fighter): { pose: Pose; rate: number } {
  const back = f.vx * f.facing < 0;
  const u = f.t / RULES.dodgeFrames;
  if (u < 0.6) return { pose: p({ hip: 40, hx: back ? -10 : 12, lean: back ? -0.2 : 1.25, head: back ? 0.4 : 0.15, s1: back ? 0.8 : 0.3, e1: 1.5, w: back ? 1.8 : -0.6, s2: 0.9, e2: 1.7, f1x: 34, f2x: -36, tw: 0.3 }), rate: f.t < 2 ? 0.26 : 0.42 };
  const up = ease(Math.max(0, (u - 0.72) / 0.28));
  return { pose: blend(p({ hip: 46, hx: 6, lean: 0.72, head: -0.45, s1: -0.55, e1: 0.4, w: -0.3, s2: 0.8, e2: 1.3, f1x: 38, f2x: -38, tw: 0.5 }), p({ hip: 70, lean: 0.36, head: -0.12, s1: 0, e1: 1.1, w: 1.2 }), up), rate: 0.5 };
}

const WALK = { len: 30, run: 0 };
const HERO = treadOf({ kind: 'hero' } as Fighter, false);
/** El cuerpo al andar: los hombros van al revés que las piernas, y baja al cargar el peso en cada pie. */
function gait(a: Anim, from: Pose): Pose {
  const u = a.walk.n % 1;
  const side = Math.abs(a.walk.dir.x);
  const { len, run } = a.pace ? HERO : WALK;
  const open = Math.max(-1, Math.min(1, (a.pose.f1x - a.pose.f2x) / (2 * len))) * side;
  const long = lerp(0.6, 1, side);
  const over = Math.sin(Math.PI * Math.min(1, u * 1.08));
  return {
    ...from, hip: 76 + lerp(over * 5.5, 5 - over * 9, run) * long, hx: Math.sin(Math.PI * 2 * u) * 1.6, lean: lerp(0.06, 0.15 + run * 0.08, side),
    s1: 0.2 + open * 0.24, e1: 1.2 + open * 0.12, w: 2 + open * 0.1, s2: 0.2 - open * 0.7, e2: 0.95 - open * 0.45, tw: -open * 0.55, head: -0.02,
  };
}

/** El soldado anda a su manera: los mismos pasos, desde su propia guardia y sin soltar el cuerpo. */
function march(a: Anim, f: Fighter): Pose {
  const { rest, walk, bob = 1 } = stanceOf(f);
  const from = p({ ...rest, ...walk });
  const u = a.walk.n % 1;
  const side = Math.abs(a.walk.dir.x);
  const open = Math.max(-1, Math.min(1, (a.pose.f1x - a.pose.f2x) / 48)) * side;
  return {
    ...from, hip: from.hip - 4 + Math.sin(Math.PI * Math.min(1, u * 1.08)) * 6 * bob, hx: Math.sin(Math.PI * 2 * u) * 1.2,
    s1: from.s1 + open * 0.1, w: from.w + open * 0.05, s2: 0.15 - open * 0.42, e2: 0.75 - open * 0.3, tw: -open * 0.32,
  };
}

/** Los demás, cada cual con su cuerpo: hay quien se bambolea, quien se desliza y quien tira de una pierna. */
function amble(a: Anim, f: Fighter): Pose {
  const { rest, walk, bob = 1, roll = 0, limp } = stanceOf(f);
  const from = p({ ...rest, ...walk });
  const u = a.walk.n % 1;
  const side = Math.abs(a.walk.dir.x);
  const open = Math.max(-1, Math.min(1, (a.pose.f1x - a.pose.f2x) / (2 * strideOf(f)))) * side;
  const out = {
    ...from, hip: from.hip - 4 * bob + Math.sin(Math.PI * Math.min(1, u * 1.08)) * 6 * bob, hx: from.hx + Math.sin(Math.PI * 2 * u) * 1.2 * bob + open * 4 * roll, lean: from.lean + open * 0.07 * roll,
    s1: from.s1 + open * 0.14 * bob, w: from.w + open * 0.07 * bob, s2: lerp(0.15, from.s2, 0.6) - open * 0.4 * Math.max(0.3, bob), e2: lerp(0.9, from.e2, 0.6) - open * 0.25 * Math.max(0.3, bob), tw: -open * 0.34 * Math.max(0.3, bob),
  };
  if (limp) { const sink = Math.max(0, open); out.hip -= sink * 9; out.lean += sink * 0.14; }
  return out;
}

const backing = (a: Anim): boolean => a.pace!.x * a.facing < -0.3 * Math.hypot(a.pace!.x, a.pace!.z);

/** Andar o correr, cada cual con su cuerpo. Andando, sube al pasar sobre el pie que apoya; corriendo, al revés: cede ahí y se despega entre paso y paso. */
function going(a: Anim, f: Fighter): Pose {
  const { rest, walk, roll = 0, limp } = stanceOf(f);
  const from = p({ ...rest, ...walk });
  const { len, bob, run } = treadOf(f, backing(a));
  const back = backing(a);
  const u = a.walk.n % 1;
  const side = Math.abs(a.walk.dir.x);
  const open = Math.max(-1, Math.min(1, (a.pose.f1x - a.pose.f2x) / (2 * len))) * side;
  const over = Math.sin(Math.PI * Math.min(1, u * 1.08));
  // Los brazos acompañan más cuanto más deprisa va, sin soltar la guardia.
  const arm = isFolk(f.kind) ? 0.45 + run * 0.35 : 0.5;
  const out = {
    ...from, hip: from.hip - 4 * bob + lerp(over * 7, 6 - over * 9, run) * bob, hx: from.hx + Math.sin(Math.PI * 2 * u) * 1.4 * bob + open * 4 * roll,
    lean: from.lean + (back ? -0.08 : 0.05 + run * 0.1) * side + open * 0.07 * roll, head: from.head - (back ? -0.04 : run * 0.08) * side,
    s1: from.s1 + open * 0.17, w: from.w + open * 0.09, s2: lerp(0.15, from.s2, 0.5) - open * arm, e2: lerp(0.9 + run * 0.4, from.e2, 0.5) - open * arm * 0.6, tw: -open * (0.36 + run * 0.14),
  };
  if (limp) { const sink = Math.max(0, open); out.hip -= sink * 9; out.lean += sink * 0.14; }
  return out;
}

/** Quien arrastra los pies casi no los levanta; el cojo, uno nada. */
function pickUp(f: Fighter): readonly [number, number] {
  const { len = 30, limp } = stanceOf(f);
  const k = Math.min(1, len / 26);
  return [k, limp ? 0 : k];
}

function renew(a: Anim, f: Fighter, pose: Pose, rate: number, play: Play | null): (0 | 1)[] {
  const s = scaleOf(f);
  turning(a, f);
  const gone = f.x - a.lastX;
  const jumped = Math.abs(gone) > 24;
  if (a.pace && jumped) a.pace = newPace();
  const hero = f.kind === 'hero';
  const { dx, dz } = a.pace && !jumped && !hero ? paced(a.pace, gone, f.z - a.lastZ, f.state === 'idle' || f.state === 'walk') : { dx: gone, dz: f.z - a.lastZ };
  const [moved, depth] = [(dx * a.facing) / s, dz / s];
  // El héroe obedece a quien juega: a él no hay titubeo que quitarle.
  if (a.pace && hero) [a.pace.x, a.pace.z, a.pace.on] = [dx, dz, f.state === 'walk' && Math.hypot(dx, dz) > 0.2];
  [a.lastX, a.lastZ] = [f.x, f.z];
  const lying = isLying(f) || f.state === 'down';
  const curled = f.state === 'dodge';
  const footed = !lying && !curled && f.lift < 1 && f.state !== 'held';

  const was = a.pose;
  if (!lying && f.lift < 1 && !jumped) { plant(a.pose, moved, depth); drag(a.feet, moved, depth); }
  const next = blend(a.pose, pose, rate);
  // Al volverse, la espada barre por delante a su paso, no de un golpe.
  if (CALM.includes(f.state)) next.w = was.w + Math.max(-0.45, Math.min(0.45, next.w - was.w));
  let landed: (0 | 1)[] = [];
  if (footed) {
    keepFeet(next, a.pose, true);
    // Quien arma el golpe mientras viene a por ti, lo hace andando.
    const running = play?.clip.run === true && play.phase > 0.95 && play.phase < 2.1;
    const chasing = f.kind !== 'hero' && f.state === 'attack' && (!play || play.phase < 0.75 || running) && Math.hypot(dx, depth) > 0.6;
    const { pace } = a;
    if (pace?.on) {
      const { len, run } = treadOf(f, backing(a));
      const [k, dragged] = isFolk(f.kind) ? pickUp(f) : [1, 1];
      landed = strideTo(next, a.feet, a.walk, !a.walking, (pace.x * a.facing) / s, pace.z / s, len, 0, [Math.max(0.75, k) * (1 + run * 0.7), dragged && Math.max(0.75, dragged) * (1 + run * 0.7)], 4 + run * 12);
      a.walking = true;
      a.phase = 0;
    } else if (((!pace && f.state === 'walk') || f.state === 'sneak' || chasing) && Math.hypot(dx, depth) > 0.2 && !jumped) {
      landed = strideTo(next, a.feet, a.walk, !a.walking, moved, depth, running ? 46 : strideOf(f), Math.abs(f.walked) / paceOf(f), isFolk(f.kind) && f.mood !== 'flee' ? pickUp(f) : undefined);
      a.walking = true;
      a.phase = play?.phase ?? 0;
    } else {
      a.walking = false;
      if (play) {
        landed = footwork(next, a.feet, play.clip.steps, a.phase, play.phase, play.ahead / s, play.rest);
        a.phase = play.phase;
      } else landed = placeFeet(next, a.feet, pose, f.state === 'idle' ? 7 : 4);
    }
  } else { a.walking = false; for (const foot of a.feet) foot.k = 1; }

  // En pleno golpe la cadera no se toca: movería la punta de la espada.
  if (footed) withinReach(next, f.state !== 'attack');

  // Al arrancar se vence hacia delante; al frenar, atrás. Se le pasa solo.
  const late = Math.max(-3.6, Math.min(3.6, (dx - a.carried) * a.facing));
  a.carried += (dx - a.carried) * (CALM.includes(f.state) ? 0.16 : 0.4);
  if (CALM.includes(f.state) && !jumped) {
    next.lean += late * 0.02;
    next.head -= late * 0.012;
    next.hip -= Math.abs(late) * 0.45;
  }
  const pull = jumped ? 0 : moved + (next.hx - was.hx) * 0.6;
  a.hang = swayed(a.hang, Math.max(-7, Math.min(7, pull)));
  a.sway += (Math.max(-6, Math.min(9, moved * 2.6)) - a.sway) * 0.15;
  a.pose = next;

  // El ovillo entra y sale fundido con el cuerpo.
  const k = (f.t / RULES.dodgeFrames - 0.12) / 0.62;
  const balled = curled && k >= 0 && k <= 1;
  if (curled) a.tuck = (f.vx * f.facing < 0 ? -1 : 1) * (0.5 + Math.max(0, Math.min(1, k)) * (Math.PI * 2 - 0.5));
  a.melt = Math.max(0, Math.min(1, a.melt + (balled ? 0.5 : -0.5)));
  return landed;
}

/** Lo que da de sí una pierna. Si el cuerpo se va más lejos, se agacha si puede y, si no basta, arrastra el pie. */
const LEG = 97;
function withinReach(p: Pose, crouch: boolean): void {
  for (const [x, y, z] of [['f1x', 'f1y', 'f1z'], ['f2x', 'f2y', 'f2z']] as const) {
    const across = p[x] - p.hx;
    const rise = (hip: number): number => hip - 8.5 + p[z] - p[y];
    if (Math.hypot(across, rise(p.hip)) <= LEG) continue;
    if (crouch) p.hip -= Math.min(7, Math.max(0, rise(p.hip) - Math.sqrt(Math.max(0, LEG * LEG - across * across))));
    // Ni con la pierna recta llega: el pie estaba muy hacia quien mira.
    if (rise(p.hip) > LEG) p[z] -= rise(p.hip) - LEG;
    const most = Math.sqrt(Math.max(0, LEG * LEG - rise(p.hip) ** 2));
    p[x] = p.hx + Math.max(-most, Math.min(most, across));
  }
}

/** Primero la cabeza, luego el cuerpo; el arma cruza por delante, no aparece al otro lado. */
function turning(a: Anim, f: Fighter): void {
  const ready = READY.includes(f.state);
  a.turn = Math.max(-1, Math.min(1, a.turn + (f.facing * 2) / (ready ? FEEL.turn : TURN)));
  if (ready && a.turn * f.facing < FEEL.thin) a.turn = f.facing * FEEL.thin;
  const side = a.turn < 0 ? -1 : 1;
  if (side !== a.facing) {
    a.facing = side;
    // Si se vuelve ya golpeando, el golpe sale de donde estaba: girarlo devolvía el arma atrás durante un instante.
    for (const q of isFolk(f.kind) && f.state === 'attack' ? [a.pose] : [a.pose, a.from]) { swapSides(q); q.w = Math.PI * 2 - q.w; q.lean = -q.lean; q.head = -q.head; }
    a.feet.reverse();
    for (const foot of a.feet) foot.x = -foot.x;
    a.walk.n += 1;
    a.walk.dir.x = -a.walk.dir.x;
    a.hang.x = -a.hang.x;
    a.hang.v = -a.hang.v;
  }
  a.look = a.turn * f.facing > -0.55 ? f.facing * side : 1;
}
