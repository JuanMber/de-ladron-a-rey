import type { Fighter, Spot, World } from './types';
import { crack, DEPTH, impact, isFighting, isGone, random } from './fighter';
import { mark, marked } from './goals';
import { volley } from './magic';
import { KINDS, RULES } from './tuning';

/** El asalto a la fortaleza: sus propias catapultas, y los arqueros de la muralla, que tiran para quien la tenga. */

/** Vuela una piedra: contra la puerta si la tiene delante o, si no, contra las almenas. */
export function launch(w: World, s: Spot): void {
  const gate = w.foes.find((f) => KINDS[f.kind].still && !isGone(f));
  w.boulder = { x: s.x, to: gate?.x ?? null, t: 0 };
  impact(w, 4, 8);
}
export function fly(w: World): void {
  const b = w.boulder;
  if (!b || ++b.t < RULES.rockFlight) return;
  w.boulder = null;
  const gate = w.foes.find((f) => KINDS[f.kind].still && !isGone(f));
  if (b.to !== null && gate) { impact(w, 6, 14); crack(w, gate, RULES.rockDamage, gate.x, 55); } else w.events.push({ type: 'crash', id: -1, x: b.x + 420, z: 0 });
}

/** La muralla ya es de los tuyos. */
export const holdsWall = (w: World): boolean => marked(w, 'escalera');
/** Una piedra en las almenas deja a la mitad. */
const thin = (w: World, n: number): number => (marked(w, 'catapulta1') ? Math.ceil(n / 2) : n);

/** El jefe pide flechas. Si arriba ya no quedan de los suyos, le caen a él. */
export function callArrows(w: World, n: number): void {
  if (!holdsWall(w)) { volley(w, thin(w, n)); return; }
  const prey = w.foes.filter((f) => f.encounter === w.encounter && isFighting(f) && f.x > w.lockX + 40 && f.x < w.lockX + 920).slice(0, RULES.wallArrows + 1);
  if (!prey.length) return;
  w.events.push({ type: 'turned', id: prey[0]!.id, x: prey[0]!.x, z: prey[0]!.z });
  for (const [i, f] of prey.entries()) pelt(w, f, i);
}
const pelt = (w: World, f: Fighter, i: number): void => { w.hazards.push({ id: w.nextId++, kind: 'arrows', x: f.x, z: Math.min(DEPTH, f.z + random(w) * 6), t: -i * 9, damage: RULES.wallDamage, hit: false, mine: true, prey: f.id, struck: [], ...(f.combo?.key === 'arrows' && { owner: f.id }) }); };

/** Las flechas que caen mientras dura una pelea, hasta que se acaba quien las tira. */
export function shower(w: World): void {
  const e = w.level.encounters[w.encounter];
  if (!e?.volley || w.phase !== 'fight' || marked(w, 'calladas', w.encounter)) return;
  if (holdsWall(w) || (e.volley !== true && w.phaseT > 60 && !w.foes.some((f) => f.kind === e.volley && f.encounter === w.encounter && isFighting(f)))) {
    mark(w, 'calladas');
    w.events.push({ type: 'quiet', id: -1, x: w.hero.x, z: w.hero.z });
    return;
  }
  if (w.phaseT % RULES.volleyEvery !== 120) return;
  w.events.push({ type: 'signal', id: -1, x: w.hero.x, z: w.hero.z });
  volley(w, thin(w, 4));
}
