import { ATTACKS, KINDS } from './tuning';
import type { Pattern } from './patterns';
import type { Fighter, Kind, World } from './types';
import { DEPTH, isFighting, isGone } from './fighter';
import { marked } from './goals';

/**
 * El truco de cada enemigo común. No pelean por series, como los jefes: pegan a su manera y, cada pocos golpes, sacan el suyo.
 * Uno por tipo, siempre el mismo y con su propia salida: quien lo ha visto dos veces ya sabe qué hacer.
 * Los de la etapa de ladrón. En la de mercenario se les suman los de `WAR`; en la de rey, los viejos conocidos traen los de `CROWN`.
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

/** La gente de armas de la etapa de mercenario. Aquí ya hay escudo, y alguno viene a quitártelo. */
export const WAR = {
  /** El lancero: se planta tras el escudo y a quien pica se la devuelve. El empellón lo abre. */
  soldier: { id: 'muralla', shout: '¡Escudo!', open: 78, riposte: { attack: 'stab' }, beats: [{ attack: 'pierce', hold: 60, feint: 66, bait: true }, { attack: 'pierce', hold: 6 }],
    tip: 'Cuando el lancero grita «¡Escudo!», no le pegues de frente: te devuelve el golpe. Ábrelo con un empellón, bloquear y golpe ligero, o espera a que saque la lanza y cúbrete' },
  /** El cimmerio: toma carrerilla y embiste. */
  clansman: { id: 'carga', shout: '¡Crom!', open: 88, blind: true, beats: [{ attack: 'charge', go: 'away', hold: 6 }],
    tip: 'Con «¡Crom!» el cimmerio embiste en línea recta y no tuerce. No lo pares ni corras delante de él: apártate hacia arriba o hacia abajo y pégale al pasar' },
  /** El mercenario: amaga, te aparta el escudo y entonces pega. */
  merc: { id: 'amago', shout: '¡Pica!', open: 70, beats: [{ attack: 'slash', feint: 24 }, { attack: 'bash', hold: 34 }, { attack: 'slash', hold: -4 }],
    tip: 'El mercenario amaga un tajo y te aparta la guardia de un empellón, con brillo rojo. Cubrirse no sirve: rueda cuando se te eche encima, o pégale tú durante el amago' },
  /** El lobo: salta de lejos. */
  wolf: { id: 'salto', shout: '', open: 60, beats: [{ attack: 'pounce' }],
    tip: 'El lobo se agacha y salta desde lejos. Páralo con el escudo o apártate hacia arriba o hacia abajo: al caer sin presa se queda vendido' },
  /** El incendiario: tira la antorcha donde estás, y el suelo arde para todos. */
  torcher: { id: 'antorcha', shout: '¡Al fuego!', open: 60, beats: [{ attack: 'throwKnife', hold: 8 }],
    tip: 'El incendiario tira la antorcha a tus pies, y el suelo arde un rato. El escudo no para el fuego: sal del cerco. A los suyos también los quema' },
} as const satisfies Partial<Record<Kind, Pattern>>;

/** En la etapa de rey, el truco de siempre con otro final: lo que aprendiste ya no basta. */
export const CROWN = {
  /** El guardia: tras los dos tajos, el tercero es rojo. */
  guard: { id: 'remate', shout: '¡Rematadlo!', open: 80, beats: [{ attack: 'slash' }, { attack: 'sweep', hold: 8 }, { attack: 'execute' }],
    tip: 'Los guardias de palacio ya no se quedan en dos: tras los dos tajos viene un golpe rojo. Cúbrete de los dos primeros y rueda en el tercero' },
  /** El bandido: va y vuelve. */
  bandit: { id: 'vaiven', shout: '¡Aquí… y aquí!', open: 70, beats: [{ attack: 'stab', go: 'past', hold: 20 }, { attack: 'stab', go: 'past', hold: 20 }],
    tip: 'Este te cruza dos veces: pincha por detrás, vuelve y pincha por el otro lado. Gírate con él las dos veces, sin bajar la guardia' },
  /** El arquero: tras el salto, dos flechas. */
  archer: { id: 'andanada', shout: '¡Otra más!', open: 60, beats: [{ attack: 'shoot', go: 'away', hold: -16 }, { attack: 'shoot', hold: -20 }],
    tip: 'Estos arqueros saltan atrás y tiran dos veces seguidas. No bajes la guardia tras la primera flecha: ve a por él después de la segunda' },
  /** El bruto a ciegas: el último mazazo lo da hacia atrás. */
  brute: { id: 'revuelta', shout: '¡RAAAH!', open: 120, blind: true, wild: true, beats: [{ attack: 'smash', hold: 4 }, { attack: 'smash', hold: -12 }, { attack: 'smash', hold: 6, turns: true }],
    tip: 'Este bruto da dos mazazos a ciegas y el tercero hacia atrás. Su espalda ya no es sitio seguro: rueda detrás en los primeros y vuelve a cruzarlo antes del último' },
} as const satisfies Partial<Record<Kind, Pattern>>;

/** El rezo del cultista: con un muerto caído en la sala, lo levanta si nadie le corta. */
export const PRAYER: Pattern = { id: 'rezo', shout: '¡Levantaos!', open: 96, beats: [{ attack: 'stab', hold: 118, chant: true }],
  tip: 'Cuando un cultista reza, vuelve a levantar a un muerto. Ve a por él antes que a por los demás: un golpe le corta el rezo y lo deja vendido' };

type Book = Partial<Record<Kind, Pattern>>;
const THIEF: Book = KNACKS;
const MERCENARY: Book = { ...KNACKS, ...WAR };
const KING: Book = { ...MERCENARY, ...CROWN };
/** El truco de cada uno en esta etapa. */
export const knackOf = (w: World, kind: Kind): Pattern | undefined => (w.setup.king ? KING : w.setup.veteran ? MERCENARY : THIEF)[kind];

export const ALL_KNACKS: readonly (readonly [Kind, Pattern])[] = [...[KNACKS, WAR, CROWN].flatMap((b) => Object.entries(b) as [Kind, Pattern][]), ['cultist', PRAYER]];

/** Desde dónde se empieza, si no es desde donde pega siempre. */
export const KNACK_FROM: Partial<Record<Kind, number>> = { bandit: 130, cultist: 160, clansman: 300, wolf: 230, torcher: 330 };

/** Al arquero se le saca de aquí adentro, y luego necesita un rato para otro salto. */
export const JUMPY = { within: 135, every: 210, room: 130 } as const;
/** Desde lo que te rodea al levantarse un muerto. */
const GRASP = 96;
/** Con quien reza a menos de esto, no reza: pelea. */
const PRAYS_FROM = 150;

/** Nunca en la primera pelea, que es la que enseña. Con compañeros en la pelea, los trucos te los guardan a ti. */
export const isCrafty = (w: World, f: Fighter): boolean =>
  !f.ally && !f.calls && (!w.setup.veteran || f.prey === 0) && !w.lesson && !(w.setup.novice && w.encounter === 0) && f.mood === 'firm' && w.tuning.tricks > 0 && knackOf(w, f.kind) !== undefined;

/** La gente de armas saca los trucos de uno en uno, y ninguno con un jefe delante: dos a la vez no hay quien los lea. */
const crowded = (w: World, f: Fighter): boolean =>
  w.setup.veteran && w.foes.some((o) => o !== f && (o.combo !== null || KINDS[o.kind].boss) && isFighting(o) && !isGone(o));

/** ¿Toca el truco en vez del golpe de siempre? Va por cuenta, no a suertes: así se aprende cuándo viene. */
export function dueKnack(w: World, f: Fighter): Pattern | null {
  if (!isCrafty(w, f) || f.kind === 'undead' || f.kind === 'archer' || crowded(w, f)) return null;
  // El bruto, con escudo, no lo necesita.
  if (f.kind === 'brute' && f.shield > 0) return null;
  // Y el lancero, sin él, no puede.
  if (f.kind === 'soldier' && f.shield <= 0) return null;
  // La gente de armas no espera: la mitad abre con el truco.
  const n = f.turn + (f.id % 2) * (w.setup.veteran ? 1 : 0.5);
  const { tricks } = w.tuning;
  return Math.floor((n + 1) * tricks) > Math.floor(n * tricks) ? knackOf(w, f.kind)! : null;
}

/** El muerto recién levantado, con alguien a mano. */
export const graspFor = (w: World, f: Fighter, h: Fighter): Pattern | null =>
  (f.kind === 'undead' && f.risen && f.state === 'idle' && f.t <= 1 && f.safe > 0 && isCrafty(w, f) && Math.abs(h.x - f.x) < GRASP && Math.abs(h.z - f.z) < 26 ? KNACKS.undead : null);

/** El arquero con alguien encima y sitio para saltar atrás. */
export function jumpFor(w: World, f: Fighter, h: Fighter): Pattern | null {
  if (f.kind !== 'archer' || !isCrafty(w, f) || crowded(w, f) || Math.abs(h.x - f.x) > JUMPY.within || Math.abs(h.z - f.z) > 30 || (f.since > 0 && w.frame - f.since < JUMPY.every)) return null;
  const to = f.x - (h.x >= f.x ? 1 : -1) * JUMPY.room;
  return to > w.lockX + 50 && to < w.lockX + 910 ? knackOf(w, 'archer')! : null;
}

/** En las tumbas de Shamu vuelve cualquiera de los suyos, mientras arda el altar. */
const fallen = (w: World): Fighter | undefined =>
  w.foes.find((o) => (o.kind === 'undead' || (w.setup.king && !marked(w, 'altar') && !KINDS[o.kind].boss && !KINDS[o.kind].still)) && o.state === 'dead' && !o.ally && o.t > 60 && o.x > w.lockX + 40 && o.x < w.lockX + 920);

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
  muralla: 'El lancero devuelve lo que le des de frente: empellón, o espera a la lanza',
  carga: 'El cimmerio embiste en línea recta: apártate arriba o abajo',
  amago: 'El mercenario amaga y te abre la guardia: rueda, no te cubras',
  salto: 'El lobo salta desde lejos: escudo, o apártate arriba o abajo',
  antorcha: 'El suelo arde donde cae la antorcha: sal del cerco',
  remate: 'El guardia encadena tres: cúbrete de dos y rueda en el tercero',
  vaiven: 'El bandido te cruza dos veces: gírate las dos',
  andanada: 'El arquero salta atrás y tira dos flechas: aguanta la guardia',
  revuelta: 'El tercer mazazo del bruto va hacia atrás: vuelve a cruzarlo',
  rezo: 'Un cultista reza y levanta a un muerto: dale antes de que acabe',
};
export const knackBrief = (kind: Kind, id: string): string => (knackTip(kind, id) ? BRIEF[id]! : '');

export const knackTip = (kind: Kind, id: string): string => ALL_KNACKS.find(([k, p]) => k === kind && p.id === id)?.[1].tip ?? '';
