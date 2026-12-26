import { RULES } from './tuning';
import type { SimEvent, World } from './types';
import { DEPTH, setState } from './fighter';
import { join } from './ai';
import { recruit } from './allies';
import { mark, marked } from './goals';

/**
 * El público de la arena: quiere ver cosas distintas. Repetir el mismo golpe le cansa, y caer al suelo o beber le hace gracia una vez.
 * Si le gustas, tira regalos; si se aburre, pide otro lobo para la ronda siguiente.
 */

export const hasCrowd = (w: World): boolean => w.level.goals?.some((g) => g.id === 'publico') === true;

/** Lo que vale cada cosa la primera vez, y con qué nombre se recuerda. Sin nombre, no cansa. */
function worth(w: World, e: SimEvent): readonly [points: number, trick?: string] | null {
  const h = w.hero;
  switch (e.type) {
    case 'hit':
      if (e.id === h.id) return [-RULES.crowdHurt];
      if (e.by !== 'hero') return null;
      return [RULES.crowdHits[h.attack ?? 'light'] ?? 1, h.attack ?? 'light'];
    case 'finisher': return [w.foes.find((f) => f.id === e.id)?.captive ? RULES.crowdBlood : 13, 'finisher'];
    case 'throw': return [7, 'throw'];
    case 'shieldBreak': return e.id === h.id ? null : [8, 'shield'];
    case 'guardBreak': return e.id === h.id ? [-4] : [5, 'bash'];
    case 'block': return e.id === h.id ? [3, 'block'] : null;
    case 'death': return [3];
    case 'fall': return e.id === h.id ? [-RULES.crowdFall] : null;
    case 'drink': return [-3];
    default: return null;
  }
}

/** Un fotograma de grada: mira lo que acaba de pasar. */
export function please(w: World): void {
  if (w.phase !== 'fight' || !hasCrowd(w)) return;
  const was = w.crowd;
  for (const e of [...w.events]) {
    const got = worth(w, e);
    if (!got) continue;
    const [points, trick] = got;
    // Lo visto hace nada vale cada vez menos.
    const stale = trick ? w.tricks.filter((t) => t === trick).length : 0;
    w.crowd = Math.min(100, Math.max(0, w.crowd + points * (trick ? RULES.crowdStale[Math.min(stale, RULES.crowdStale.length - 1)]! : 1)));
    if (trick) w.tricks = [...w.tricks, trick].slice(-RULES.crowdRecalls);
  }
  if (w.crowd > was) for (const [i, at] of RULES.crowdGifts.entries()) if (w.crowd >= at && !marked(w, `regalo${i + 1}`)) give(w, (i + 1) as 1 | 2 | 3);
}

/** Vino, polvo de loto para el simio y, con la grada en pie, la bolsa de las apuestas (se cobra al salir). */
function give(w: World, gift: 1 | 2 | 3): void {
  const h = w.hero;
  mark(w, `regalo${gift}`);
  const x = Math.min(w.lockX + 880, Math.max(w.lockX + 80, h.x + h.facing * 90));
  const z = Math.min(DEPTH - 12, h.z + 14);
  if (gift === 1 || (gift === 2 && !w.setup.finds)) w.wine++;
  else if (gift === 2) w.drops.push({ item: 'loto', x, z, t: 0, told: false });
  w.events.push({ type: 'gift', id: h.id, gift, x: gift === 2 && w.setup.finds ? x : h.x, z: h.z });
}

/** Al acabar la ronda: si no han visto nada que contar, se apunta. */
export function weigh(w: World): void {
  if (hasCrowd(w) && w.crowd - w.checkpoint.crowd < RULES.crowdBored && w.crowd < 100) mark(w, 'tedio');
}

/** Al empezar la ronda: el lobo de propina, y el cautivo, si le dejaste vivir, a tu lado para la última. */
export function openGate(w: World): void {
  if (!hasCrowd(w)) return;
  if (marked(w, 'tedio', w.encounter - 1)) {
    const f = join(w, 'wolf', w.lockX - 60, 60);
    w.events.push({ type: 'bored', id: f.id, x: w.hero.x, z: 60 });
  }
  const captive = w.foes.find((f) => f.captive && f.state === 'surrender');
  if (!captive || w.encounter < w.level.encounters.length - 1) return;
  setState(captive, 'gone');
  captive.yielded = true;
  const mate = recruit(w, captive.kind, captive.x, captive.z, true);
  mate.hp = mate.maxHp = RULES.captiveHp;
  w.events.push({ type: 'freed', id: mate.id, x: mate.x, z: mate.z });
}
