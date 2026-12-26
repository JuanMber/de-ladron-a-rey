import { BAG, ITEMS, KINDS, RULES } from './tuning';
import type { Fighter, Hazard, Kind, World } from './types';
import { DEPTH, hurt, isFighting, isGone, kill, release, setState } from './fighter';

/**
 * Magia robada. Conan no sabe conjurar: abre lo que otro dejó preparado, una vez, y a veces lo paga.
 */

/** Sin sangre no hay veneno que valga, ni sueño para lo que no duerme. */
const BLOODLESS: readonly Kind[] = ['undead', 'iron', 'severed', 'fiend', 'gate'];
const dreamless = (f: Fighter): boolean => BLOODLESS.includes(f.kind) || (KINDS[f.kind].beast === true && f.kind !== 'wolf') || (f.kind === 'warlock' && f.stage >= 4);

const near = (w: World): Fighter[] => w.foes
  .filter((f) => isFighting(f) && !f.hidden && f.encounter === w.encounter && f.x > w.camX - 20 && f.x < w.camX + 980)
  .sort((a, b) => Math.abs(a.x - w.hero.x) - Math.abs(b.x - w.hero.x));

const tell = (w: World, type: 'noItem' | 'noTarget'): void => { w.events.push({ type, id: w.hero.id, x: w.hero.x, z: w.hero.z }); };

/** Echa mano a la bolsa. Lo que se gasta, se gasta al final del gesto: si te interrumpen, lo conservas. */
export function reach(w: World): void {
  const item = w.bag[0];
  if (!item) { tell(w, 'noItem'); return; }
  if (ITEMS[item].aimed && !near(w).length) { tell(w, 'noTarget'); return; }
  w.using = item;
  setState(w.hero, 'use');
}

/** Pasa delante lo que iba detrás. */
export function swap(w: World): void {
  w.bag.reverse();
  w.events.push({ type: 'swap', id: w.hero.id, item: w.bag[0]!, x: w.hero.x, z: w.hero.z });
}

function sow(w: World, kind: Hazard['kind'], x: number, z: number, lead: number, damage: number, prey?: number): void {
  w.hazards.push({ id: w.nextId++, kind, x, z, t: RULES.hazardWarn - lead, damage, hit: false, mine: true, prey, struck: [] });
}

export function apply(w: World): void {
  const h = w.hero;
  const item = w.bag.shift();
  if (!item) return;
  w.events.push({ type: 'use', id: h.id, item, x: h.x, z: h.z });
  if (ITEMS[item].scroll) {
    // El pergamino se lleva algo de quien lo lee.
    w.stats.spells++;
    w.scar += RULES.toll;
    h.maxHp = Math.max(40, h.maxHp - RULES.toll);
    h.hp = Math.min(h.hp, h.maxHp);
  }
  switch (item) {
    case 'xuthal':
      w.scar = 0;
      h.hp = h.maxHp = w.setup.maxHp;
      h.stamina = RULES.stamina;
      h.exhausted = false;
      w.drunk = 0;
      w.webbed = 0;
      break;
    case 'veneno': w.venom = RULES.venomHits; break;
    case 'loto': sow(w, 'lotus', Math.min(w.camX + 900, Math.max(w.camX + 60, h.x + h.facing * 140)), h.z, 8, 0); break;
    case 'set': {
      const prey = near(w);
      for (let i = 0; i < RULES.serpents; i++) { const f = prey[i % Math.max(1, prey.length)]; if (f) sow(w, 'serpent', f.x, f.z, 22 + i * 15, RULES.serpentBite, f.id); }
      break;
    }
    case 'fuego':
      // Nace a los dos lados y corre hasta el borde de la pantalla.
      for (let i = 0; i < 24; i++) {
        const x = h.x + (i % 2 ? 1 : -1) * (74 + (i >> 1) * 82);
        if (x > w.camX - 30 && x < w.camX + 990) sow(w, 'fire', x, [55, 12, 98][(i >> 1) % 3]!, 10 + (i >> 1) * 5, RULES.greenFire);
      }
      break;
  }
}

/** Lo que brota por orden tuya. */
export function mine(w: World, z: Hazard): void {
  const { hazardWarn: warn } = RULES;
  if (z.prey !== undefined && z.t < warn - 5) {
    // Si su presa cae antes, busca a otro.
    const f = w.foes.find((o) => o.id === z.prey && isFighting(o)) ?? near(w)[0];
    if (f) { z.prey = f.id; z.x = f.x; z.z = f.z; }
  }
  if (z.t === warn) w.events.push({ type: 'erupt', kind: z.kind, x: z.x, z: z.z });
  if (z.t < warn || w.phase === 'choice') return;
  if (z.kind === 'lotus') { drowse(w, z); return; }
  if (z.t >= warn + RULES.hazardActive) return;
  for (const f of [...w.foes]) {
    if (z.struck!.includes(f.id) || !isFighting(f) || f.safe > 0 || f.hidden || f.state === 'down' || KINDS[f.kind].still) continue;
    if (Math.abs(f.x - z.x) > (z.kind === 'fire' ? 52 : 40) || (z.kind !== 'fire' && (Math.abs(f.z - z.z) > 26 || f.lift > RULES.overhead))) continue;
    // Todas las llamas son un mismo fuego: a cada uno le da una vez.
    for (const o of w.hazards) if (o === z || (z.kind === 'fire' && o.mine && o.kind === 'fire')) o.struck!.push(f.id);
    hurt(w, f, { id: z.kind === 'fire' ? 'eruption' : 'serpents', fromX: z.kind === 'fire' ? w.hero.x : z.x - f.facing, damage: z.damage * (z.kind === 'serpent' && KINDS[f.kind].boss ? RULES.serpentBoss : 1), magic: true, mine: true });
  }
}

const within = (z: Hazard, f: Fighter, k = 1): boolean => ((f.x - z.x) / (RULES.lotusRadius * k)) ** 2 + ((f.z - z.z) / (RULES.lotusRadius * 0.42 * k)) ** 2 < 1;

/** La nube de loto: quien la respira, cae dormido. */
function drowse(w: World, z: Hazard): void {
  if (z.t > RULES.hazardWarn + RULES.lotusFor) return;
  for (const f of w.foes) {
    if (z.struck!.includes(f.id) || !isFighting(f) || f.hidden || dreamless(f) || f.lift > 40 || !within(z, f)) continue;
    z.struck!.push(f.id);
    release(w, f);
    f.engaged = 0;
    f.vx = 0;
    const boss = KINDS[f.kind].boss;
    if (boss && f.illusion) kill(w, f, 'blade');
    else { setState(f, boss ? 'stagger' : 'out', boss ? 130 : 0); w.events.push({ type: boss ? 'dazed' : 'asleep', id: f.id, x: f.x, z: f.z }); }
  }
  const h = w.hero;
  // A ti no te tumba, pero el suelo se mueve.
  if (h.hp > 0 && within(z, h, 0.7) && w.drunk < RULES.drunkAt + 200) {
    if (w.drunk <= RULES.drunkAt) w.events.push({ type: 'drunk', id: h.id, x: h.x, z: h.z });
    w.drunk = RULES.drunkAt + 260;
  }
}

/** El filo untado deja algo dentro. */
export function envenom(w: World, f: Fighter): void {
  if (w.venom <= 0 || BLOODLESS.includes(f.kind) || f.illusion) return;
  w.venom--;
  f.poison = RULES.poisonFor;
}

export function fester(w: World): void {
  if (w.phase !== 'fight' && w.phase !== 'prowl') return;
  for (const f of w.foes) {
    if (f.poison <= 0 || !isFighting(f)) continue;
    if (--f.poison % RULES.poisonEvery) continue;
    f.hp -= RULES.poisonBite;
    w.events.push({ type: 'fester', id: f.id, x: f.x, z: f.z });
    if (f.hp <= 0) kill(w, f, 'blade');
  }
}

/** Lo que llevaban encima se queda en el suelo, y lo recoge quien pasa por ahí. */
export function gather(w: World): void {
  for (const f of w.foes) {
    if (!f.carries || isFighting(f)) continue;
    const x = Math.min(w.camX + 900, Math.max(w.camX + 60, f.x));
    w.drops.push({ item: f.carries, x, z: Math.min(DEPTH - 8, Math.max(8, f.z)), t: 0, told: false });
    w.events.push({ type: 'spill', id: f.id, item: f.carries, x, z: f.z });
    f.carries = null;
  }
  const h = w.hero;
  for (const d of w.drops) {
    d.t++;
    if (d.t < 24 || h.hp <= 0 || isGone(h) || Math.abs(d.x - h.x) > 40 || Math.abs(d.z - h.z) > 26) continue;
    const at = { id: h.id, item: d.item, x: d.x, z: d.z };
    if (w.bag.length < BAG) { w.bag.push(d.item); d.t = -1; w.events.push({ type: 'found', ...at }); } else if (!d.told) { d.told = true; w.events.push({ type: 'full', ...at }); }
  }
  w.drops = w.drops.filter((d) => d.t >= 0);
}

