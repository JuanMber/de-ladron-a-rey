import type { Fighter, GoalId, GoalState, Spot, World } from './types';
import { isGone } from './fighter';
import { KINDS, RULES } from './tuning';

/**
 * Lo que se ha venido a hacer, además de quedar en pie. Cada incursión dice cuáles son sus objetivos en `levels.ts`; aquí se mira cómo van.
 * Lo que ya ha pasado se apunta en marcas, «qué@pelea»: caer borra las de la pelea que se repite, y huir guarda las de las anteriores.
 */

export interface GoalNow {
  id: GoalId;
  main: boolean;
  state: GoalState;
  /** Lo que le queda, de 0 a 1. */
  bar?: number;
  count?: readonly [now: number, all: number];
  /** Dónde está. */
  at?: { x: number; z: number };
  /** Se escapó la buena ocasión: aún se consigue, pero peleando. */
  late?: boolean;
}

export function mark(w: World, what: string, at = w.encounter): void {
  const m = `${what}@${at}`;
  if (!w.marks.includes(m)) w.marks.push(m);
}
export const marked = (w: World, what: string, at?: number): boolean => w.marks.some((m) => (at === undefined ? m.startsWith(`${what}@`) : m === `${what}@${at}`));
/** Lo apuntado en las peleas anteriores a `at`. */
export const marksBefore = (marks: readonly string[], at: number): string[] => marks.filter((m) => Number(m.split('@')[1]) < at);

/** Con el campamento sin avisar, los siguientes ni se han levantado. */
export const isAsleep = (w: World, i = w.encounter): boolean => {
  const e = w.level.encounters[i];
  return e?.asleep !== undefined && (e.dark ? isDark(w) : e.unless ? !marked(w, e.unless) : marked(w, 'calma', i - 1));
};
/** Ningún fuego de brujo encendido: nadie mira por ellos. */
export const isDark = (w: World): boolean => w.spots.every((s) => s.kind !== 'fire' || marked(w, s.id));
/** Se empieza sin que te hayan visto. */
export const isSly = (w: World, i = w.encounter): boolean => w.level.encounters[i]?.stealth === true || isAsleep(w, i);

/** Sin escudo ni armadura, hasta que se los pone. */
export const isBare = (w: World): boolean => w.setup.bare && !marked(w, 'arnes');

export const bearerOf = (w: World): Fighter | undefined => w.allies.find((f) => f.bearer && !isGone(f));
/** El estandarte ha llegado y está clavado. */
export const isPlanted = (w: World): boolean => w.level.escort !== undefined && w.encounter >= w.level.escort.until && !marked(w, 'caido');

/** Se oyó la pelea de antes, o ya se dejó atrás: el cofre lo tiene el jefe. */
export const isStashed = (w: World): boolean => {
  const spot = w.level.spots?.find((s) => s.id === 'paga');
  return spot !== undefined && !marked(w, 'paga') && (w.encounter > spot.of + 1 || w.encounter >= last(w) && w.phase !== 'walk' || w.encounter >= spot.of && !marked(w, 'calma', spot.of - 1));
};

/** Está de espaldas y lleva la bolsa que has venido a buscar. */
export const hasPurse = (w: World, f: Fighter): boolean =>
  KINDS[f.kind].boss === true && !f.aware && !marked(w, 'bolsa') && w.level.goals?.some((g) => g.id === 'bolsa') === true;

/** Cuántos han acabado en el río, y cuántos de los tuyos no se levantan. */
export const tally = (w: World, what: string): number => w.marks.filter((m) => m.startsWith(what)).length;
export const tossed = (w: World): number => tally(w, 'rio');
export const losses = (w: World): number => tally(w, 'baja');
/** Cuántos hay que tirar, y cuántas bajas se te perdonan: el rey manda a más gente. */
export const TOSS = 3;
export const spareMen = (l: World['level']): number => l.goals?.find((g) => g.id === 'hombres')?.spare ?? 2;

/** Las que abren las celdas, y con cuántas se ha hecho. */
export const hasKeys = (w: World): boolean => marked(w, 'llaves');
export const freed = (w: World): number => tally(w, 'celda');
/** Sin el Corazón, Yara no tiene de dónde sacar sus copias. */
export const isHeartless = (w: World): boolean => marked(w, 'corazon');

/** Hasta dónde se puede volver sobre los pasos. */
const behindYou = (w: World): number => {
  const e = w.level.encounters[w.phase === 'walk' ? w.encounter - 1 : w.encounter];
  return e ? Math.max(0, e.x - 960) : 0;
};
/** Queda alguno por hacer, y ya no hay vuelta atrás. */
const missed = (w: World, kind: Spot['kind']): boolean => w.spots.some((s) => s.kind === kind && !marked(w, s.id) && s.x < behindYou(w));

/** Los de esta clase, cuántos están hechos y si queda alguno al que aún se llegue: se pierden al empezar la pelea siguiente. */
function round(w: World, kind: Spot['kind']): Omit<GoalNow, 'id' | 'main'> {
  const all = w.spots.filter((s) => s.kind === kind);
  const now = all.filter((s) => marked(w, s.id)).length;
  const open = all.some((s) => !marked(w, s.id) && (s.when === 'fight' ? w.encounter <= s.of : w.encounter <= s.of || w.encounter === s.of + 1 && w.phase === 'walk'));
  return { state: now === all.length ? 'done' : open ? 'open' : 'lost', count: [now, all.length] };
}

const last = (w: World): number => w.level.encounters.length - 1;
const over = (w: World): boolean => w.phase === 'choice' || w.phase === 'end';

function look(w: World, id: GoalId): Omit<GoalNow, 'id' | 'main'> | null {
  const { ward, level } = w;
  switch (id) {
    case 'paga': {
      if (marked(w, 'paga')) return { state: 'done' };
      const spot = w.spots.find((s) => s.id === 'paga');
      const late = isStashed(w);
      return { state: over(w) ? 'done' : 'open', late, ...(spot && !late && { at: { x: spot.x, z: spot.z } }) };
    }
    case 'sacos': {
      const all = w.spots.filter((s) => s.gold).length;
      if (!all) return null;
      const now = w.spots.filter((s) => s.gold && marked(w, s.id)).length;
      return { state: now === all ? 'done' : w.encounter >= last(w) && w.phase !== 'walk' && w.phase !== 'prowl' ? 'lost' : 'open', count: [now, all] };
    }
    case 'sigilo': {
      const past = Math.min(w.encounter, last(w));
      const heard = marked(w, 'alarma', w.encounter) && w.encounter < last(w) || Array.from({ length: past }, (_, i) => i).some((i) => !marked(w, 'calma', i));
      return { state: heard ? 'lost' : w.encounter >= last(w) ? 'done' : 'open' };
    }
    case 'granero': case 'puerta': return ward && { state: ward.hp <= 0 ? 'lost' : over(w) ? 'done' : 'open', bar: ward.hp / ward.maxHp, at: ward };
    case 'antorchas': return { state: marked(w, 'paso') ? 'lost' : w.encounter >= level.road! ? 'done' : 'open' };
    case 'estandarte': {
      const f = bearerOf(w);
      return { state: marked(w, 'caido') ? 'lost' : isPlanted(w) ? 'done' : 'open', ...(f && { bar: f.hp / f.maxHp }), at: { x: level.escort!.x, z: 20 } };
    }
    // Se le quita por la espalda si no te espera o, al final, por las malas.
    case 'bolsa': return { state: marked(w, 'bolsa') || over(w) ? 'done' : 'open', late: marked(w, 'paso') || w.encounter >= last(w) && w.phase === 'fight' };
    case 'aviso': return { state: marked(w, 'paso') ? 'lost' : w.encounter >= last(w) ? 'done' : 'open' };
    case 'orilla': return { state: w.encounter >= last(w) && w.phase !== 'walk' ? 'done' : 'open', at: { x: level.encounters[last(w)]!.x - 460, z: 50 } };
    case 'cuerno': {
      const of = level.encounters.findIndex((e) => e.foes.some((s) => s.calls));
      return w.encounter < of ? null : { state: marked(w, 'cuerno') ? 'done' : tally(w, 'toque') >= RULES.hornCalls ? 'lost' : 'open', count: [tally(w, 'toque'), RULES.hornCalls] };
    }
    case 'rio': {
      const all = level.gaps!.at(-1)![1];
      const now = Math.min(TOSS, tossed(w));
      // Pasado el último boquete, ya no hay por dónde.
      return { state: now === TOSS ? 'done' : (level.encounters[w.encounter]?.x ?? Infinity) > all + 480 ? 'lost' : 'open', count: [now, TOSS] };
    }
    case 'hombres': {
      if (!w.setup.squad) return null;
      const gone = losses(w);
      return { state: gone > spareMen(level) ? 'lost' : over(w) ? 'done' : 'open', count: [gone, spareMen(level)] };
    }
    case 'rondas': return { state: w.encounter >= last(w) ? 'done' : 'open', count: [Math.min(w.encounter + 1, last(w) + 1), last(w) + 1] };
    case 'publico': return { state: marked(w, 'regalo3') ? 'done' : over(w) ? 'lost' : 'open', bar: w.crowd / 100 };
    case 'cautivo': {
      // Hasta que se rinde no hay nada que decidir.
      const of = level.encounters.findIndex((e) => e.foes.some((s) => s.captive));
      return w.encounter < of || (w.encounter === of && !marked(w, 'sangre') && !w.foes.some((f) => f.captive && f.state === 'surrender')) ? null : { state: marked(w, 'sangre') ? 'lost' : w.encounter >= last(w) && w.phase !== 'walk' ? 'done' : 'open' };
    }
    case 'salida': return { state: over(w) ? 'done' : 'open', late: w.encounter >= last(w) };
    case 'llaves': return { state: hasKeys(w) ? 'done' : w.encounter > lastKeys(w) ? 'lost' : 'open' };
    // Lo que abren las llaves no se cuenta hasta tenerlas, o hasta que ya no las tendrás.
    case 'cosas': {
      if (marked(w, 'cosas')) return { state: 'done' };
      const spot = w.spots.find((s) => s.kind === 'gear');
      if (!spot || (!hasKeys(w) && w.encounter <= lastKeys(w))) return null;
      return { state: !hasKeys(w) || missed(w, 'gear') ? 'lost' : 'open', at: spot };
    }
    case 'presos': {
      if (!hasKeys(w) && w.encounter <= lastKeys(w)) return null;
      const all = w.spots.filter((s) => s.kind === 'cell').length;
      const { riot } = level;
      return { state: freed(w) === all ? 'done' : !hasKeys(w) || w.encounter > riot!.at || w.encounter === riot!.at && w.phase !== 'walk' ? 'lost' : 'open', count: [freed(w), all] };
    }
    // Se le quita mientras sueña, se le arranca en plena pelea o se recoge al final.
    case 'corazon': return { state: isHeartless(w) || over(w) ? 'done' : 'open', late: w.encounter >= last(w) && w.phase === 'fight' };
    case 'fuegos': {
      const all = w.spots.filter((s) => s.kind === 'fire');
      const now = all.filter((s) => marked(w, s.id)).length;
      return { state: now === all.length ? 'done' : missed(w, 'fire') || w.encounter >= last(w) && w.phase !== 'walk' ? 'lost' : 'open', count: [now, all.length] };
    }
    case 'porton': {
      const of = level.encounters.findIndex((e) => e.foes.some((s) => s.kind === 'gate'));
      const gate = w.foes.find((f) => f.kind === 'gate');
      const at = { x: level.encounters[of]!.x + 330, z: 55 };
      return { state: w.encounter > of || gate?.state === 'dead' ? 'done' : 'open', bar: gate ? gate.hp / gate.maxHp : 1, at };
    }
    case 'catapultas': return round(w, 'engine');
    case 'muralla': return w.encounter < w.spots.find((s) => s.kind === 'stair')!.of ? null : { state: round(w, 'stair').state };
    case 'guardia': {
      const { relief } = level;
      return { state: w.encounter >= relief! && w.phase !== 'walk' ? 'done' : 'open', count: [Math.min(w.encounter, relief!), relief!] };
    }
    case 'puertas': return round(w, 'bar');
    case 'arnes': { const s = w.spots.find((o) => o.kind === 'armour')!; return w.encounter < s.of ? null : { state: marked(w, 'arnes') ? 'done' : over(w) ? 'lost' : 'open' }; }
    // Se vuelca en plena pelea o, muerto Tsotha, se apaga solo.
    case 'altar': { const s = w.spots.find((o) => o.kind === 'fire')!; return { state: marked(w, s.id) || over(w) ? 'done' : 'open', at: s }; }
    case 'fosa': { const s = w.spots.find((o) => o.kind === 'grave')!; return w.encounter < s.of || w.encounter === s.of && w.phase === 'walk' ? null : { state: round(w, 'grave').state }; }
    case 'sala': return { state: w.encounter >= last(w) && w.phase !== 'walk' ? 'done' : 'open', at: { x: level.encounters[last(w)]!.x, z: 50 } };
    case 'leales': return round(w, 'loyal');
    // Si nadie se rindió, al final no hay nada que contar.
    case 'clemencia': return marked(w, 'sangre') ? { state: 'lost' } : !over(w) ? { state: 'open' } : marked(w, 'perdonado') ? { state: 'done' } : null;
    // Hasta que se está delante no se sabe que hay nada que mirar.
    case 'rostro': return w.encounter < last(w) || w.phase === 'walk' ? null : { state: marked(w, 'espejo') ? 'done' : marked(w, 'mascara') || over(w) ? 'lost' : 'open' };
    case 'jefe': return w.encounter < last(w) ? null : { state: over(w) ? 'done' : 'open' };
  }
}

/** La última pelea en la que alguien lleva las llaves. */
const lastKeys = (w: World): number => w.level.encounters.reduce((n, e, i) => (e.foes.some((s) => s.keys) ? i : n), -1);

/** Cómo va cada objetivo ahora mismo. Los que aún no tocan no salen. */
export function goalsOf(w: World): GoalNow[] {
  return (w.level.goals ?? []).flatMap(({ id, main }) => { const now = look(w, id); return now ? [{ id, main: main === true, ...now }] : []; });
}

/** Avisa cuando un objetivo se cumple o se pierde. */
export function pursue(w: World): void {
  for (const g of goalsOf(w)) {
    const was = w.goals[g.id];
    const state = g.state === 'open' && g.late ? 'late' : g.state;
    w.goals[g.id] = state;
    if (was !== state && state !== 'open') w.events.push({ type: 'goal', goal: g.id, state });
  }
}

/** Lo que da para presumir, y para cobrar algo más. */
export type Feat = typeof FEAT_IDS[number];
const FEAT_IDS = ['paga', 'sigilo', 'granero', 'antorchas', 'puerta', 'estandarte', 'bolsa', 'aviso', 'cuerno', 'rio', 'hombres', 'publico', 'cautivo', 'presos', 'corazon', 'fuegos',
  'catapultas', 'muralla', 'puertas', 'arnes', 'altar', 'fosa', 'leales', 'clemencia', 'rostro'] as const;
export function featsOf(w: World): Feat[] {
  const done = goalsOf(w).filter((g) => g.state === 'done');
  const has = (id: GoalId): boolean => done.some((g) => g.id === id);
  // La paga, la bolsa, el Corazón y el altar cuentan si se fue a por ellos, no si cayeron al final; lo que se defiende, si queda casi entero.
  return FEAT_IDS.filter((id) => has(id) && ((id !== 'paga' && id !== 'bolsa' && id !== 'corazon' && id !== 'altar') || marked(w, id)) && ((id !== 'granero' && id !== 'puerta') || w.ward!.hp >= w.ward!.maxHp * WHOLE));
}
/** Desde qué parte de su vida se da por entero lo que se defiende. */
export const WHOLE = 0.7;

/** Alguien aguanta la línea junto al estandarte: los tuyos si se lo has mandado o, si ya no queda nadie, tú. */
export function holdsLine(w: World): boolean {
  if (!isPlanted(w) || w.hero.hp <= 0) return false;
  const near = (x: number): boolean => Math.abs(x - w.level.escort!.x) < LINE;
  const men = w.allies.filter((f) => !f.bearer && !isGone(f));
  return men.length ? w.order === 'hold' && near(w.rally) && men.some((f) => near(f.x)) : near(w.hero.x);
}
/** Hasta dónde del estandarte cuenta como estar en la línea. */
export const LINE = 240;
