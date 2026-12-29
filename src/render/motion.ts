import { timing } from '../sim/fighter';
import { ATTACKS, FEEL, KINDS, RULES } from '../sim/tuning';
import type { Fighter, World } from '../sim/types';
import { joltDecay, plant, stepUp, swapSides, type Jolt } from './body';
import { clipOf, ease, FEET, phaseOf, poseAt } from './clips';
import { swayed, type Hang } from './cloth';
import { blend, lerp, p, poseFor, type Extra, type Pose } from './pose';
import { paceOf, scaleOf, strideOf } from './stance';
import { drag, footwork, placeFeet, still, strideTo, type Foot, type Walk } from './steps';

/** Cómo se mueve el héroe: como hasta ahora, o con poses intermedias, peso y pasos de verdad. */
export type Motion = 'antes' | 'ahora';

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
  feet: [Foot, Foot];
  walk: Walk; walking: boolean;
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
    act: '', t: 0, from: pose, phase: 0, feet: [still(), still()], walk: { n: 0, from: 0, dir: { x: 1, z: 0 } }, walking: false,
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
  const now = motion === 'ahora' && f.kind === 'hero';
  const { pose, rate } = now ? heroPose(a, w, f, time, extra) : poseFor(w, f, time, extra);
  if (frozen && !contact) {
    if (a.jolt) a.pose = keepFeet(blend(a.pose, pose, FEEL.creep), a.pose, now);
    if (a.jolt && now && f.lift < 1 && f.state !== 'down') withinReach(a.pose, false);
    return null;
  }
  if (a.jolt && !contact) a.jolt = joltDecay(a.jolt);
  const brisk = contact && a.jolt ? Math.max(rate, FEEL.snap) : rate;
  if (now) return { landed: renew(a, w, f, pose, brisk) };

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

function heroPose(a: Anim, w: World, f: Fighter, time: number, extra: Extra): { pose: Pose; rate: number } {
  const act = `${f.state} ${f.attack ?? ''} ${f.swing}`;
  if (act !== a.act || f.t < a.t) { a.act = act; a.from = { ...a.pose }; a.phase = 0; }
  a.t = f.t;
  if (f.state === 'attack' && f.attack && !extra.stopped) {
    const clip = clipOf(f.attack, f.swing, a.from);
    if (clip) {
      const { windup, active, total } = timing(w, f, f.attack);
      const phase = phaseOf(f.t, windup, active, total);
      // Si ya ha pedido el siguiente golpe, no vuelve a la guardia: se queda armado donde está.
      const again = phase > 2.3 && (w.buffer?.action === 'light' || w.buffer?.action === 'heavy');
      const pose = poseAt(clip, again ? 2.3 + (phase - 2.3) * 0.25 : phase, a.from);
      // Pegado a quien golpea, echa el cuerpo atrás: es el filo lo que llega, no el puño.
      if (extra.gap !== undefined) pose.hx -= Math.max(0, Math.min(24, FEEL.elbowRoom - extra.gap / scaleOf(f))) * near(phase);
      return { pose, rate: phase > 2 ? 0.6 : 1 };
    }
  }
  if (f.state === 'dodge') return rolling(f);
  const { pose, rate } = poseFor(w, f, time, extra);
  if (f.state === 'walk' && !f.exhausted) return { pose: gait(a, pose), rate: 0.5 };
  return { pose, rate };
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

/** El cuerpo al andar: los hombros van al revés que las piernas, y baja al cargar el peso en cada pie. */
function gait(a: Anim, from: Pose): Pose {
  const u = a.walk.n % 1;
  const side = Math.abs(a.walk.dir.x);
  const open = Math.max(-1, Math.min(1, (a.pose.f1x - a.pose.f2x) / 60)) * side;
  const long = lerp(0.6, 1, side);
  return {
    ...from, hip: 76 + Math.sin(Math.PI * Math.min(1, u * 1.08)) * 5.5 * long, hx: Math.sin(Math.PI * 2 * u) * 1.6, lean: lerp(0.06, 0.15, side),
    s1: 0.2 + open * 0.24, e1: 1.2 + open * 0.12, w: 2 + open * 0.1, s2: 0.2 - open * 0.7, e2: 0.95 - open * 0.45, tw: -open * 0.55, head: -0.02,
  };
}

function renew(a: Anim, w: World, f: Fighter, pose: Pose, rate: number): (0 | 1)[] {
  const s = scaleOf(f);
  turning(a, f);
  const dx = f.x - a.lastX;
  const [moved, depth] = [(dx * a.facing) / s, (f.z - a.lastZ) / s];
  [a.lastX, a.lastZ] = [f.x, f.z];
  const jumped = Math.abs(dx) > 24;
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
    const clip = f.state === 'attack' && f.attack && !a.stopped ? clipOf(f.attack, f.swing, a.from) : null;
    if ((f.state === 'walk' || f.state === 'sneak') && Math.hypot(dx, depth) > 0.2 && !jumped) {
      landed = strideTo(next, a.feet, a.walk, !a.walking, moved, depth, strideOf(f), Math.abs(f.walked) / paceOf(f));
      a.walking = true;
    } else {
      a.walking = false;
      if (clip) {
        const { windup, active, total } = timing(w, f, f.attack!);
        const phase = phaseOf(f.t, windup, active, total);
        const ahead = (ATTACKS[f.attack!].lunge * Math.max(0, Math.min(active, windup + active - f.t))) / s;
        landed = footwork(next, a.feet, clip.steps, a.phase, phase, ahead);
        a.phase = phase;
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
    for (const q of [a.pose, a.from]) { swapSides(q); q.w = Math.PI * 2 - q.w; q.lean = -q.lean; q.head = -q.head; }
    a.feet.reverse();
    for (const foot of a.feet) foot.x = -foot.x;
    a.walk.n += 1;
    a.walk.dir.x = -a.walk.dir.x;
    a.hang.x = -a.hang.x;
    a.hang.v = -a.hang.v;
  }
  a.look = a.turn * f.facing > -0.55 ? f.facing * side : 1;
}
