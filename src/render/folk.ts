import type { AttackId, Kind } from '../sim/types';
import { ACTS, k, REST, type Clip, type Key, type Step } from './clips';
import { TWIST } from './figure';
import { blend, mould, swings, type Pose } from './pose';
import { restOf } from './stance';

/**
 * Los golpes de los demás: cada uno arma a su manera, pero el contacto sale de la misma postura de siempre
 * (`swings`), a la altura de quien lo da. Así cambia cómo se mueve, no dónde pega.
 */
interface Blow {
  /** Lo primero que se le ve: de dónde saca el arma. */
  gather: Partial<Pose>;
  /** Armado. Es la postura que se lee de lejos. */
  armed: Partial<Pose>;
  /** Lo que aún aprieta mientras aguanta, sobre `armed`. */
  coil?: Partial<Pose>;
  /** Da como este otro golpe, en vez de como el suyo. */
  like?: AttackId;
  /** El giro del tronco al dar. */
  tw?: number;
  /** Por dónde sigue el cuerpo después de dar, sobre el contacto. */
  past?: Partial<Pose>;
  /** Cuánto de eso lleva ya hecho en el contacto: lo que dura un instante no puede bajar de golpe después. */
  part?: number;
  /** A mitad de rehacerse; sin ella, se queda donde lo ha dejado el golpe y vuelve. */
  settle?: Partial<Pose>;
  /** Cuánto se adelanta el pie, y si vuelve de un salto. */
  step?: number;
  quick?: true;
  /** Corre mientras da. */
  run?: true;
}

const BODY = ['hip', 'hx', 'lean', 'head', 'tw'] as const;
/** De armado a dar: primero el cuerpo, luego el brazo. */
function between(a: Pose, b: Pose, body: number, arm: number): Pose {
  const out = blend(a, b, arm);
  for (const c of BODY) out[c] = a[c] + (b[c] - a[c]) * body;
  return out;
}
const plus = (a: Pose, d: Partial<Pose>): Pose => { const out = { ...a }; for (const c of Object.keys(d) as (keyof Pose)[]) out[c] += d[c]!; return out; };

function clip(kind: Kind, id: AttackId, blow: Blow): Clip {
  const rest = restOf(kind);
  const { back, hit } = swings[blow.like ?? id];
  const at = (when: number, pose: Pose): Key => ({ at: when, pose });
  const own = (o: Partial<Pose>): Pose => mould(k(0, o).pose, rest);
  const armed = own(blow.armed);
  const cocked = plus(armed, { hx: -5, lean: -0.08, ...blow.coil });
  // Donde llegaba: a la vieja animación le faltaba un pelo para acabar el arco.
  const after = { hip: -4, hx: 7, lean: 0.12, tw: 0.35, ...blow.past };
  const share = (part: number): Partial<Pose> => Object.fromEntries(Object.entries(after).map(([c, v]) => [c, v * part]));
  const part = blow.part ?? 0;
  const land = plus(blend(mould(hit, rest), mould(back, rest), 0.036), share(part));
  land.tw = blow.tw ?? 0.45;
  land.hx -= land.tw * TWIST * Math.cos(land.lean);
  const past = plus(land, share(1 - part));
  const settle = blow.settle ? own(blow.settle) : blend(past, rest, 0.22);
  const front = Math.max(hit.f1x * 0.94, rest.f1x + 8) + (blow.step ?? 0);
  const rear = Math.min(rest.f2x - 6, -28);
  const [b1, b2] = blow.quick ? [2.02, 2.25] : [2.36, 2.62];
  const steps: Step[] = [
    { at: 0.08, by: 0.38, foot: 1, x: rear, high: 4 }, { at: 0.81, by: 1, foot: 0, x: front, high: 9 }, { at: 1.1, by: blow.quick ? 1.95 : 2.1, foot: 1, x: rear - 4, high: 3 },
    { at: b1, by: b1 + 0.24, foot: 0, x: 24, home: true }, { at: b2, by: b2 + 0.28, foot: 1, x: -26, home: true },
  ];
  return {
    keys: [
      at(0.16, own(blow.gather)), at(0.45, armed), at(0.84, cocked),
      at(0.905, between(cocked, land, 0.46, 0.13)), at(0.965, between(cocked, land, 0.82, 0.69)),
      at(1, land), at(1.8, past), at(2.3, settle), at(2.68, blend(settle, rest, 0.74)), REST,
    ],
    steps, ...(blow.run && { run: true as const }),
  };
}

// ——— Lo que hace cada golpe si nadie dice otra cosa ———

const CUT: Blow = {
  gather: { hip: 79, hx: -2, lean: 0.06, s1: 0.9, e1: 2.1, w: 3.0, s2: 0.6, e2: 1.6, tw: -0.2 },
  armed: { hip: 83, hx: -10, lean: -0.22, s1: 2.75, e1: 3.7, w: 4.35, s2: 0.9, e2: 1.6, tw: -0.7 },
};
const SWEEP: Blow = {
  gather: { hip: 74, hx: 1, lean: 0.34, s1: -0.4, e1: 0.2, w: -0.4, s2: 0.7, e2: 1.6, tw: 0.45 },
  armed: { hip: 71, hx: -2, lean: 0.42, s1: -0.75, e1: -0.15, w: -1.0, s2: 0.9, e2: 1.7, tw: 0.8 },
  coil: { lean: 0.05, hx: -4 }, tw: -0.35, past: { hip: 3, hx: 3, lean: -0.1, s1: 0.45, e1: 0.5, w: 0.7, tw: -0.45 },
};
const GREAT: Blow = {
  gather: { hip: 72, hx: -5, lean: 0.24, head: 0.06, s1: 0.1, e1: 1.1, w: 1.9, s2: 0.4, e2: 1.5, tw: -0.25 },
  armed: { hip: 85, hx: -13, lean: -0.36, head: 0.18, s1: 3.0, e1: 4.0, w: 4.8, s2: 2.75, e2: 3.6, tw: -0.75 },
  coil: { hip: 2, s1: 0.06, e1: 0.1, w: 0.18, tw: -0.2 }, tw: 0.3,
  past: { hip: -6, hx: 6, lean: 0.2, s1: -0.36, e1: -0.4, w: -0.55, s2: -0.35, e2: -0.35, tw: 0.5 },
};
const THRUST: Blow = {
  gather: { hip: 76, hx: -4, lean: 0.06, s1: -0.1, e1: 1.4, w: 1.9, s2: 0.6, e2: 1.7, tw: -0.3 },
  armed: { hip: 72, hx: -12, lean: -0.06, s1: -1.1, e1: 1.05, w: 1.53, s2: 1.2, e2: 1.65, tw: -0.8 },
  coil: { s1: -0.18, hx: -6 }, tw: 0.6, past: { hip: -3, hx: 7, lean: 0.08, s1: 0.1, tw: 0.4 },
};
const CAST: Blow = {
  gather: { hip: 74, hx: -2, lean: 0.32, head: 0.3, s1: 0.5, e1: 1.3, w: 2.9, s2: 0.6, e2: 1.4 },
  armed: { hip: 86, hx: -5, lean: -0.24, head: -0.18, s1: 2.6, e1: 2.95, w: 3.1, s2: 2.35, e2: 2.85, tw: -0.2 },
  coil: { hx: -2, lean: -0.08, s1: 0.12, s2: 0.12 }, tw: 0.3, past: { hip: -4, hx: 5, s1: -0.15, e1: -0.2, w: -0.15, s2: -0.1, e2: -0.15, tw: 0.2 }, step: -4,
};
const THROW: Blow = {
  gather: { hip: 76, hx: 2, lean: 0.24, s1: -0.3, e1: 0.8, w: 0.9, s2: 0.6, e2: 1.4, tw: 0.3 },
  armed: { hip: 78, hx: -10, lean: -0.2, s1: 2.5, e1: 3.6, w: 3.7, s2: 1.4, e2: 1.55, tw: -0.9 },
  tw: 0.6, past: { hx: 6, lean: 0.14, s1: -0.55, e1: -0.6, w: -0.7, s2: -0.3, tw: 0.4 },
};
const SHOOT: Blow = {
  gather: { hip: 74, hx: 0, lean: 0.08, head: 0.1, s1: 0.9, e1: 1.2, w: 1.4, s2: 0.6, e2: 1.9 },
  armed: { hip: 78, hx: -4, lean: -0.07, s1: 1.5, e1: 1.55, w: 1.57, s2: 0.2, e2: 2.2, tw: -0.35 },
  coil: { hip: -2, hx: -4, lean: -0.06, tw: -0.2 }, tw: -0.4, past: { hip: 1, hx: 2, lean: 0.03, s2: -0.35, e2: -0.4, tw: 0 }, step: -12,
};
const CHARGE: Blow = {
  gather: { hip: 72, hx: -4, lean: 0.24, s1: 0.2, e1: 1.1, w: 1.4, s2: 0.6, e2: 1.7 },
  armed: { hip: 61, hx: -17, lean: 0.55, head: -0.3, s1: -0.85, e1: -0.15, w: -0.5, s2: 0.4, e2: 1.2, tw: 0.3 },
  coil: { hip: -5, hx: -5, lean: 0.08 }, tw: 0.3, past: { hip: 2, hx: 0, lean: -0.05, tw: 0 }, run: true,
  settle: { hip: 68, hx: -9, lean: -0.12, head: 0.12, s1: 0.4, e1: 1.2, w: 1.5, s2: 0.8, e2: 1.4 },
};
const ORDER: Blow = {
  gather: { hip: 76, lean: 0.2, head: 0.1, s1: 0.5, e1: 1.4, w: 2.3, s2: 0.4, e2: 1.5 },
  armed: { hip: 83, hx: -3, lean: -0.16, head: -0.14, s1: 2.3, e1: 2.8, w: 3.0, s2: 0.9, e2: 1.9 },
  coil: { hip: 2, hx: -2, lean: -0.06, s1: 0.2 }, tw: 0, part: 0.5,
  past: { hip: -8, hx: 12, lean: 0.34, head: 0.16, s1: -1.15, e1: -1.42, w: -1.5, s2: -2.3, e2: -1.6, tw: 0.4 }, step: 6,
};
const CLAW: Blow = {
  gather: { hip: 78, hx: 2, lean: 0.24, head: -0.3, s1: 0.9, e1: 1.1, w: 1.2, s2: 0.2, e2: 0.3, tw: 0.2 },
  armed: { hip: 81, hx: -7, lean: -0.12, head: 0.3, s1: 2.6, e1: 2.75, w: 2.9, s2: 0.3, e2: 0.3, tw: -0.6 },
  past: { hip: -5, hx: 9, lean: 0.26, head: 0.3, s1: -0.7, e1: -0.95, w: -0.9, s2: 0.9, e2: 0.5, tw: 0.4 },
};

const PLAIN: Partial<Record<AttackId, Blow>> = {
  slash: CUT, cut: CUT, sweep: SWEEP, execute: GREAT, smash: GREAT, chop: GREAT, stab: THRUST, pierce: THRUST, burn: THRUST,
  shoot: SHOOT, throwKnife: THROW, serpents: CAST, bolt: CAST, eruption: CAST, charge: CHARGE, signal: ORDER, pound: GREAT, claw: CLAW,
};

// ——— Y lo que cada uno pone de lo suyo ———

/** Encima de lo que hay: solo se escribe lo que cambia. */
const own = (from: Blow, o: Partial<Blow>): Blow => ({ ...from, ...o, gather: { ...from.gather, ...o.gather }, armed: { ...from.armed, ...o.armed }, coil: { ...from.coil, ...o.coil }, past: { ...from.past, ...o.past } });

const FOLK: Partial<Record<Kind, Partial<Record<AttackId, Blow>>>> = {
  // Entra y sale: pincha de abajo y ya se está yendo.
  bandit: { stab: own(THRUST, { gather: { hip: 78, hx: 5, lean: 0.22, s1: 0.3, e1: 1.7, w: 1.6, s2: 0.2, e2: 1.1, tw: 0.35 }, armed: { hip: 71, lean: 0.04, s2: 1.35, e2: 1.7 }, quick: true, settle: { hip: 78, hx: -9, lean: -0.1, head: 0.1, s1: 0.1, e1: 1.5, w: 1.7, s2: 0.8, e2: 1.7 } }) },
  // El garrote sube desde el suelo y lo arrastra al caer.
  brute: { smash: own(GREAT, { gather: { hip: 68, hx: 6, lean: 0.46, s1: -0.55, e1: 0, w: 0.25, s2: 0.5, e2: 1.1, tw: 0.4 }, armed: { hip: 88, hx: -14, lean: -0.32, s1: 2.8, e1: 3.7, w: 4.5, s2: 1.0, e2: 1.7 }, past: { hip: -9, hx: 9, lean: 0.3 } }) },
  // Hacia arriba: que lluevan.
  archer: { shoot: SHOOT, signal: own(SHOOT, { gather: { hip: 72, lean: 0.12, s1: 1.2, e1: 1.5, w: 1.6 }, armed: { hip: 76, hx: -6, lean: -0.26, head: -0.2, s1: 2.45, e1: 2.5, w: 2.55, s2: 1.0, e2: 2.6, tw: -0.3 }, past: { hip: 1, hx: 2, lean: 0.03, s2: -0.9, e2: -1.2, tw: 0 } }) },
  // El puñal en alto, con las dos manos: no ataca, sacrifica.
  cultist: { stab: own(THRUST, { gather: { hip: 72, hx: 0, lean: 0.3, head: 0.3, s1: 0.8, e1: 2.5, w: 2.5, s2: 0.9, e2: 2.4, tw: 0 }, armed: { hip: 84, hx: -8, lean: -0.24, head: -0.2, s1: 2.65, e1: 3.35, w: 2.7, s2: 2.4, e2: 3.1, tw: -0.2 }, coil: { s1: 0.15, hx: -4 }, past: { hip: -9, hx: 6, lean: 0.24, head: 0.2, s1: -0.4, e1: -0.35, w: -0.3 } }) },
  undead: { claw: CLAW },
  // Apunta con la otra mano y se tira a fondo.
  hunter: { pierce: own(THRUST, { gather: { hip: 72, hx: 3, lean: 0.24, s1: 0.2, e1: 1.5, w: 1.7, s2: 0.9, e2: 1.4, tw: 0.2 }, armed: { hip: 66, hx: -15, lean: 0.06, s1: -1.2, e1: 1.0, w: 1.5, s2: 1.45, e2: 1.55, tw: -1 }, past: { hip: -7, hx: 9, lean: 0.12, s1: 0.1, tw: 0.4 }, step: 4 }) },
  // Del hombro, con todo el cuerpo detrás.
  clansman: { chop: own(GREAT, { gather: { hip: 77, hx: 2, lean: 0.12, s1: 0.6, e1: 2.6, w: 4.0, s2: 0.8, e2: 1.9, tw: 0.35 }, armed: { hip: 83, hx: -12, lean: -0.26, s1: 2.7, e1: 3.9, w: 4.9, s2: 2.4, e2: 3.5, tw: -0.95 }, past: { hip: -5, hx: 10, lean: 0.22, tw: 0.65 } }) },
  // La llama en alto, y te la mete en la cara.
  torcher: { burn: own(THRUST, { gather: { hip: 76, hx: 2, lean: 0.1, s1: 1.6, e1: 2.5, w: 2.8, s2: 0.6, e2: 1.2, tw: 0.2 }, armed: { hip: 78, hx: -9, lean: -0.12, s1: 1.7, e1: 3.1, w: 3.3, s2: -0.5, e2: 0.4, tw: -0.6 }, coil: { s1: 0.1, e1: 0.15, w: 0.2 }, past: { hx: 6, w: 0.35, e1: 0.2 } }) },
  // De escuela: tieso, medido, a dos manos.
  captain: { cut: own(CUT, { gather: { hip: 82, lean: 0, s1: 1.0, e1: 2.2, w: 3.1 }, armed: { hip: 86, hx: -9, lean: -0.24 } }) },
  // De taberna: el tajo viene de la cadera; el cuchillo, de detrás de la oreja.
  chief: {
    cut: own(CUT, { gather: { hip: 72, hx: 4, lean: 0.34, s1: -0.6, e1: 0.05, w: 0.1, s2: 0.9, e2: 1.7, tw: 0.5 }, armed: { hip: 80, hx: -11, s1: 2.6, e1: 3.7, w: 4.6, s2: -0.6, e2: 0.2, tw: -0.9 }, past: { hip: -7, hx: 11, lean: 0.24 } }),
    throwKnife: own(THROW, { armed: { hip: 76, lean: -0.26, s1: 2.7, e1: 3.9, w: 4.0 } }),
  },
  // Con el báculo: no se inclina ante nadie.
  priest: { stab: own(THRUST, { armed: { hip: 82, hx: -9, lean: -0.12, s1: -0.8, e1: 1.2, w: 1.55, s2: 0.6, e2: 1.6, tw: -0.5 }, past: { hip: -1, hx: 4, lean: 0.03 } }), serpents: own(CAST, { gather: { hip: 70, lean: 0.4 }, armed: { hip: 87, lean: -0.28 } }) },
  // Los brazos se le abren solos.
  sorcerer: {
    bolt: own(CAST, { gather: { hip: 80, lean: 0.1, head: 0.2, s1: 0.2, e1: 0.9, w: 3.0, s2: -0.5, e2: 0.1 }, armed: { hip: 84, lean: -0.12, s1: 1.9, e1: 2.7, w: 3.1, s2: -1.2, e2: -1.5, tw: -0.5 } }),
    eruption: own(CAST, { gather: { hip: 72, lean: 0.36, s1: 0.1, e1: 0.6, w: 2.9, s2: 0, e2: 0.5 }, past: { hip: -10, lean: 0.24, s1: -0.5, e1: -0.6, w: 0, s2: -0.5, e2: -0.6 } }),
  },
  warlock: {
    bolt: own(CAST, { gather: { hip: 74, lean: 0.36, head: -0.2, s1: 0.9, e1: 1.6, w: 3, s2: 0.1, e2: 1.6, tw: 0.3 }, armed: { hip: 78, hx: -8, lean: 0, head: -0.16, s1: 1.6, e1: 2.9, w: 3.1, s2: 1.5, e2: 1.8, tw: -0.7 } }),
    eruption: own(CAST, { past: { hip: -10, lean: 0.24, s1: -0.5, e1: -0.6, w: 0, s2: -0.5, e2: -0.6 } }),
    // Ya sin cabeza, a ciegas: los brazos por delante y el cuerpo que se va detrás de ellos.
    chop: { gather: { hip: 72, lean: 0.4, s1: 1.4, e1: 1.9, w: 2.3, s2: 1.2, e2: 1.3 }, armed: { hip: 84, hx: -10, lean: -0.24, s1: 2.7, e1: 3.6, w: 4.2, s2: 2.3, e2: 2.9, tw: -0.5 }, past: { hip: -12, hx: 13, lean: 0.34, s2: -0.5, e2: -0.4 }, settle: { hip: 62, hx: 10, lean: 0.8, s1: 0.6, e1: 0.7, w: 0.8, s2: 0.5, e2: 0.6 }, step: 7 },
    claw: { gather: { hip: 70, lean: 0.44, s1: 0.5, e1: 1.1, w: 1.3, s2: 1.7, e2: 1.9 }, armed: { hip: 77, hx: -11, lean: 0.04, s1: 2.1, e1: 3, w: 3.7, s2: 1.5, e2: 1.7, tw: -0.8 }, past: { hip: -8, hx: 10, lean: 0.26, s2: -0.4, e2: -0.6 }, step: 5 },
  },
  // Baja, de lado y larga.
  lieutenant: {
    cut: own(CUT, { gather: { hip: 72, hx: -2, lean: 0.24, s1: -0.9, e1: -0.2, w: -0.6, s2: 1.0, e2: 1.6, tw: 0.5 }, armed: { hip: 76, hx: -14, lean: -0.1, s1: 2.5, e1: 3.6, w: 4.5, s2: 1.4, e2: 1.5, tw: -1 }, past: { hip: -7, hx: 12, tw: 0.55 }, step: 5 }),
    execute: own(GREAT, { armed: { s2: 1.5, e2: 1.7 }, step: 4 }),
  },
  // Detrás del escudo hasta el último momento.
  knight: {
    pierce: own(THRUST, { gather: { hip: 78, hx: -3, lean: 0, s2: 0.6, e2: 1.6 }, armed: { hip: 75, hx: -12, lean: -0.1, s2: 0.8, e2: 1.6 }, past: { hip: -1, hx: 4, lean: 0.04 } }),
    execute: own(GREAT, { gather: { hip: 78, lean: 0.06, s1: 0.8, e1: 1.9, w: 2.9 }, armed: { hip: 87, s2: 0.9, e2: 1.7 }, past: { hip: -3, hx: 3, lean: 0.12 } }),
  },
  // Dos hachas: cuando una cae, la otra ya sube.
  warlord: {
    cut: own(CUT, { gather: { hip: 74, hx: 3, lean: 0.3, s1: 0.2, e1: 1.2, w: 1.6, s2: 0.8, e2: 1.5, tw: 0.5 }, armed: { hip: 80, hx: -10, lean: -0.18, s1: 2.75, e1: 3.7, w: 4.4, s2: -1.0, e2: -0.5, tw: -0.9 }, past: { hip: -5, hx: 9, s2: 1.6, e2: 1.2, tw: 0.5 } }),
    execute: own(GREAT, { gather: { hip: 66, lean: 0.44, s1: -0.6, e1: 0, w: 0, s2: -0.5, e2: 0.1, tw: 0 }, past: { hip: -8, hx: 8 } }),
    sweep: own(SWEEP, { armed: { s2: 1.6, e2: 2.4 }, past: { s2: -0.5 } }),
  },
  // Pesa él y pesa la espada: no hay prisa.
  general: {
    cut: own(CUT, { gather: { hip: 75, hx: -4, lean: 0.2, s1: 0.2, e1: 1.2, w: 2.0 }, armed: { hip: 82, hx: -13, lean: -0.3, s1: 2.9, e1: 3.9, w: 4.7 }, past: { hip: -7, hx: 9, lean: 0.2 } }),
    execute: own(GREAT, { past: { hip: -9, hx: 8, lean: 0.26 } }),
  },
  // Esgrima: el brazo de atrás hace de contrapeso.
  outlaw: {
    cut: own(CUT, { gather: { hip: 78, hx: -4, lean: 0, s1: 1.4, e1: 1.9, w: 2.4, s2: -0.8, e2: -1.4 }, armed: { hip: 80, hx: -12, lean: -0.18, s1: 2.2, e1: 3.4, w: 4.1, s2: -1.1, e2: -1.8, tw: -0.8 }, past: { hip: -3, hx: 7, lean: 0.06, s2: -0.4, e2: -0.9 }, quick: true }),
    execute: own(GREAT, { armed: { s2: -0.9, e2: -1.5 }, past: { hip: -4, lean: 0.14 } }),
    sweep: own(SWEEP, { armed: { s2: -0.8, e2: -1.5 } }),
    pierce: own(THRUST, { armed: { hip: 74, s1: -0.9, e1: 1.2, s2: -0.9, e2: -1.6, tw: -0.9 }, step: 4 }),
  },
  // Echa la barriga por delante, y el brazo detrás.
  overlord: {
    cut: own(CUT, { armed: { hip: 85, hx: -7, lean: -0.3, s1: 2.65, e1: 3.6, w: 4.2, s2: 0.9, e2: 1.6 }, past: { hip: -4, hx: 9, lean: 0.16 } }),
    execute: own(GREAT, { armed: { hip: 88, s2: 0.9, e2: 1.7 }, past: { hip: -4, hx: 4 } }),
  },
  // De cuna: la hoja recta y la espalda también.
  usurper: {
    cut: own(CUT, { gather: { hip: 82, lean: -0.04, s1: 0.8, e1: 1.6, w: 2.3 }, armed: { hip: 85, lean: -0.22, s1: 2.6, e1: 3.5, w: 4.1 }, past: { hip: -2, hx: 6, lean: 0.06 } }),
    pierce: own(THRUST, { gather: { hip: 80, lean: 0, s1: 0.3, e1: 1.3, w: 1.6 }, armed: { hip: 77, hx: -13, lean: -0.14, s1: -0.95, e1: 1.2, w: 1.55 }, past: { hip: -4, hx: 8, lean: 0.03 }, step: 4 }),
  },
  // Con los puños, y los dos a la vez.
  ape: {
    chop: own(GREAT, { gather: { hip: 72, hx: 4, lean: 0.44, s1: -0.5, e1: -0.2, w: 0, s2: 0.6, e2: 0.5, tw: 0.6 }, armed: { hip: 82, s1: 2.6, e1: 3.2, w: 3.2, s2: 0.4, e2: 0.5, tw: -1 }, coil: { s1: 0.1, e1: 0.1, w: 0.1 }, past: { hip: -4, s1: -0.5, e1: -0.5, w: -0.5, s2: -0.9, e2: -0.7, tw: 0.6 } }),
    smash: own(GREAT, { gather: { hip: 64, lean: 0.6, s1: -0.4, e1: -0.2, w: 0, s2: -0.3, e2: -0.1, tw: 0 }, armed: { hip: 90, lean: -0.4, s1: 2.9, e1: 3.3, w: 3.3, s2: 2.7, e2: 3.2, tw: 0 }, coil: { tw: 0, w: 0.1 }, tw: 0 }),
    // Se golpea el pecho antes de golpear el suelo.
    pound: own(GREAT, { like: 'smash', part: 0.55, gather: { hip: 86, hx: -2, lean: -0.24, head: -0.2, s1: 0.7, e1: 2.7, w: 2.7, s2: 0.5, e2: 2.5, tw: 0.3 }, armed: { hip: 90, lean: -0.36, s1: 2.8, e1: 3.2, w: 3.2, s2: 2.6, e2: 3.1, tw: 0 }, coil: { tw: 0, w: 0.1 }, tw: 0, past: { hip: -14, hx: 6, lean: 0.56, s1: -1.05, e1: -1.2, w: -1.2, s2: -0.9, e2: -1.1, tw: 0 } }),
    charge: own(CHARGE, { armed: { s1: 0.1, e1: -0.2, s2: 0.5, e2: 0.1 }, coil: { lean: 0.14 } }),
  },
};

/** Los que andan sobre dos piernas y no son ni el héroe ni los soldados. Las criaturas llevan su propio esqueleto. */
export const isFolk = (kind: Kind): boolean => FOLK[kind] !== undefined;

const made = new Map<string, Clip | null>();
const once = (key: string, make: () => Clip | null): Clip | null => { let c = made.get(key); if (c === undefined) made.set(key, c = make()); return c; };

/** El golpe de cualquiera de ellos. */
export const blowOf = (kind: Kind, id: AttackId): Clip | null =>
  once(`${kind} ${id}`, () => { const blow = isFolk(kind) ? FOLK[kind]![id] ?? PLAIN[id] : undefined; return blow ? clip(kind, id, blow) : null; });

/** Al simio, en el suelo, los brazos le quedan junto al cuerpo: son demasiado largos para quedar en alto. */
const tucked = (pose: Pose): Pose => (pose.rot < -0.9 ? { ...pose, s1: -0.3, e1: 0.1, s2: 0.5, e2: 0.2 } : pose);

/** Encajar, caer o morir, a la altura de cada uno: quien va encorvado cae encorvado. */
export const actOf = (kind: Kind, act: keyof typeof ACTS): Clip => (!isFolk(kind) ? ACTS[act] : once(`${kind}/${act}`, () => {
  const rest = restOf(kind);
  const from = ACTS[act];
  return { ...from, keys: from.keys.map((q) => (q === REST || (from.loose && q.pose.rot < -0.9 && kind !== 'ape') ? q : { at: q.at, pose: q.pose.rot < -0.9 ? tucked(q.pose) : mould(q.pose, rest, 0.4) })) };
})!);
