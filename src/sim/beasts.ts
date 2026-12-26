import { ATTACKS, KINDS, RULES, type AttackSpec } from './tuning';
import type { Fighter, Kind, World } from './types';
import { createFighter, DEPTH, impact, isFighting, isFree, random, release, setState, startAttack, timing } from './fighter';
import { carryOn, raiseFallen, scorch, walk } from './ai';
import { bolt } from './morale';
import { mark, marked } from './goals';

/**
 * Las criaturas. Cada una sale una vez y se vence a su manera:
 * al demonio del anillo, cuando aterriza; al de hierro, cuando se agrieta;
 * a la serpiente, cuando ha mordido el suelo; a la araña, cuando baja.
 */

const near = (v: number, to: number, step: number): number => v + Math.max(-step, Math.min(step, to - v));
const inside = (w: World, x: number): number => Math.min(w.lockX + 890, Math.max(w.lockX + 70, x));
const reachable = (h: Fighter): boolean => h.hp > 0 && !['down', 'finish'].includes(h.state) && h.safe < 10;
const say = (w: World, type: 'lurk' | 'emerge' | 'unmask' | 'crack' | 'molten' | 'mend' | 'climb' | 'fiend', f: Fighter): void => {
  w.events.push({ type, id: f.id, x: f.x, z: f.z });
};
const rest = (f: Fighter): void => { if (f.state === 'walk') setState(f, 'idle'); };

/** Lo que pasa en lugar de caer. Devuelve si le toca a este. */
export function yields(w: World, f: Fighter): boolean {
  if (f.kind === 'usurper') { unmask(w, f); return true; }
  if (f.kind !== 'outlaw' || w.foes.some((o) => o.kind === 'fiend' && o.encounter === f.encounter)) return false;
  call(w, f);
  return true;
}

/** Cuánto le entra el golpe, según lo que esté haciendo. */
export function hide(w: World, f: Fighter): number {
  if (f.kind === 'iron') return RULES.moltenHurt;
  if (f.kind !== 'naga') return 1;
  return isSpent(w, f) ? RULES.spentHurt : f.state === 'stagger' ? 1 : RULES.scales;
}

/** Ha mordido en falso y tiene la cabeza en el suelo. */
export function isSpent(w: World, f: Fighter): boolean {
  if (f.attack !== 'fang') return false;
  const { windup, active } = timing(w, f, 'fang');
  return f.t >= windup + active;
}

// ——— El demonio del anillo ———

/** Ascalante cae y lo que Toth-Amón había mandado a por él llega tarde: ahora estás tú en medio. */
function call(w: World, f: Fighter): void {
  release(w, f);
  f.hp = 0;
  f.vx = 0;
  // Queda en el suelo, fuera de la pelea: de rodillas en medio de la alcoba parecía una estatua.
  setState(f, 'out');
  w.events.push({ type: 'fall', id: f.id, x: f.x, z: f.z });
  for (const o of w.foes) if (o !== f) bolt(w, o);
  const d = createFighter(w.nextId++, 'fiend', inside(w, f.x + (w.hero.x < f.x ? 160 : -160)), f.z, f.encounter);
  d.hp = d.maxHp *= w.setup.bossHp;
  d.hidden = true;
  d.cooldown = 130;
  w.foes.push(d);
  say(w, 'fiend', d);
}

/** Muerto el demonio, Ascalante se incorpora: queda por decidir qué haces con él. */
export function rouse(w: World, f: Fighter): void {
  const lord = f.kind === 'fiend' && w.foes.find((o) => o.kind === 'outlaw' && o.encounter === f.encounter && o.state === 'out');
  if (!lord) return;
  lord.facing = w.hero.x >= lord.x ? 1 : -1;
  setState(lord, 'kneel');
  w.events.push({ type: 'kneel', id: lord.id, x: lord.x, z: lord.z });
}

function sink(w: World, f: Fighter): void {
  f.hidden = true;
  f.engaged = 0;
  f.stage = 0;
  f.drift = random(w) < 0.5 ? 1 : -1;
  // Casi siempre a por ti; a veces, a por uno de los tuyos.
  const others = w.allies.filter(isFighting);
  f.prey = others.length && random(w) < 0.3 ? others[Math.floor(random(w) * others.length)]!.id : 0;
  f.cooldown = Math.round((55 + random(w) * 55) * (f.hp < f.maxHp * 0.5 ? 0.6 : 1));
  setState(f, 'idle');
  say(w, 'lurk', f);
}

function pounce(w: World, f: Fighter, h: Fighter): void {
  f.hidden = false;
  f.facing = h.x >= f.x ? 1 : -1;
  startAttack(w, f, 'pounce');
  say(w, 'emerge', f);
}

export function stalk(w: World, f: Fighter): void {
  const h = w.allies.find((a) => a.id === f.prey && isFighting(a)) ?? w.hero;
  if (f.hidden) f.safe = 8;
  if (f.attack === 'pounce') {
    const { windup, active } = timing(w, f, 'pounce');
    // Mientras sale y vuela no hay a qué pegarle.
    if (f.t < windup + active - 2) f.safe = Math.max(f.safe, 3);
  }
  if (carryOn(w, f, h)) {
    if (f.attack) return;
    const close = Math.abs(h.x - f.x) < 125 && Math.abs(h.z - f.z) < 30;
    // Malherido, encadena dos saltos.
    if (f.hp < f.maxHp * 0.5 && f.stage === 0 && !close && reachable(h)) { f.stage = 1; pounce(w, f, h); }
    else if (close && f.stage < 2 && random(w) < 0.6) { f.stage = 2; f.facing = h.x >= f.x ? 1 : -1; startAttack(w, f, 'rake'); }
    else sink(w, f);
    return;
  }
  if (!isFree(f)) return;
  if (w.phase !== 'fight') { rest(f); return; }
  if (!f.hidden) { sink(w, f); return; }
  if (f.cooldown > 0) f.cooldown--;
  f.engaged++;
  let to = h.x + f.drift * 205;
  if (to !== inside(w, to)) { f.drift = -f.drift; to = inside(w, h.x + f.drift * 205); }
  const there = Math.abs(to - f.x) < 22 && Math.abs(h.z - f.z) < 9;
  if (f.cooldown <= 0 && reachable(h) && (there || f.engaged > 260)) { pounce(w, f, h); return; }
  walk(f, to - f.x, h.z - f.z, KINDS.fiend.speed);
}

// ——— El demonio de hierro ———

/** El hierro cede un poco más, o se abre del todo. */
function crack(w: World, f: Fighter, by: number): void {
  f.shield = Math.max(0, f.shield - by);
  if (f.shield > 0) {
    say(w, 'crack', f);
    if (f.state !== 'attack') setState(f, 'stagger', 26);
    return;
  }
  f.stage = 1;
  f.post = w.frame;
  setState(f, 'stagger', 86);
  say(w, 'molten', f);
  impact(w, 14, 14);
}

/** Entero, el acero rebota. Solo lo mella un golpe pesado. */
export function rebound(w: World, f: Fighter, a: AttackSpec, attacker: Fighter | undefined, at: { x: number; z: number; dir: 1 | -1 }): void {
  f.sinceHit = 0;
  w.events.push({ type: 'clang', id: f.id, ...at });
  if (a.topples) {
    if (attacker?.kind === 'hero') impact(w, 9, 8);
    crack(w, f, a.shieldDamage);
    return;
  }
  if (!attacker) return;
  if (attacker.kind === 'hero') impact(w, 4, 2);
  setState(attacker, 'stagger', 20);
  attacker.vx = -at.dir * 3;
}

export const isPlated = (f: Fighter): boolean => f.kind === 'iron' && f.stage === 0;

export function lumber(w: World, f: Fighter): void {
  const h = w.hero;
  if (f.attack) {
    const { windup, active } = timing(w, f, f.attack);
    if (f.attack === 'ram' && f.t === windup) scorch(w, f, RULES.wardRam);
    if (f.attack === 'hammer' && f.t === windup + active && !f.hitIds.length && f.z <= RULES.wallDepth) {
      // Ha dado en la piedra con todo su peso.
      w.events.push({ type: 'thud', id: f.id, x: f.x + f.facing * 90, z: 0 });
      impact(w, 10, 14);
      if (isPlated(f)) { setState(f, 'stagger', 60); crack(w, f, RULES.wallCrack); return; }
    }
  }
  if (carryOn(w, f, h)) return;
  if (!isFree(f)) return;
  if (f.stage > 0 && w.frame - f.post > RULES.moltenFor) {
    f.stage = 0;
    f.shield = KINDS.iron.shield * 0.7;
    say(w, 'mend', f);
  }
  if (f.cooldown > 0) f.cooldown--;
  if (w.phase !== 'fight') { rest(f); return; }
  const { speed } = KINDS.iron;
  const dx = h.x - f.x;
  const dz = h.z - f.z;
  const side: 1 | -1 = dx >= 0 ? 1 : -1;
  const { ward } = w;
  // Va a por la puerta hasta que alguien le estorba.
  if (ward && ward.hp > 0 && f.sinceHit > 260 && Math.hypot(dx, dz) > 130) {
    const from: 1 | -1 = f.x < ward.x ? 1 : -1;
    f.facing = from;
    if (Math.abs(ward.x - f.x) > 96 || Math.abs(ward.z + 12 - f.z) > 12) walk(f, ward.x - from * 84 - f.x, ward.z + 12 - f.z, speed);
    else if (f.cooldown <= 0) startAttack(w, f, 'ram');
    else rest(f);
    return;
  }
  f.facing = side;
  const { reach } = ATTACKS.cuff;
  if (Math.abs(dx) <= reach * 0.9 && Math.abs(dz) <= 12) {
    if (f.cooldown <= 0 && reachable(h)) startAttack(w, f, random(w) < 0.58 ? 'hammer' : 'cuff');
    else rest(f);
    return;
  }
  walk(f, dx - side * reach * 0.72, dz, speed);
}

// ——— Arpello sin máscara ———

/** Bajo la corona no había un hombre. Los suyos no se quedan a verlo. */
export function unmask(w: World, f: Fighter): void {
  release(w, f);
  if (!marked(w, 'espejo')) mark(w, 'mascara');
  f.kind = 'naga';
  f.hp = Math.max(f.hp, f.maxHp * 0.36);
  f.stage = 0;
  f.engaged = 0;
  f.cooldown = 40;
  f.hitsTaken = 0;
  setState(f, 'stagger', 96);
  f.safe = 96;
  f.vx = 0;
  for (const o of w.foes) if (o !== f) bolt(w, o);
  say(w, 'unmask', f);
  impact(w, 16, 16);
}

export function slither(w: World, f: Fighter): void {
  const h = w.allies.find((a) => a.id === f.prey && isFighting(a)) ?? w.hero;
  if (carryOn(w, f, h)) return;
  if (!isFree(f)) return;
  if (f.cooldown > 0) f.cooldown--;
  if (w.phase !== 'fight') { rest(f); return; }
  if (f.stage === 0 && f.hp < f.maxHp * 0.22 && w.setup.sorcery) {
    // Con el hechicero vivo, los muertos también pelean por él.
    f.stage = 1;
    raiseFallen(w, 2);
  }
  const dx = h.x - f.x;
  const dz = h.z - f.z;
  const dist = Math.abs(dx);
  const side: 1 | -1 = dx >= 0 ? 1 : -1;
  f.facing = side;
  if (f.cooldown <= 0 && reachable(h)) {
    // Rodeada, barre; con sitio, se yergue y muerde.
    const crowd = [w.hero, ...w.allies].filter((a) => isFighting(a) && Math.abs(a.x - f.x) < 140 && Math.abs(a.z - f.z) < 44).length;
    if (dist < 128 && Math.abs(dz) < 30 && random(w) < (crowd > 1 ? 0.7 : 0.45)) { startAttack(w, f, 'tail'); f.prey = 0; return; }
    if (dist < 172 && Math.abs(dz) <= 12) { startAttack(w, f, 'fang'); f.prey = w.allies.length && random(w) < 0.3 ? w.allies[Math.floor(random(w) * w.allies.length)]!.id : 0; return; }
    walk(f, dx - side * 140, dz, KINDS.naga.speed);
    return;
  }
  // Entre ataques ondea a media distancia.
  const tx = inside(w, h.x - side * (190 + Math.sin(w.frame * 0.02) * 40));
  walk(f, tx - f.x, Math.min(DEPTH, Math.max(0, h.z + Math.sin(w.frame * 0.013) * 40)) - f.z, KINDS.naga.speed * 0.7);
}

// ——— La araña ———

/** Altura del techo, y lo que tarda en caer. */
export const ROOF = 350;
const FALL = 11;
const HUNG = 1;
const DOWN = 2;

export function weave(w: World, f: Fighter): void {
  const h = w.hero;
  if (f.stage === 0) { f.stage = HUNG; f.x = w.lockX + 520; f.z = 55; f.lift = ROOF + 190; f.cooldown = 120; }
  if (f.lift > 40) f.safe = Math.max(f.safe, 8);
  if (f.attack === 'drop') {
    const { windup } = timing(w, f, 'drop');
    const left = windup - f.t;
    // Te sigue desde arriba hasta que suelta el hilo.
    if (left > 24) { f.x = near(f.x, h.x, 3.6); f.z = near(f.z, h.z, 2.2); }
    f.lift = left > FALL ? near(f.lift, ROOF, 8) : left > 0 ? ROOF * (1 - ((FALL - left) / FALL) ** 2) : 0;
  } else if (f.stage === DOWN) f.lift = Math.max(0, f.lift - 26);
  if (carryOn(w, f, h)) return;
  if (!isFree(f)) return;
  if (f.cooldown > 0) f.cooldown--;
  if (w.phase !== 'fight') { rest(f); return; }
  const dx = h.x - f.x;
  const dz = h.z - f.z;
  f.facing = dx >= 0 ? 1 : -1;
  if (f.stage === HUNG) {
    f.lift = near(f.lift, ROOF, 6);
    if (Math.abs(f.lift - ROOF) < 8 && f.cooldown <= 0 && Math.abs(dx) < 60 && reachable(h)) {
      f.stage = DOWN;
      f.post = w.frame;
      startAttack(w, f, 'drop');
      return;
    }
    walk(f, inside(w, h.x) - f.x, dz, KINDS.spider.speed);
    return;
  }
  // Abajo aguanta un rato; con la presa enredada, sube a por ella antes.
  const time = w.frame - f.post;
  if (time > 480 || (w.webbed > 60 && time > 90 && Math.abs(dx) > 120)) {
    f.stage = HUNG;
    f.cooldown = Math.round(w.webbed > 60 ? 20 : 60 + random(w) * 70);
    say(w, 'climb', f);
    return;
  }
  if (f.cooldown <= 0 && reachable(h)) {
    if (Math.abs(dx) < 104 && Math.abs(dz) <= 12) { startAttack(w, f, 'sting'); return; }
    if (Math.abs(dx) > 170 && Math.abs(dz) < 40 && w.webbed <= 0) { startAttack(w, f, 'silk'); return; }
  }
  const want = f.cooldown > 0 ? 190 : 84;
  walk(f, inside(w, h.x - f.facing * want) - f.x, dz, KINDS.spider.speed);
}

/** Las que piensan por su cuenta. */
export const WAYS: Partial<Record<Kind, (w: World, f: Fighter) => void>> = { fiend: stalk, iron: lumber, naga: slither, spider: weave };
