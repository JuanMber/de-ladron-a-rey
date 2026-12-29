import { ATTACKS, FEEL, KINDS, RULES, TELL } from '../sim/tuning';
import { canFinish } from '../sim/world';
import { timing } from '../sim/fighter';
import type { AttackId, Fighter, World } from '../sim/types';
import { isHeadless } from '../sim/severed';
import { paceOf, scaleOf, stanceOf, strideOf, type Stance } from './stance';
import { beatOf } from '../sim/patterns';

/**
 * Ángulos en radianes: 0 cuelga hacia abajo, positivo hacia donde mira, π arriba.
 * `s`/`e` son brazo y antebrazo (1: el del arma, 2: el otro); `w`, el arma.
 */
export interface Pose {
  hip: number; hx: number; lean: number; head: number;
  s1: number; e1: number; s2: number; e2: number; w: number;
  f1x: number; f1y: number; f2x: number; f2y: number;
  /** Cuánto cae cada pie hacia el fondo (negativo) o hacia quien mira. */
  f1z: number; f2z: number;
  /** Los hombros respecto a la cadera: positivo, el del arma se adelanta. */
  tw: number;
  /** Giro del cuerpo entero, para caídas. */
  rot: number; lift: number;
}

const base: Pose = {
  hip: 80, hx: 0, lean: 0.14, head: 0,
  s1: 0.35, e1: 1.45, s2: 0.55, e2: 1.9, w: 2.25,
  f1x: 24, f1y: 0, f2x: -26, f2y: 0, f1z: 0, f2z: 0, tw: 0, rot: 0, lift: 0,
};
export const p = (o: Partial<Pose>): Pose => ({ ...base, ...o });

interface Swing { back: Pose; hit: Pose }

const chop: Swing = {
  back: p({ hip: 82, hx: -8, lean: -0.16, s1: 2.7, e1: 3.7, w: 4.3, s2: 0.9, e2: 1.6 }),
  hit: p({ hip: 70, hx: 16, lean: 0.42, s1: 1.15, e1: 1.3, w: 1.15, s2: -0.7, e2: -0.1, f1x: 44, f2x: -34 }),
};
const rising: Swing = {
  back: p({ hip: 72, hx: 4, lean: 0.4, s1: -0.7, e1: -0.1, w: -0.9, s2: 0.8, e2: 1.7, f1x: 36 }),
  hit: p({ hip: 80, hx: 14, lean: 0.12, s1: 1.9, e1: 2.05, w: 2.1, s2: -0.8, e2: -0.3, f1x: 42, f2x: -30 }),
};
const thrust: Swing = {
  back: p({ hip: 74, hx: -12, lean: -0.05, s1: -1.1, e1: 1.1, w: 1.55, s2: 1.2, e2: 1.7, f2x: -34 }),
  hit: p({ hip: 66, hx: 24, lean: 0.5, s1: 1.5, e1: 1.56, w: 1.56, s2: -1.1, e2: -0.7, f1x: 56, f2x: -40 }),
};
const great: Swing = {
  back: p({ hip: 86, hx: -12, lean: -0.38, head: 0.2, s1: 3.0, e1: 4.0, w: 4.75, s2: 2.7, e2: 3.6, f1x: 14, f2x: -32 }),
  hit: p({ hip: 58, hx: 26, lean: 0.78, head: -0.35, s1: 0.95, e1: 1.0, w: 0.98, s2: 0.8, e2: 1.0, f1x: 62, f2x: -40 }),
};
const bow: Swing = {
  back: p({ hip: 78, hx: -4, lean: -0.06, s1: 1.5, e1: 1.55, w: 1.57, s2: 0.2, e2: 2.2, f2x: -34 }),
  hit: p({ hip: 78, hx: 0, lean: 0.02, s1: 1.5, e1: 1.55, w: 1.57, s2: -0.9, e2: -0.4, f2x: -34 }),
};
const cast: Swing = {
  back: p({ hip: 86, hx: -6, lean: -0.28, head: -0.2, s1: 2.7, e1: 3.0, w: 3.1, s2: 2.4, e2: 2.9, f1x: 16, f2x: -20 }),
  hit: p({ hip: 72, hx: 14, lean: 0.34, s1: 1.5, e1: 1.5, w: 1.7, s2: 1.3, e2: 1.4, f1x: 40, f2x: -32 }),
};
/** Desde el suelo hacia arriba, con el cuerpo detrás del filo. */
const roll: Swing = {
  back: p({ hip: 48, hx: -4, lean: 0.95, head: -0.55, s1: -1.3, e1: -0.7, w: -1.3, s2: 0.9, e2: 1.4, f1x: 40, f2x: -46 }),
  hit: p({ hip: 62, hx: 26, lean: 0.36, head: -0.1, s1: 1.75, e1: 1.9, w: 1.95, s2: -1.2, e2: -0.7, f1x: 60, f2x: -46 }),
};
/** De caída: todo el peso, hasta la rodilla. */
const leap: Swing = {
  back: p({ hip: 84, hx: -4, lean: -0.34, head: 0.25, s1: 3.1, e1: 4.0, w: 4.7, s2: 2.8, e2: 3.6, f1x: 30, f1y: 30, f2x: -24, f2y: 20 }),
  hit: p({ hip: 46, hx: 24, lean: 0.95, head: -0.5, s1: 0.8, e1: 0.85, w: 0.92, s2: 0.7, e2: 0.9, f1x: 58, f2x: -46 }),
};
const whirl: Swing = {
  back: p({ hip: 66, hx: -8, lean: 0.1, s1: -1.4, e1: -1.0, w: -1.35, s2: 1.0, e2: 1.7, f1x: 34, f2x: -38 }),
  hit: p({ hip: 66, hx: 0, lean: 0.12, s1: 1.52, e1: 1.56, w: 1.57, s2: -1.4, e2: -1.2, f1x: 28, f2x: -30 }),
};
const bellow: Swing = {
  back: p({ hip: 66, hx: -6, lean: 0.42, head: 0.4, s1: 0.5, e1: 1.6, w: 2.2, s2: 0.6, e2: 1.8, f1x: 34, f2x: -38 }),
  hit: p({ hip: 84, hx: 4, lean: -0.24, head: -0.22, s1: 3.0, e1: 3.1, w: 3.05, s2: -1.5, e2: -1.9, f1x: 36, f2x: -40 }),
};
export const swings: Record<AttackId, Swing> = {
  roll, leap, whirl, cry: bellow,
  claw: chop, pierce: thrust, shoot: bow, throwKnife: chop, serpents: cast, bolt: cast, eruption: cast,
  swoop: cast,
  // Las criaturas tienen su propio esqueleto: esto solo cubre el hueco.
  pounce: chop, rake: chop, hammer: chop, cuff: chop, ram: chop, tail: chop, fang: chop, drop: chop, sting: chop, silk: chop,
  bash: { back: p({ hip: 70, hx: -10, lean: -0.05, s1: -0.6, e1: 0.4, w: 1.0, s2: 1.0, e2: 2.2, f2x: -36 }), hit: p({ hip: 66, hx: 26, lean: 0.48, s1: -0.9, e1: 0.1, w: 0.6, s2: 1.5, e2: 1.6, f1x: 52, f2x: -42 }) },
  chop: great, bite: chop, burn: thrust, pound: cast, signal: { back: cast.back, hit: cast.back },
  charge: { back: p({ hip: 62, hx: -18, lean: 0.55, s1: -0.9, e1: -0.2, w: -0.6, s2: 0.4, e2: 1.2, f1x: 20, f2x: -44 }), hit: p({ hip: 62, hx: 24, lean: 0.95, head: -0.6, s1: 1.2, e1: 1.5, w: 1.5, s2: 1.0, e2: 1.8, f1x: 50, f2x: -50 }) },
  light: chop, heavy: great, slash: chop, stab: thrust, smash: great, cut: chop, sweep: rising, execute: great,
};
const lightVariants = [chop, rising, thrust] as const;

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function blend(a: Pose, b: Pose, t: number): Pose {
  const out = { ...a };
  for (const k of Object.keys(out) as (keyof Pose)[]) out[k] = lerp(a[k], b[k], t);
  return out;
}

const easeOut = (t: number): number => 1 - (1 - t) ** 3;

/** Un paso: el pie que apoya retrocede justo lo que avanza el cuerpo; el otro va por el aire a buscar el suelo. */
function stride(f: Fighter, from: Pose): Pose {
  const len = strideOf(f);
  const at = f.walked / paceOf(f);
  const u = at - Math.floor(at);
  const first = Math.floor(at) % 2 === 0;
  const air = u * u * (3 - 2 * u);
  const planted = len * (1 - 2 * u);
  const flying = len * (2 * air - 1);
  const lift = Math.sin(Math.PI * u);
  const s = Math.sin(((first ? planted : flying) / len) * Math.PI * 0.5);
  return {
    ...from,
    hip: from.hip - 3 + lift * 5,
    f1x: first ? planted : flying, f1y: first ? 0 : lift * 13,
    f2x: first ? flying : planted, f2y: first ? lift * 13 : 0,
    s2: 0.2 - s * 0.6, e2: 1.0 - s * 0.5,
    s1: from.s1 + s * 0.14,
  };
}

const down = p({ hip: 80, lean: -0.1, head: -0.2, s1: -0.6, e1: -0.2, w: -0.4, s2: 2.2, e2: 2.6, f1x: 16, f2x: -12, rot: -1.5, lift: 14 });
/** El simio cae con los brazos junto al cuerpo: son demasiado largos para quedar en alto. */
const sprawl: Pose = { ...down, s1: -0.3, e1: 0.1, s2: 0.5, e2: 0.2 };
/** El instante en que un golpe lo despega del suelo. */
const reel = p({ hip: 78, hx: -16, lean: -0.62, head: -0.5, s1: -0.9, e1: -0.2, w: -0.5, s2: 1.5, e2: 2.2, f1x: 34, f1y: 12, f2x: -22, rot: -0.22, lift: 5 });
const kneel = p({ hip: 42, hx: -4, lean: 0.42, head: 0.35, s1: 1.7, e1: 1.95, w: 0, s2: 1.5, e2: 1.9, f1x: 26, f2x: -42 });
const surrender = p({ hip: 42, hx: -4, lean: 0.05, head: 0.25, s1: 2.3, e1: 2.95, w: 0, s2: 2.1, e2: 2.8, f1x: 24, f2x: -44 });

/** Andar a su manera, desde su propia postura. */
function gait(f: Fighter, { rest, walk, bob = 1, roll = 0, limp }: Stance): Pose {
  const from = p({ ...rest, ...walk });
  const out = stride(f, from);
  const len = strideOf(f);
  const s = Math.sin((out.f1x / len) * Math.PI * 0.5);
  out.hip = from.hip + (out.hip - from.hip) * bob;
  out.hx += s * 4 * roll;
  out.lean += s * 0.07 * roll;
  if (limp) {
    // La de atrás no se levanta: se tira de ella, y el cuerpo se hunde al cargar encima.
    out.f2y = 0;
    out.f2x = -22 - s * len * 0.7;
    out.hip -= Math.max(0, -s) * 9;
    out.lean += Math.max(0, -s) * 0.14;
    out.s2 = from.s2 + s * 0.1;
    out.e2 = from.e2 + s * 0.16;
  }
  return out;
}

/** Cada cual pelea también a su altura: el golpe es el mismo, el cuerpo que lo da no. */
export function mould(pose: Pose, rest: Pose, k = 0.55): Pose {
  return { ...pose, hip: pose.hip + (rest.hip - base.hip) * k, lean: pose.lean + (rest.lean - base.lean) * k, head: pose.head + (rest.head - base.head) * k };
}

/** Lo que sabe el dibujo y no la simulación. */
export interface Extra {
  /** El golpe le ha rebotado: se tambalea con el arma en alto, no como quien recibe. */
  rebound?: boolean;
  /** Se lo han parado y sigue en pie: el arma no pasa de la guardia. */
  stopped?: boolean;
  /** A qué distancia tiene a quien golpea. */
  gap?: number;
}

const ARMS = ['s1', 'e1', 's2', 'e2', 'w', 'lean', 'hip', 'hx'] as const;
/** El golpe no se clava al llegar: el arma y el cuerpo siguen un poco por donde iban. */
function past({ back, hit }: Swing): Pose {
  const out = { ...hit };
  for (const k of ARMS) out[k] += (hit[k] - back[k]) * FEEL.follow * (k === 'hx' ? 0.4 : 1);
  return out;
}

/** Lo que se le ve venir antes de que alce el arma: quien va a por ti se encoge y la adelanta; quien espera la baja; a quien le queda un golpe se le doblan las piernas. */
export function intent(w: World, f: Fighter, pose: Pose): Pose {
  if (f.kind === 'hero' || f.ally || w.phase !== 'fight' || !f.aware || f.mood !== 'firm' && f.mood !== 'doubt') return pose;
  const { attacks, boss, keeps } = KINDS[f.kind];
  if (!boss && !KINDS[f.kind].beast && canFinish(w, f)) return droop(pose, TELL.spent);
  if (f.engaged > 0 && f.prey === 0) {
    const { back } = swings[attacks[0]!];
    const k = TELL.intent;
    return { ...pose, s1: lerp(pose.s1, back.s1, k), e1: lerp(pose.e1, back.e1, k), w: lerp(pose.w, back.w, k), s2: lerp(pose.s2, back.s2, k), e2: lerp(pose.e2, back.e2, k), hip: pose.hip - TELL.crouch, lean: pose.lean + TELL.lean, head: pose.head - TELL.lean };
  }
  if (boss || keeps !== undefined || f.shield > 0) return pose;
  const k = TELL.ease;
  return { ...pose, s1: lerp(pose.s1, 0.2, k), e1: lerp(pose.e1, 0.75, k), w: lerp(pose.w, 1.05, k), lean: pose.lean - 0.05, hip: pose.hip + 1.5 };
}
const droop = (pose: Pose, k: number): Pose => ({ ...pose, hip: pose.hip - 11 * k, lean: pose.lean + 0.34 * k, head: pose.head + 0.45 * k, s1: lerp(pose.s1, 0.1, k), e1: lerp(pose.e1, 0.3, k), w: lerp(pose.w, 0.5, k), s2: lerp(pose.s2, 0.9, k), e2: lerp(pose.e2, 2.1, k) });

/** Postura objetivo y cuánto se acerca a ella por fotograma. */
export function poseFor(w: World, f: Fighter, time: number, extra: Extra = {}): { pose: Pose; rate: number } {
  const breathe = Math.sin(time * 2.4 + f.id * 1.7) * 1.6;
  const stance = stanceOf(f);
  const rest = p(stance.rest);
  // Dormido en su puesto: doblado sobre las rodillas, y sube y baja despacio.
  if (f.dozes && !f.aware && f.state === 'idle') { const deep = Math.sin(time * 1.3 + f.id); return { pose: p({ hip: 46 + deep * 1.5, hx: -6, lean: 0.62 + deep * 0.03, head: 0.55, s1: 0.5, e1: 0.9, w: 0.5, s2: 0.6, e2: 1.1, f1x: 34, f2x: -24 }), rate: 0.2 }; }
  switch (f.state) {
    case 'attack': {
      const beat = beatOf(f);
      // Provoca: la espada baja y los brazos abiertos. Quien reza los levanta y se mece.
      // Quien provoca tras el escudo se encoge detrás.
      if (beat?.bait && f.shield > 0) return { pose: mould(p({ hip: 60, hx: 2, lean: 0.2, head: 0.1 + Math.sin(time * 6) * 0.03, s1: -0.5, e1: 0.5, w: 1.2, s2: 1.35, e2: 1.9, f1x: 34, f2x: -36 }), rest, 0.4), rate: 0.4 };
      if (beat?.bait) return { pose: p({ hip: 85, lean: -0.24, head: 0.12 + Math.sin(time * 5) * 0.05, s1: -0.75, e1: -0.5, w: -0.35, s2: 1.1, e2: 0.7 + Math.sin(time * 7) * 0.35, f1x: 26, f2x: -20 }), rate: 0.25 };
      if (beat?.chant && f.t < timing(w, f, f.attack!).windup - 14) return { pose: p({ hip: 78, lean: -0.2 + Math.sin(time * 4) * 0.07, head: -0.3, s1: 2.5, e1: 2.95, w: 3.1, s2: 2.4, e2: 2.95, f1x: 18, f2x: -20 }), rate: 0.2 };
      // Con el hacha en el aire, espera con la mano tendida.
      if (beat?.waits && f.t > timing(w, f, f.attack!).windup + 6) return { pose: p({ hip: 70, lean: 0.14, head: -0.12, s1: 1.4, e1: 1.6, w: 1.2, s2: -0.5, e2: 0.3, f1x: 40, f2x: -42 }), rate: 0.2 };
      const { windup, active, total } = timing(w, f, f.attack!);
      const raw = f.kind === 'hero' && f.attack === 'light' ? lightVariants[f.swing]! : swings[f.attack!];
      const s: Swing = { back: mould(raw.back, rest), hit: mould(raw.hit, rest) };
      // Pegado a quien golpea, echa el cuerpo atrás: es el filo lo que llega, no el puño.
      if (extra.gap !== undefined) s.hit.hx -= Math.max(0, Math.min(24, FEEL.elbowRoom - extra.gap / scaleOf(f)));
      // Empieza a descargar un poco antes: la pausa del impacto pilla el arma ya encima. Lo que se dispara sale en el momento.
      const lead = ATTACKS[f.attack!].ranged ? 0 : f.kind !== 'hero' ? FEEL.lead.foe : f.attack === 'leap' ? 4 : f.attack === 'roll' ? 2 : FEEL.lead.hero;
      if (f.t >= windup - lead && f.t < windup) return { pose: s.hit, rate: 0.62 };
      // En el aire el cuerpo ya va por encima de la cabeza del otro: se recoge y se abre al caer.
      if (f.attack === 'leap' && f.t < windup) return { pose: f.t < 4 ? p({ hip: 50, lean: 0.5, s1: 1.6, e1: 2.6, w: 3.2 }) : s.back, rate: 0.42 };
      if (f.t < windup) {
        const k = f.t / windup;
        if (f.kind !== 'hero') s.back = blend(rest, s.back, ATTACKS[f.attack!].topples ? TELL.overRed : TELL.over);
        // Carga rápido y luego aguanta: ese instante quieto es el que se lee.
        return { pose: blend(rest, blend(s.back, p({ ...s.back, hx: s.back.hx - 5, lean: s.back.lean - 0.08 }), k), easeOut(Math.min(1, k * 1.7))), rate: 0.6 };
      }
      if (extra.stopped) { const held = blend(s.hit, s.back, 0.55); s.hit = { ...held, f1x: s.hit.f1x, f2x: s.hit.f2x, hx: s.hit.hx - 10, lean: held.lean - 0.06 }; }
      if (f.t === windup) return { pose: s.hit, rate: 0.75 };
      const over = extra.stopped ? s.hit : past(s);
      if (f.t < windup + active) return { pose: over, rate: 0.5 };
      const r = (f.t - windup - active) / (total - windup - active);
      const back = Math.max(0, (r - 0.3) / 0.7);
      return { pose: blend(over, rest, back * back * (3 - 2 * back)), rate: 0.45 };
    }
    case 'walk': {
      if (f.mood === 'flee') return { pose: stride(f, p({ lean: 0.5, head: -0.3, s1: -0.6, e1: 0.4, w: -0.9 })), rate: 0.6 };
      if (f.exhausted) return { pose: stride(f, p({ hip: 72, lean: 0.5, head: 0.3, s1: 0.1, e1: 0.3, w: 0.5 })), rate: 0.35 };
      if (f.mood === 'doubt') return { pose: stride(f, p({ lean: -0.12, s1: 0.8, e1: 1.7, w: 1.9 })), rate: 0.4 };
      return { pose: intent(w, f, gait(f, stance)), rate: stance.limp || stance.roll ? 0.4 : 0.55 };
    }
    case 'sneak': {
      const low = p({ hip: 54, lean: 0.72, head: -0.5, s1: -0.3, e1: 0.9, w: 1.3, s2: 0.7, e2: 1.5 });
      return { pose: stride(f, low), rate: 0.35 };
    }
    case 'drink': {
      const up = f.t > 8 && f.t < RULES.drinkFrames - 8;
      return { pose: up ? p({ hip: 80, lean: -0.2, head: -0.4, s1: 1.7, e1: 3.0, w: 0, s2: 0.2, e2: 0.4 }) : base, rate: 0.25 };
    }
    case 'use': {
      if (f.t < 8 || f.t > RULES.useFrames - 8) return { pose: rest, rate: 0.25 };
      const done = f.t >= RULES.useAt;
      switch (w.using) {
        // A la hoja: el frasco la recorre de la guarda a la punta.
        case 'veneno': return { pose: p({ hip: 78, lean: 0.18, head: 0.3, s1: 0.7, e1: 1.5, w: 1.75, s2: 1.0 + (f.t / RULES.useFrames) * 0.5, e2: 1.7 }), rate: 0.3 };
        // Un puñado al aire, de abajo arriba.
        case 'loto': return { pose: done ? p({ hip: 72, hx: 16, lean: 0.36, s1: 1.7, e1: 1.75, s2: -0.7, e2: -0.2, f1x: 44, f2x: -34 }) : p({ hip: 74, hx: -8, lean: 0, s1: -0.7, e1: 0.4, s2: 1.1, e2: 1.6 }), rate: 0.34 };
        case 'set': case 'fuego': return { pose: done ? p({ hip: 84, lean: -0.26, head: -0.35, s1: 2.6, e1: 2.9, s2: 2.3, e2: 2.8, f1x: 34, f2x: -36 }) : p({ hip: 74, lean: 0.24, head: 0.25, s1: 0.8, e1: 1.75, s2: 0.95, e2: 1.8 }), rate: 0.3 };
        default: return { pose: p({ hip: 80, lean: -0.2, head: -0.4, s1: 1.7, e1: 3.0, w: 0, s2: 0.2, e2: 0.4 }), rate: 0.25 };
      }
    }
    case 'block': {
      const shove = Math.max(0, 1 - f.t / 10);
      return { pose: mould(p({ hip: 72, hx: -6 - shove * 10, lean: -0.08 - shove * 0.15, s1: 1.1, e1: 2.3, w: 2.75, s2: 1.4, e2: 2.3, f1x: 26, f2x: -34 }), rest, 0.4), rate: 0.6 };
    }
    case 'dodge': {
      const k = f.t / RULES.dodgeFrames;
      const back = f.vx * f.facing < 0;
      const low = p({ hip: 50, lean: back ? -0.35 : 1.0, head: back ? 0.3 : -0.6, s1: back ? 0.9 : -0.8, e1: 1.2, w: back ? 1.8 : -1.2, s2: 0.9, e2: 1.2, f1x: 44, f2x: -48 });
      return { pose: k < 0.65 ? low : blend(low, base, (k - 0.65) / 0.35), rate: 0.5 };
    }
    case 'stagger': {
      if (extra.rebound) {
        const k = Math.min(1, f.t / Math.max(1, f.duration));
        const off = p({ hip: 76, hx: -12, lean: -0.24, head: 0.05, s1: 2.0, e1: 2.9, w: 3.5, s2: 0.9, e2: 1.7, f1x: 30, f2x: -36 });
        return { pose: blend(off, rest, Math.max(0, (k - 0.35) / 0.65)), rate: 0.5 };
      }
      const k = Math.min(1, f.t / Math.max(1, f.duration));
      const hurt = p({ hip: 74, hx: -14, lean: -0.5, head: -0.45, s1: -0.6, e1: 0.2, w: -0.2, s2: 1.1, e2: 1.9, f1x: 30, f2x: -34 });
      return { pose: blend(mould(hurt, rest, 0.4), rest, Math.max(0, (k - 0.55) / 0.45)), rate: 0.55 };
    }
    case 'down': {
      const left = f.duration - f.t;
      if (left < 18) return { pose: blend(p({ hip: 44, lean: 0.7, head: 0.2, f1x: 26, f2x: -36 }), rest, 1 - left / 18), rate: 0.25 };
      // Primero lo levanta el golpe; luego cae.
      if (f.t < 7) return { pose: reel, rate: 0.6 };
      return { pose: f.kind === 'ape' ? sprawl : down, rate: Math.min(0.3, 0.1 + (f.t - 7) * 0.025) };
    }
    // De cara al carro o al fuego, con las dos manos dentro.
    case 'toil': {
      const work = Math.sin(f.t * 0.32) * 0.22;
      return { pose: p({ hip: 66, hx: 10, lean: 0.5, head: 0.15, s1: 0.9 + work, e1: 1.5 - work, w: 1.6, s2: 1.1 - work, e2: 1.6 + work, f1x: 30, f2x: -30 }), rate: 0.35 };
    }
    case 'reach':
      return { pose: p({ hip: 72, hx: 16, lean: 0.42, s1: -0.8, e1: 0.2, w: -0.6, s2: 1.5, e2: 1.55, f1x: 46 }), rate: 0.45 };
    case 'grab':
      return { pose: p({ hip: 76, hx: 6, lean: 0.12, s1: -0.9, e1: 0.6, w: 1.2, s2: 1.55, e2: 1.75, f1x: 32, f2x: -32 }), rate: 0.4 };
    case 'finish': {
      if (f.t < RULES.finishImpact - 2) return { pose: p({ hip: 84, hx: -12, lean: -0.28, s1: -1.5, e1: 0.6, w: 1.4, s2: 1.55, e2: 1.7, f2x: -38 }), rate: 0.22 };
      if (f.t < RULES.finishImpact + 16) return { pose: p({ hip: 64, hx: 20, lean: 0.55, s1: 1.35, e1: 1.5, w: 1.5, s2: 1.3, e2: 2.0, f1x: 48, f2x: -44 }), rate: 0.8 };
      return { pose: base, rate: 0.12 };
    }
    case 'held': {
      const kick = Math.sin(time * 18) * 6;
      return { pose: p({ hip: 88, lean: -0.22, head: -0.45, s1: 1.4, e1: 2.7, w: 0.4, s2: 1.6, e2: 2.7, f1x: 10 + kick, f1y: 8, f2x: -14 - kick, f2y: 5 }), rate: 0.4 };
    }
    case 'finished': case 'dead':
      if (f.t < 5) return { pose: reel, rate: 0.35 };
      return { pose: f.kind === 'ape' ? sprawl : down, rate: Math.min(0.28, 0.05 + (f.t - 5) * 0.014) };
    case 'out': return { pose: f.kind === 'ape' ? sprawl : down, rate: 0.13 };
    case 'kneel':
      // Busca su cabeza por el suelo.
      if (isHeadless(f)) return { pose: { ...kneel, lean: 0.85, w: 1.45, s1: 0.75 + Math.sin(time * 2.6) * 0.35, e1: 0.9, s2: 0.95 - Math.sin(time * 2.1) * 0.4, e2: 1 }, rate: 0.12 };
      return { pose: { ...kneel, lean: kneel.lean + breathe * 0.045, hip: kneel.hip + breathe, head: kneel.head + breathe * 0.04 }, rate: 0.12 };
    case 'mercy': {
      // Baja la espada y, con la otra mano, le señala el camino.
      const lowered = { hip: rest.hip + 4 + breathe * 0.6, hx: 0, lean: 0.02, head: 0.12, s1: 0.12, e1: 0.22, w: 0.3 };
      return { pose: f.t > 14 && f.t < 70 ? p({ ...lowered, s2: 1.25, e2: 1.5, f1x: 24, f2x: -26 }) : p({ ...lowered, s2: -0.1, e2: 0.2, f1x: 22, f2x: -24 }), rate: 0.13 };
    }
    case 'surrender': {
      // Jadea y le tiemblan los brazos: quieto del todo parecía de piedra.
      const shake = Math.sin(time * 17 + f.id) * 0.035;
      const pant = Math.sin(time * 4.2 + f.id);
      return { pose: { ...surrender, hip: surrender.hip + pant * 1.3, lean: surrender.lean + pant * 0.05, head: surrender.head - pant * 0.06, s1: surrender.s1 + shake + pant * 0.06, s2: surrender.s2 - shake + pant * 0.05 }, rate: 0.3 };
    }
    default:
      if (f.exhausted) return { pose: p({ hip: 70 + breathe * 2, lean: 0.55 + breathe * 0.02, head: 0.35, s1: 0.1, e1: 0.25, w: 0.35, s2: 0.3, e2: 0.5 }), rate: 0.2 };
      if (isHeadless(f)) {
        const feel = Math.sin(time * 3.1);
        return { pose: { ...rest, s1: rest.s1 + feel * 0.3, s2: rest.s2 - feel * 0.35, lean: rest.lean + Math.sin(time * 1.9) * 0.1 }, rate: 0.2 };
      }
      // Respira, y va cambiando el peso de una pierna a otra.
      const shift = Math.sin(time * 1.15 + f.id * 2.3);
      return { pose: intent(w, f, { ...rest, hip: rest.hip + breathe - Math.abs(shift) * 1.2, hx: rest.hx + shift * 2.6, lean: rest.lean + breathe * 0.008 - shift * 0.02, head: rest.head + shift * 0.03 - breathe * 0.006, s1: rest.s1 + breathe * 0.018, e1: rest.e1 + breathe * 0.026, e2: rest.e2 - breathe * 0.02, w: rest.w + breathe * 0.02 }), rate: 0.28 };
  }
}
