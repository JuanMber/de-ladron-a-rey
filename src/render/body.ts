import { FEEL, KINDS } from '../sim/tuning';
import type { Fighter, SimEvent } from '../sim/types';
import type { Pose } from './pose';

/**
 * Lo que el cuerpo hace por su cuenta, encima de la postura: encajar un golpe,
 * notar que se lo paran, pisar en firme y darse la vuelta. Solo adorno.
 */

/** Sacudón que recibe un cuerpo: hacia dónde lo empuja (1, hacia donde mira), cuánto le queda y por dónde le entró. */
export interface Jolt { k: number; push: 1 | -1; how: 'high' | 'rise' | 'fold' | 'guard' | 'stopped'; heavy: boolean }

/** Por dónde entra cada golpe: de arriba abajo, de abajo arriba o de punta. */
function entry(by: Fighter | undefined): Jolt['how'] {
  if (!by?.attack) return 'high';
  if (by.kind === 'hero' && by.attack === 'light') return (['high', 'rise', 'fold'] as const)[by.swing] ?? 'high';
  if (by.attack === 'roll' || by.attack === 'sweep') return 'rise';
  return ['stab', 'pierce', 'burn', 'bash', 'charge'].includes(by.attack) ? 'fold' : 'high';
}

/** Qué sacudones reparte un suceso: a quien lo recibe y, si se lo han parado, a quien lo daba. */
export function joltsOf(e: SimEvent, find: (id: number) => Fighter | undefined): [Fighter, Jolt][] {
  if (!['hit', 'block', 'clang', 'guardBreak', 'shieldBreak', 'finisher'].includes(e.type)) return [];
  const hit = e as Extract<SimEvent, { type: 'hit' | 'block' }>;
  const f = find(hit.id);
  if (!f) return [];
  const by = hit.from === undefined ? undefined : find(hit.from);
  const heavy = hit.heavy ?? (e.type === 'finisher' || e.type === 'guardBreak');
  const j = FEEL.jolt;
  if (e.type === 'finisher') return [[f, { k: j.finisher, push: 1, how: 'fold', heavy: true }]];
  const push = (hit.dir * f.facing > 0 ? 1 : -1) as 1 | -1;
  if (e.type === 'hit') return [[f, { k: heavy ? j.heavy : j.light, push, how: entry(by), heavy }]];
  const guard = e.type === 'clang' ? (heavy ? j.clangHeavy : j.clang) : heavy ? j.blockHeavy : j.block;
  const out: [Fighter, Jolt][] = [[f, { k: guard, push, how: 'guard', heavy }]];
  // Si la guardia aguanta, el golpe le vuelve por el brazo a quien lo dio.
  if (by && (e.type === 'block' || e.type === 'clang')) out.push([by, { k: j.stopped, push: -1, how: 'stopped', heavy }]);
  return out;
}

/** La postura con el sacudón puesto. */
export function shaken(p: Pose, j: Jolt | null, amount: number): Pose {
  const k = (j?.k ?? 0) * amount;
  if (!j || k < 0.02) return p;
  const q = j.push * k;
  switch (j.how) {
    // En la cara: el pecho cede y la cabeza se va detrás.
    case 'high': return { ...p, hx: p.hx + q * 7, lean: p.lean + q * 0.34, head: p.head + q * 0.5, hip: p.hip - k * 4, s2: p.s2 + k * 0.5, e2: p.e2 + k * 0.4, s1: p.s1 - k * 0.25 };
    // De abajo arriba: lo endereza y le levanta la barbilla.
    case 'rise': return { ...p, hx: p.hx + q * 5, lean: p.lean + q * 0.42, head: p.head + q * 0.7, hip: p.hip + k * 4, s2: p.s2 + k * 0.9, e2: p.e2 + k * 0.7, s1: p.s1 - k * 0.5 };
    // En la tripa: se dobla sobre el golpe.
    case 'fold': return { ...p, hx: p.hx + q * 13, lean: p.lean - q * 0.4, head: p.head - q * 0.35, hip: p.hip - k * 9, s2: p.s2 + k * 0.35, e2: p.e2 + k * 0.5, s1: p.s1 + k * 0.3 };
    // En la guardia: los brazos ceden, las rodillas también, y no se dobla.
    case 'guard': return { ...p, hx: p.hx + q * 10, lean: p.lean + q * 0.12, hip: p.hip - k * 8, s1: p.s1 - k * 0.3, e1: p.e1 + k * 0.25, s2: p.s2 - k * 0.35, e2: p.e2 + k * 0.3, w: p.w + k * 0.35 };
    // Se lo han parado: el arma rebota hacia arriba y el cuerpo con ella.
    case 'stopped': return { ...p, hx: p.hx + q * 9, lean: p.lean + q * 0.22, head: p.head + q * 0.12, s1: p.s1 + k * 0.7, e1: p.e1 + k * 0.85, w: p.w + k * 1.2 };
  }
}

export const joltDecay = (j: Jolt): Jolt | null => (j.k * FEEL.joltDecay < 0.03 ? null : { ...j, k: j.k * FEEL.joltDecay });

/** Los pies se quedan donde pisaban aunque el cuerpo se mueva: `moved`, lo que ha avanzado el cuerpo, en unidades de la postura; `depth`, lo mismo hacia quien mira. */
export function plant(p: Pose, moved: number, depth = 0): void {
  // Un salto de sitio (magia, teletransporte) no estira a nadie.
  if (Math.abs(moved) > 24) return;
  p.f1x -= moved;
  p.f2x -= moved;
  p.f1z -= depth;
  p.f2z -= depth;
}

/** Al volverse, el pie de delante pasa a ser el de atrás: nadie tiene que patinar para cambiar de lado. */
export function swapSides(p: Pose): void {
  [p.f1x, p.f2x, p.f1y, p.f2y] = [-p.f2x, -p.f1x, p.f2y, p.f1y];
  [p.f1z, p.f2z, p.tw] = [p.f2z, p.f1z, -p.tw];
  p.hx = -p.hx;
}

/** Un pie que tiene que cambiar de sitio se levanta para llegar: da un paso en vez de deslizarse. */
export function stepUp(p: Pose, to: Pose): void {
  p.f1y = Math.max(p.f1y, Math.min(9, (Math.abs(to.f1x - p.f1x) - 3) * 0.45));
  p.f2y = Math.max(p.f2y, Math.min(9, (Math.abs(to.f2x - p.f2x) - 3) * 0.45));
}

/** El dibujo de quien no es un muñeco también acusa el golpe: se ladea y cede un poco. */
export const nudge = (j: Jolt | null, f: Fighter, amount: number): { x: number; turn: number } =>
  j && j.how !== 'stopped' ? { x: j.push * j.k * 9 * amount, turn: (j.push * j.k * 0.06 * amount) / Math.max(1, KINDS[f.kind].scale) } : { x: 0, turn: 0 };
