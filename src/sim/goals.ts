import type { Fighter, GoalId, GoalState, World } from './types';
import { isGone } from './fighter';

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
export const isAsleep = (w: World, i = w.encounter): boolean => w.level.encounters[i]?.asleep !== undefined && marked(w, 'calma', i - 1);
/** Se empieza sin que te hayan visto. */
export const isSly = (w: World, i = w.encounter): boolean => w.level.encounters[i]?.stealth === true || isAsleep(w, i);

export const bearerOf = (w: World): Fighter | undefined => w.allies.find((f) => f.bearer && !isGone(f));
/** El estandarte ha llegado y está clavado. */
export const isPlanted = (w: World): boolean => w.level.escort !== undefined && w.encounter >= w.level.escort.until && !marked(w, 'caido');

/** Se oyó la pelea de antes, o ya se dejó atrás: el cofre lo tiene el jefe. */
export const isStashed = (w: World): boolean => {
  const spot = w.level.spots?.find((s) => s.id === 'paga');
  return spot !== undefined && !marked(w, 'paga') && (w.encounter > spot.of + 1 || w.encounter >= last(w) && w.phase !== 'walk' || w.encounter >= spot.of && !marked(w, 'calma', spot.of - 1));
};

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
      return { state: now === all ? 'done' : w.encounter >= last(w) ? 'lost' : 'open', count: [now, all] };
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
    case 'jefe': return w.encounter < last(w) ? null : { state: over(w) ? 'done' : 'open' };
  }
}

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
export type Feat = 'paga' | 'sigilo' | 'granero' | 'antorchas' | 'puerta' | 'estandarte';
export function featsOf(w: World): Feat[] {
  const done = goalsOf(w).filter((g) => g.state === 'done');
  const has = (id: GoalId): boolean => done.some((g) => g.id === id);
  // La paga cuenta si se robó del carro; lo que se defiende, si queda casi entero.
  return (['paga', 'sigilo', 'granero', 'antorchas', 'puerta', 'estandarte'] as const).filter((id) => has(id) && (id !== 'paga' || marked(w, 'paga')) && ((id !== 'granero' && id !== 'puerta') || w.ward!.hp >= w.ward!.maxHp * WHOLE));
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
