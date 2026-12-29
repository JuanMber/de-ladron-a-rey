import { ATTACKS, KINDS } from './tuning';
import type { Pattern } from './patterns';
import type { Fighter, Kind, World } from './types';
import { DEPTH, isFighting, isGone } from './fighter';

/**
 * El truco de cada enemigo común. No pelean por series, como los jefes: pegan a su manera y, cada pocos golpes, sacan el suyo.
 * Uno por tipo, siempre el mismo y con su propia salida: quien lo ha visto dos veces ya sabe qué hacer.
 * De momento, los de la etapa de ladrón.
 */
export const KNACKS = {
  /** El guardia: detrás del primer tajo viene otro. */
  guard: { id: 'doble', shout: '¡Y otro!', open: 66, beats: [{ attack: 'slash' }, { attack: 'sweep', hold: 8 }],
    tip: 'Si el guardia grita «¡Y otro!», detrás del primer tajo viene un revés. No contestes tras parar el primero: aguanta los dos y pega entonces' },
  /** El bandido: te cruza y pincha por detrás. */
  bandit: { id: 'cruce', shout: '¡Por detrás!', open: 62, beats: [{ attack: 'stab', go: 'past', hold: 20 }],
    tip: 'El bandido te cruza corriendo y te pincha por la espalda. Gírate en cuanto lo veas pasar: cúbrete hacia su lado y se quedará vendido' },
  /** El bruto sin escudo: pega a ciegas, y a quien pille. */
  brute: { id: 'ciego', shout: '¡GRAAAH!', open: 120, blind: true, wild: true, beats: [{ attack: 'smash', hold: 4 }, { attack: 'smash', hold: -12 }, { attack: 'smash', hold: 6 }],
    tip: 'Con el escudo roto, el bruto da tres mazazos a ciegas y no se vuelve. Rueda a su espalda, o deja a los suyos delante: también les pega a ellos' },
  /** El arquero: si te arrimas, salta atrás y tira a bocajarro. */
  archer: { id: 'respingo', shout: '¡Quita de ahí!', open: 56, beats: [{ attack: 'shoot', go: 'away', hold: -16 }],
    tip: 'Si te arrimas al arquero, salta atrás y tira. Cúbrete al verlo saltar y corre a por él después. Contra la pared no puede saltar' },
  /** El cultista: corre a clavarte la daga, dos veces. */
  cultist: { id: 'fanatico', shout: '¡Por Set!', open: 64, beats: [{ attack: 'stab', hold: 20 }, { attack: 'stab', hold: 12 }],
    tip: 'Con «¡Por Set!» el cultista corre detrás de ti y apuñala dos veces. Retroceder no sirve: cúbrete de las dos, o apártate arriba o abajo' },
  /** El muerto: se levanta dando un zarpazo. */
  undead: { id: 'zarpazo', shout: '', open: 84, beats: [{ attack: 'claw', hold: -10 }],
    tip: 'El muerto que se levanta da un zarpazo a quien tenga encima. Túmbalo con un golpe pesado para que no vuelva, o da un paso atrás y espera a que falle' },
} as const satisfies Partial<Record<Kind, Pattern>>;

/** El rezo del cultista: con un muerto caído en la sala, lo levanta si nadie le corta. */
export const PRAYER: Pattern = { id: 'rezo', shout: '¡Levantaos!', open: 96, beats: [{ attack: 'stab', hold: 118, chant: true }],
  tip: 'Cuando un cultista reza, vuelve a levantar a un muerto. Ve a por él antes que a por los demás: un golpe le corta el rezo y lo deja vendido' };

const BOOK: Partial<Record<Kind, Pattern>> = KNACKS;

export const ALL_KNACKS: readonly (readonly [Kind, Pattern])[] = [...(Object.entries(BOOK) as [Kind, Pattern][]), ['cultist', PRAYER]];

/** Desde dónde se empieza, si no es desde donde pega siempre. */
export const KNACK_FROM: Partial<Record<Kind, number>> = { bandit: 130, cultist: 160 };

/** Al arquero se le saca de aquí adentro, y luego necesita un rato para otro salto. */
export const JUMPY = { within: 135, every: 210, room: 130 } as const;
/** Desde lo que te rodea al levantarse un muerto. */
const GRASP = 96;
/** Con quien reza a menos de esto, no reza: pelea. */
const PRAYS_FROM = 150;

/** De momento solo en la etapa de ladrón, y nunca en la primera pelea, que es la que enseña. */
export const isCrafty = (w: World, f: Fighter): boolean =>
  !f.ally && !f.calls && !w.setup.veteran && !w.lesson && !(w.setup.novice && w.encounter === 0) && f.mood === 'firm' && w.tuning.tricks > 0 && BOOK[f.kind] !== undefined;

/** ¿Toca el truco en vez del golpe de siempre? Va por cuenta, no a suertes: así se aprende cuándo viene. */
export function dueKnack(w: World, f: Fighter): Pattern | null {
  if (!isCrafty(w, f) || f.kind === 'undead' || f.kind === 'archer') return null;
  // El bruto, con escudo, no lo necesita.
  if (f.kind === 'brute' && f.shield > 0) return null;
  const n = f.turn + (f.id % 2) * 0.5;
  const { tricks } = w.tuning;
  return Math.floor((n + 1) * tricks) > Math.floor(n * tricks) ? BOOK[f.kind]! : null;
}

/** El muerto recién levantado, con alguien a mano. */
export const graspFor = (w: World, f: Fighter, h: Fighter): Pattern | null =>
  (f.kind === 'undead' && f.risen && f.state === 'idle' && f.t <= 1 && f.safe > 0 && isCrafty(w, f) && Math.abs(h.x - f.x) < GRASP && Math.abs(h.z - f.z) < 26 ? KNACKS.undead : null);

/** El arquero con alguien encima y sitio para saltar atrás. */
export function jumpFor(w: World, f: Fighter, h: Fighter): Pattern | null {
  if (f.kind !== 'archer' || !isCrafty(w, f) || Math.abs(h.x - f.x) > JUMPY.within || Math.abs(h.z - f.z) > 30 || (f.since > 0 && w.frame - f.since < JUMPY.every)) return null;
  const to = f.x - (h.x >= f.x ? 1 : -1) * JUMPY.room;
  return to > w.lockX + 50 && to < w.lockX + 910 ? KNACKS.archer : null;
}

const fallen = (w: World): Fighter | undefined =>
  w.foes.find((o) => o.kind === 'undead' && o.state === 'dead' && !o.ally && o.t > 60 && o.x > w.lockX + 40 && o.x < w.lockX + 920);

/** Un cultista con un muerto caído y nadie encima. Uno a la vez, y una vez cada uno. */
export function prayerFor(w: World, f: Fighter, h: Fighter): Pattern | null {
  if (f.kind !== 'cultist' || f.stage > 0 || !isCrafty(w, f) || f.sinceHit < 60 || Math.abs(h.x - f.x) < PRAYS_FROM) return null;
  // Con el sacerdote o con Yara delante, los muertos son cosa suya.
  if (w.foes.some((o) => (o.combo?.id === PRAYER.id || KINDS[o.kind].boss) && isFighting(o) && !isGone(o))) return null;
  return fallen(w) ? PRAYER : null;
}

/** El que ha de levantarse. */
export const toRaise = fallen;

/** A quién más alcanza quien pega a ciegas: a los suyos, si los tiene delante. */
export const wildTargets = (w: World, f: Fighter): Fighter[] =>
  (f.combo?.wild ? w.foes.filter((o) => o !== f && !isGone(o) && o.state !== 'surrender' && Math.abs(o.z - f.z) < Math.min(DEPTH, 40) && Math.abs(o.x - f.x) < ATTACKS.smash.reach + 10) : []);

/** Lo mismo en una línea, para leerlo peleando. */
const BRIEF: Readonly<Record<string, string>> = {
  doble: 'El guardia encadena dos: para los dos antes de contestar',
  cruce: 'El bandido te cruza y pincha por detrás: gírate con él',
  ciego: 'El bruto pega a ciegas, también a los suyos: rueda a su espalda',
  respingo: 'El arquero salta atrás y tira: cúbrete, y llévalo contra el borde',
  fanatico: 'El cultista corre y apuñala dos veces: cúbrete, no retrocedas',
  zarpazo: 'El muerto se levanta pegando: aléjate un paso, o túmbalo con un golpe pesado',
  rezo: 'Un cultista reza y levanta a un muerto: dale antes de que acabe',
};
export const knackBrief = (kind: Kind, id: string): string => (knackTip(kind, id) ? BRIEF[id]! : '');

export const knackTip = (kind: Kind, id: string): string => ALL_KNACKS.find(([k, p]) => k === kind && p.id === id)?.[1].tip ?? '';
