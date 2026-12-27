import { RULES } from './tuning';
import type { Chore, Snag, Spot, World } from './types';
import { DEPTH, isGone, random } from './fighter';
import { hasKeys, holdsLine, isStashed, mark, marked } from './goals';
import { regear, release } from './jail';
import { snuff, tearOut } from './heist';
import { launch } from './assault';
import { don, rally, reveal, seal } from './palace';

/** Lo que se hace con las manos y lleva un rato: registrar un carro, abrir un cofre, apagar un fuego. Y lo que arde mientras nadie lo apaga. */

/** Lo que hay por registrar en esta incursión. Los sacos ya cobrados no vuelven a llenarse. */
export const spotsOf = ({ level, setup }: Pick<World, 'level' | 'setup'>): Spot[] => (level.spots ?? []).filter((s) => (!s.gold || s.of >= setup.searched) && (s.kind !== 'gear' || setup.stash !== null));

/** Lo que hay que abrir y aún no se puede. */
export const isLocked = (w: World, s: Spot): boolean => (s.kind === 'cell' || s.kind === 'gear') && !hasKeys(w);
/** Hasta dónde llega la mano, y desde dónde ya se ve lo que hay. */
const HAND = { x: 62, z: 44, sees: 150 } as const;
const isBeside = (w: World, s: Spot): boolean => !marked(w, s.id) && Math.abs(s.x - w.hero.x) < HAND.x && Math.abs(s.z - w.hero.z) < HAND.z;
/** Lo que también se hace con enemigos delante. */
const HOT: readonly Spot['kind'][] = ['fire', 'heart', 'engine', 'stair', 'armour', 'grave', 'loyal', 'mirror'];
/** Se puede hacer ahora: en calma, casi todo; en plena pelea, solo lo que urge y es de ella. */
export function isReady(w: World, s: Spot): boolean {
  if (marked(w, s.id) || isLocked(w, s) || (s.id === 'paga' && isStashed(w)) || (s.kind === 'mirror' && marked(w, 'mascara'))) return false;
  const now = w.phase === 'fight' && (s.of === w.encounter || (s.when === 'after' && s.of < w.encounter));
  if (s.when === 'fight') return now;
  if (w.phase === 'fight') return now && HOT.includes(s.kind);
  return (w.phase === 'walk' || w.phase === 'prowl') && (s.when !== 'after' || s.of < w.encounter);
}
/** Lo que tiene a mano el héroe, si es que hay algo. */
export function choreAt(w: World): Chore | null {
  const h = w.hero;
  const { ward } = w;
  if (ward && ward.fire > 0 && ward.hp > 0 && (w.phase === 'fight' || w.phase === 'walk') && Math.abs(h.x - ward.x) < RULES.douseReach && h.z < RULES.douseDepth) return { id: 'fuego', x: ward.x, z: ward.z, need: RULES.douseFor };
  // En plena pelea no se está para registrar nada, pero un fuego se apaga y el Corazón se arranca.
  return w.spots.find((s) => isBeside(w, s) && isReady(w, s)) ?? null;
}

export interface Hitch { at: Chore & { kind?: Spot['kind'] }; why: Snag; side: 1 | -1 }
/** Lo más cercano que se podría hacer, y qué falta para hacerlo. `null`: no hay nada, o ya está a mano. */
export function hitchAt(w: World): Hitch | null {
  if (w.phase === 'choice' || w.phase === 'end' || w.phase === 'dead' || choreAt(w)) return null;
  const h = w.hero;
  const { ward } = w;
  const side = (x: number): 1 | -1 => (x >= h.x ? 1 : -1);
  if (ward && ward.fire > 0.5 && ward.hp > 0 && (w.phase === 'fight' || w.phase === 'walk')) {
    const off = Math.abs(h.x - ward.x);
    if (off < RULES.douseReach + 70) return { at: { id: 'fuego', x: ward.x, z: ward.z, need: RULES.douseFor }, why: off < RULES.douseReach ? 'deep' : 'far', side: side(ward.x) };
  }
  const s = w.spots.filter((o) => !marked(w, o.id) && Math.abs(o.x - h.x) < HAND.sees && !(o.id === 'paga' && isStashed(w)) && !(o.kind === 'mirror' && marked(w, 'mascara')))
    .sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
  if (!s) return null;
  const why = (): Snag => {
    if (isLocked(w, s)) return 'keys';
    if (isReady(w, s)) return Math.abs(s.x - h.x) < HAND.x ? 'deep' : 'far';
    return w.phase === 'fight' && s.when !== 'after' && s.when !== 'fight' ? 'foes' : 'later';
  };
  return { at: s, why: why(), side: side(s.x) };
}

/** Un fotograma de faena. Devuelve si queda algo que hacer; lo hecho no se pierde si hay que esconderse a medias. */
export function toil(w: World): boolean {
  const c = choreAt(w);
  if (!c) return false;
  const done = (w.effort[c.id] ?? 0) + 1;
  w.effort[c.id] = done;
  // Escaleras arriba no te alcanza nadie.
  if ((c as Spot).kind === 'stair' && done > RULES.stairUp) w.hero.safe = 3;
  if (done < c.need) return true;
  const at = { id: w.hero.id, x: c.x, z: c.z };
  w.effort[c.id] = 0;
  if (c.id === 'fuego') {
    w.ward!.fire = Math.max(0, w.ward!.fire - RULES.douse);
    w.events.push({ type: 'doused', ...at });
    return w.ward!.fire > 0;
  }
  const spot = c as Spot;
  mark(w, spot.id, spot.of);
  w.events.push({ type: 'took', spot: spot.id, gold: spot.gold ?? 0, ...(spot.kind && { kind: spot.kind }), ...at });
  switch (spot.kind) {
    case 'gear': regear(w); break;
    case 'cell': release(w, spot.x); break;
    case 'fire': snuff(w); break;
    case 'heart': tearOut(w); break;
    case 'engine': launch(w, spot); break;
    case 'armour': don(w); break;
    case 'grave': seal(w); break;
    case 'loyal': rally(w, spot.x); break;
    case 'mirror': reveal(w); break;
  }
  // Ya fuera de peligro, el oro es tuyo; con los centinelas aún cerca, cuando los dejes atrás.
  if (spot.of < w.encounter) w.stats.purse += spot.gold ?? 0;
  return false;
}

/** Lo que sacaste de los carros de este tramo, al dejarlo atrás. */
export function pocket(w: World): void {
  for (const s of w.spots) if (s.gold && s.of === w.encounter && marked(w, s.id)) w.stats.purse += s.gold;
}

/** Los tramos en sombra: los del sitio y lo que alumbraba cada fuego apagado. */
export const shadesOf = (w: World): (readonly [number, number])[] => [...w.level.shade ?? [], ...w.spots.filter((s) => s.kind === 'fire' && marked(w, s.id)).map((s) => [s.x - RULES.flameShade, s.x + RULES.flameShade] as const)].sort((a, b) => a[0] - b[0]);
/** Agachado a la sombra de un carro, no se te ve. */
export const inShade = (w: World): boolean => w.hero.state === 'sneak' && w.hero.z <= RULES.shadeDepth && shadesOf(w).some(([a, b]) => w.hero.x > a && w.hero.x < b);

/** El fuego sigue comiendo hasta que se acaba o alguien lo apaga. Los que aguantan junto a la puerta van echando tierra. */
export function smoulder(w: World): void {
  const { ward } = w;
  if (!ward || ward.fire <= 0 || ward.hp <= 0 || (w.phase !== 'fight' && w.phase !== 'walk')) return;
  if (w.setup.king && w.order === 'hold') {
    const men = w.allies.filter((f) => !isGone(f) && !f.bearer && f.state !== 'attack' && Math.abs(f.x - ward.x) < RULES.douseReach + 60).length;
    ward.fire = Math.max(0, ward.fire - men * RULES.menDouse);
  }
  const bite = Math.min(ward.fire, 0.006 + ward.fire * 0.0016);
  ward.fire -= bite;
  // Entre peleas humea, pero no se viene abajo sin enemigos delante.
  ward.hp = Math.max(w.phase === 'fight' ? 0 : 1, ward.hp - bite);
  if (ward.hp <= 0) w.events.push({ type: 'wardLost', id: -1, x: ward.x, z: ward.z });
}

/** Con la línea en su sitio, los arqueros de la muralla tiran a los de abajo: primero a los de las antorchas. */
export function rampart(w: World): void {
  if (w.phase !== 'fight' || w.phaseT % RULES.wallEvery !== RULES.wallEvery - 60 || !holdsLine(w)) return;
  const prey = w.foes.filter((f) => f.encounter === w.encounter && !isGone(f) && f.mood === 'firm' && !f.hidden && f.kind !== 'iron' && f.state !== 'kneel' && f.x > w.lockX + 40 && f.x < w.lockX + 920)
    .sort((a, b) => rank(w, a) - rank(w, b)).slice(0, RULES.wallArrows);
  if (!prey.length) return;
  w.events.push({ type: 'wall', id: -1, x: w.level.escort!.x, z: 0 });
  for (const [i, f] of prey.entries()) w.hazards.push({ id: w.nextId++, kind: 'arrows', x: f.x, z: Math.min(DEPTH, f.z + random(w) * 6), t: -i * 9, damage: RULES.wallDamage, hit: false, mine: true, prey: f.id, struck: [] });
}
const rank = (w: World, f: World['hero']): number => Math.abs(f.x - w.level.escort!.x) - (f.kind === 'torcher' ? 2000 : 0);
