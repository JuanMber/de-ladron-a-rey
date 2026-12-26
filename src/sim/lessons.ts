import { KINDS, LEARNING } from './tuning';
import type { Fighter, Lesson, LessonId, World } from './types';
import { isFighting, isFree, setState, startAttack, timing } from './fighter';
import { join, walk } from './ai';

/**
 * La primera pelea enseña a pelear: un guardia hace de maestro y no aprieta hasta que cada cosa sale.
 * Aquí se decide qué toca, qué hace él mientras tanto y cuándo está aprendido; los textos van en `ui/hints.ts`.
 */

export const LESSONS: readonly LessonId[] = ['move', 'light', 'heavy', 'block', 'counter', 'dodge', 'roll', 'two'];

export const firstLesson = (): Lesson => ({ step: 'move', t: 0, done: 0, count: 0, mark: 0, misses: 0, stray: 0, lapses: 0 });

/** Aún está con el maestro: los golpes duelen poco y nadie cae. */
export const practising = (w: World): boolean => w.lesson !== null && w.lesson.step !== 'two' && w.phase === 'fight';

const teacher = (w: World): Fighter | undefined => w.foes.find((f) => f.encounter === w.encounter && isFighting(f));

/** El consejo está a la vista: andando, o ya con el maestro delante. */
export function showing(w: World): boolean {
  if (!w.lesson) return false;
  if (w.lesson.step === 'move') return w.phase === 'walk';
  const f = teacher(w);
  return w.phase === 'fight' && !!f && f.x > w.lockX + 24 && f.x < w.lockX + 936;
}

/** El maestro entra con más aguante, para que dé tiempo a practicar con él. */
export function enrol(f: Fighter): void { f.hp = f.maxHp *= LEARNING.grit; }

/** Acaban las prácticas: el guardia vuelve a ser uno más, con la parte de vida que le quedaba. */
function graduate(f: Fighter): void {
  const { hp } = KINDS[f.kind];
  f.hp = Math.max(1, (f.hp / f.maxHp) * hp);
  f.maxHp = hp;
  f.cooldown = 60;
  f.engaged = 0;
}

/** Entra el que faltaba, por el otro lado. */
function second(w: World): boolean {
  const late = w.level.encounters[w.encounter]?.foes[1];
  if (!late || (late.spare && w.setup.fewerFoes)) return false;
  const f = teacher(w);
  const left = !f || f.x >= w.hero.x;
  join(w, late.kind, left ? w.lockX - 60 : w.lockX + 1020, late.z);
  return true;
}

function finish(w: World): void {
  w.lesson = null;
  w.events.push({ type: 'schooled' });
}

/** Sin lecciones: lo que quede de la primera pelea sigue como una pelea cualquiera. */
export function skipLessons(w: World): void {
  if (!w.lesson) return;
  if (w.phase === 'fight' && w.lesson.step !== 'two') {
    const f = teacher(w);
    if (f) graduate(f);
    second(w);
  }
  finish(w);
}

function advance(w: World, l: Lesson): void {
  const next = LESSONS[LESSONS.indexOf(l.step) + 1];
  if (!next) { finish(w); return; }
  Object.assign(l, { step: next, t: 0, done: 0, count: 0, mark: next === 'counter' ? w.frame : 0, misses: 0, stray: 0 });
  if (next !== 'two') return;
  const f = teacher(w);
  if (f) graduate(f);
  w.hero.hp = w.hero.maxHp;
  if (!second(w)) finish(w);
}

/** ¿Ha salido? Mira lo que ha pasado en este fotograma. */
function passed(w: World, l: Lesson): boolean {
  const h = w.hero;
  const f = teacher(w);
  const landed = w.events.some((e) => e.type === 'hit' && e.id !== 0 && e.from === 0);
  switch (l.step) {
    case 'move': return h.walked > LEARNING.stroll;
    case 'light': return landed && h.attack === 'light' && ++l.count >= 2;
    case 'heavy': return landed && h.attack === 'heavy';
    case 'block': return w.events.some((e) => e.type === 'block' && e.id === 0);
    case 'counter':
      if (w.events.some((e) => e.type === 'block' && e.id === 0)) l.mark = w.frame;
      return landed && w.frame - l.mark < LEARNING.counter;
    case 'dodge': {
      if (w.events.some((e) => e.type === 'hit' && e.id === 0)) l.mark = 0;
      if (f?.state === 'attack' && f.attack && w.events.some((e) => e.type === 'dodge')) l.mark = 1;
      if (!l.mark || !f) return false;
      if (f.state !== 'attack' || !f.attack) return true;
      const { windup, active } = timing(w, f, f.attack);
      return f.t >= windup + active;
    }
    // Vale que corte; a la segunda, vale con que lo intente.
    case 'roll':
      if (w.events.some((e) => e.type === 'swing' && e.id === 0 && e.attack === 'roll')) l.count++;
      return (landed && h.attack === 'roll') || (l.count >= 2 && h.attack !== 'roll');
    case 'two': {
      const both = w.foes.filter((o) => o.encounter === w.encounter && isFighting(o) && o.x > w.lockX && o.x < w.lockX + 960);
      if (both.length < 2) return l.t > 240 && w.foes.filter((o) => o.encounter === w.encounter && isFighting(o)).length < 2;
      if (l.t > LEARNING.read && (both[0]!.x - h.x) * (both[1]!.x - h.x) > 0) l.count++;
      return l.count > 45;
    }
  }
}

/** Un fotograma de clase. */
export function teach(w: World): void {
  const l = w.lesson;
  if (!l || w.phase === 'dead') return;
  if (w.encounter > 0) { finish(w); return; }
  // Se ha quedado sin maestro antes de tiempo: se acabó la clase.
  if (practising(w) && !teacher(w)) { second(w); finish(w); return; }
  if (!showing(w)) { if (!l.done) return; } else l.t++;
  if (l.done) { if (++l.done > LEARNING.praise) advance(w, l); return; }
  if (w.events.some((e) => e.type === 'hit' && e.id === 0)) l.misses++;
  if (!passed(w, l)) {
    // Quien pelea a su manera no se queda atascado: se le deja pasar, y a la segunda se acaba la clase.
    if (l.step === 'move' || l.step === 'two' || w.hero.state === 'idle' || ++l.stray < LEARNING.patience) return;
    if (++l.lapses >= LEARNING.lapses) skipLessons(w);
    // Sin bloqueo no hay contraataque que enseñar.
    else { if (l.step === 'block') l.step = 'counter'; advance(w, l); }
    return;
  }
  w.events.push({ type: 'learnt', step: l.step });
  // Parado el golpe, el hueco para contestar es ahora.
  if (l.step === 'block') advance(w, l); else l.done = 1;
}

/** Lo que hace el maestro. Devuelve si esta vez manda la lección y no su cabeza. */
export function drill(w: World, f: Fighter, h: Fighter): boolean {
  const l = w.lesson;
  if (!l || !practising(w)) return false;
  const dx = h.x - f.x;
  const dz = h.z - f.z;
  const side = dx >= 0 ? 1 : -1;
  const strikes = l.step === 'dodge' ? 'smash' : 'slash';
  const active = l.step === 'block' || l.step === 'counter' || l.step === 'dodge';
  const ready = active && !l.done && l.t > LEARNING.read && f.cooldown <= 0 && !['down', 'dodge', 'stagger'].includes(h.state);
  if (!ready) {
    // Espera plantado, con el arma baja, a que te acerques.
    f.engaged = 0;
    if (Math.abs(dx) > 190) walk(f, dx - side * 150, 0, KINDS[f.kind].speed);
    else if (f.state === 'walk') setState(f, 'idle');
    return true;
  }
  f.engaged = 1;
  if (Math.abs(dx) <= 96 && Math.abs(dz) <= 10 && isFree(f)) startAttack(w, f, strikes);
  else walk(f, dx - side * 84, dz, KINDS[f.kind].speed);
  return true;
}
