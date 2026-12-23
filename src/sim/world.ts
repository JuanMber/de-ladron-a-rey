import { ATTACKS, KINDS, RULES, type Tuning } from './tuning';
import type { Action, Fighter, Input, Kind, World } from './types';
import {
  createFighter, DEPTH, impact, isFighting, isFree, isGone, kill, recoverStamina, release,
  resolveAttack, setState, spend, startAttack, tick, timing,
} from './fighter';
import { recoverMorale, scare } from './morale';
import { separate, think } from './ai';

export const VIEW_W = 960;
export const LEVEL_W = 5000;
/** Dónde queda el héroe en pantalla. */
const LEAD = 400;

interface Spawn { kind: Kind; from: 'left' | 'right'; z: number; far?: number }
export interface Encounter { x: number; foes: readonly Spawn[] }

export const ENCOUNTERS: readonly Encounter[] = [
  { x: 800, foes: [
    { kind: 'guard', from: 'right', z: 40 },
    { kind: 'guard', from: 'right', z: 85, far: 160 },
  ] },
  { x: 1650, foes: [
    { kind: 'bandit', from: 'right', z: 30 },
    { kind: 'bandit', from: 'left', z: 80 },
    { kind: 'guard', from: 'right', z: 70, far: 180 },
  ] },
  { x: 2500, foes: [
    { kind: 'brute', from: 'right', z: 55 },
    { kind: 'bandit', from: 'left', z: 25, far: 120 },
  ] },
  { x: 3350, foes: [
    { kind: 'guard', from: 'right', z: 20 },
    { kind: 'brute', from: 'right', z: 75, far: 120 },
    { kind: 'bandit', from: 'left', z: 45 },
    { kind: 'guard', from: 'left', z: 95, far: 160 },
  ] },
  { x: 4300, foes: [
    { kind: 'captain', from: 'right', z: 55 },
    { kind: 'guard', from: 'right', z: 95, far: 140 },
  ] },
];

export const NO_INPUT: Readonly<Input> = { x: 0, z: 0, block: false, light: false, heavy: false, dodge: false, grab: false };

export function createWorld(seed: number, tuning: Tuning): World {
  return {
    tuning, rng: seed | 0, frame: 0, hitstop: 0, shake: 0, camX: 0,
    hero: createFighter(0, 'hero', 260, 60, -1),
    foes: [], encounter: 0, phase: 'walk', phaseT: 0, ending: null,
    buffer: null, blockHeld: false, events: [], nextId: 1,
    stats: { frames: 0, deaths: 0, finished: 0, fled: 0, hitsTaken: 0 },
  };
}

function setPhase(w: World, phase: World['phase']): void {
  w.phase = phase;
  w.phaseT = 0;
}

function startEncounter(w: World): void {
  const e = ENCOUNTERS[w.encounter]!;
  const cam = e.x - LEAD;
  for (const s of e.foes) {
    const far = s.far ?? 0;
    const x = s.from === 'right' ? cam + VIEW_W + 60 + far : cam - 60 - far;
    const f = createFighter(w.nextId++, s.kind, x, s.z, w.encounter);
    f.cooldown = 40 + far / 3;
    w.foes.push(f);
  }
  setPhase(w, 'fight');
  w.events.push({ type: 'encounter', index: w.encounter });
}

/** Vuelve a empezar el encuentro en el que se cayó. */
export function retry(w: World): void {
  if (w.phase !== 'dead') return;
  w.foes = w.foes.filter((f) => f.encounter !== w.encounter);
  const h = createFighter(0, 'hero', ENCOUNTERS[w.encounter]!.x, 60, -1);
  w.hero = h;
  w.buffer = null;
  w.hitstop = 0;
  w.shake = 0;
  w.stats.deaths++;
  startEncounter(w);
}

export function heldFoe(w: World): Fighter | null {
  return w.hero.partner === null ? null : w.foes.find((f) => f.id === w.hero.partner) ?? null;
}

export function canFinish(f: Fighter): boolean {
  return f.kind !== 'captain' && (f.mood === 'surrender' || f.hp <= f.maxHp * RULES.finishAt);
}

/** A quién agarraría el héroe ahora mismo; también sirve para el aviso en pantalla. */
export function grabTarget(w: World): Fighter | null {
  const h = w.hero;
  let best: Fighter | null = null;
  let bestD = Infinity;
  for (const f of w.foes) {
    if (isGone(f) || f.state === 'kneel' || f.state === 'down' || f.state === 'held' || f.safe > 0) continue;
    if (f.shield > 0 && f.state !== 'surrender') continue;
    if (f.kind === 'captain' && f.state !== 'stagger') continue;
    const ahead = (f.x - h.x) * h.facing;
    if (ahead < -10 || ahead > RULES.grabReach || Math.abs(f.z - h.z) > RULES.depth + 6) continue;
    if (ahead < bestD) { best = f; bestD = ahead; }
  }
  return best;
}

function startFinish(w: World, foe: Fighter): void {
  const h = w.hero;
  h.partner = foe.id;
  foe.partner = h.id;
  foe.vx = 0;
  setState(foe, 'held');
  setState(h, 'finish', RULES.finishFrames);
  h.safe = RULES.finishFrames + 10;
}

function throwFoe(w: World, foe: Fighter): void {
  const h = w.hero;
  h.partner = null;
  foe.partner = null;
  setState(h, 'stagger', 16);
  foe.hp -= RULES.throwDamage;
  foe.vx = h.facing * 15 * Math.max(0.4, w.tuning.knockback);
  w.events.push({ type: 'throw', id: foe.id, x: foe.x, z: foe.z });
  impact(w, 5, 6);
  if (foe.hp <= 0) { kill(w, foe, 'blade'); return; }
  setState(foe, 'down', RULES.downFrames);
  foe.thrown = true;
  foe.hitIds = [foe.id];
}

function heroAct(w: World, input: Input): void {
  const h = w.hero;
  const take = (...allowed: Action[]): Action | null => {
    if (!w.buffer || !allowed.includes(w.buffer.action)) return null;
    const a = w.buffer.action;
    w.buffer = null;
    return a;
  };

  switch (h.state) {
    case 'attack': {
      const { windup, active, total } = timing(w, h, h.attack!);
      if (h.t >= windup && h.t < windup + active) h.x += h.facing * ATTACKS[h.attack!].lunge;
      if (h.t >= total) setState(h, 'idle');
      else return;
      break;
    }
    case 'dodge':
      if (h.t < RULES.dodgeFrames) return;
      setState(h, 'idle');
      break;
    case 'reach': {
      if (h.t === RULES.grabWindup) {
        const foe = grabTarget(w);
        if (foe) {
          h.partner = foe.id;
          foe.partner = h.id;
          foe.engaged = 0;
          foe.vx = 0;
          setState(foe, 'held');
          setState(h, 'grab', RULES.holdFrames);
          w.events.push({ type: 'grab', id: foe.id, x: foe.x, z: foe.z });
          impact(w, 3, 2);
        }
        return;
      }
      if (h.t < RULES.grabMiss) return;
      setState(h, 'idle');
      break;
    }
    case 'grab': {
      const foe = heldFoe(w);
      if (!foe) { h.partner = null; setState(h, 'idle'); return; }
      const a = take('grab', 'heavy', 'light');
      if (a && canFinish(foe)) startFinish(w, foe);
      else if (a) throwFoe(w, foe);
      else if (h.t >= h.duration) { release(w, h); setState(h, 'idle'); }
      return;
    }
    case 'finish': {
      const foe = heldFoe(w);
      if (h.t === RULES.finishImpact && foe) {
        w.events.push({ type: 'finisher', id: foe.id, x: foe.x, z: foe.z });
        impact(w, 18, 16);
        w.stats.finished++;
        h.partner = null;
        foe.partner = null;
        kill(w, foe, 'finisher');
        foe.vx = h.facing * 2;
      }
      if (h.t >= h.duration) { h.partner = null; setState(h, 'idle'); }
      return;
    }
    case 'idle': case 'walk': case 'block': break;
    default: return;
  }

  if (!h.exhausted) {
    const a = take('light', 'heavy', 'dodge', 'grab');
    if (a) {
      if (a !== 'dodge' && input.x !== 0) h.facing = input.x > 0 ? 1 : -1;
      if (a === 'light') {
        h.swing = w.frame - h.swungAt < 45 ? (h.swing + 1) % 3 : 0;
        h.swungAt = w.frame;
        startAttack(w, h, 'light');
      } else if (a === 'heavy') startAttack(w, h, 'heavy');
      else if (a === 'grab') { spend(w, h, RULES.grabCost); setState(h, 'reach'); }
      else {
        spend(w, h, RULES.dodgeCost);
        const len = Math.hypot(input.x, input.z);
        // Sin dirección, la esquiva es un paso atrás.
        h.vx = (len > 0.2 ? input.x / len : -h.facing) * RULES.dodgeSpeed;
        h.vz = (len > 0.2 ? input.z / len : 0) * RULES.dodgeSpeed * 0.6;
        setState(h, 'dodge');
        w.events.push({ type: 'dodge', id: h.id, x: h.x, z: h.z });
      }
      return;
    }
    if (input.block) {
      if (h.state !== 'block') setState(h, 'block');
      if (Math.abs(input.x) > 0.5) h.facing = input.x > 0 ? 1 : -1;
      return;
    }
  }

  const len = Math.hypot(input.x, input.z);
  if (len > 0.2) {
    const speed = KINDS.hero.speed * (h.exhausted ? 0.55 : 1) * Math.min(1, len);
    const mx = (input.x / len) * speed;
    const mz = (input.z / len) * speed * 0.65;
    h.x += mx;
    h.z = Math.min(DEPTH, Math.max(0, h.z + mz));
    if (Math.abs(input.x) > 0.2) h.facing = input.x > 0 ? 1 : -1;
    h.walked += Math.hypot(mx, mz);
    if (h.state !== 'walk') setState(h, 'walk');
  } else if (h.state !== 'idle') setState(h, 'idle');
}

function dodgeGlide(h: Fighter): void {
  if (h.state !== 'dodge') return;
  // Mantiene el impulso durante el tramo invulnerable y luego frena.
  if (h.t < 12) { h.vx /= 0.8; h.vz /= 0.8; }
  if (h.t >= RULES.dodgeSafe[0] && h.t <= RULES.dodgeSafe[1]) h.safe = Math.max(h.safe, 2); // `tick` resta uno antes de resolver golpes
}

function plough(w: World): void {
  for (const f of w.foes) {
    if (!f.thrown || Math.abs(f.vx) < 3) continue;
    for (const o of w.foes) {
      if (f.hitIds.includes(o.id) || !isFighting(o) || o.state === 'down' || o.state === 'held') continue;
      if (Math.abs(o.x - f.x) > 56 || Math.abs(o.z - f.z) > 34) continue;
      f.hitIds.push(o.id);
      o.hp -= 6;
      w.events.push({ type: 'hit', id: o.id, x: o.x, z: o.z, dir: f.vx > 0 ? 1 : -1, damage: 6, heavy: false });
      impact(w, 4, 5);
      if (o.hp <= 0) { kill(w, o, 'blade'); continue; }
      o.vx = f.vx * 0.5;
      setState(o, 'stagger', 34);
    }
  }
}

function choose(w: World, input: Input, blockPressed: boolean): void {
  const captain = w.foes.find((f) => f.kind === 'captain');
  if (!captain || w.ending || w.phaseT < 45) return;
  if (w.buffer?.action === 'grab') {
    const h = w.hero;
    w.buffer = null;
    w.ending = 'killed';
    w.phaseT = 45;
    h.facing = captain.x >= h.x ? 1 : -1;
    h.x = captain.x - h.facing * RULES.holdDistance;
    h.z = captain.z;
    startFinish(w, captain);
  } else if (blockPressed && input.block) {
    w.ending = 'spared';
    w.phaseT = 45;
    setState(w.hero, 'idle');
  }
}

function moveCamera(w: World): void {
  const target = w.phase === 'fight' || w.phase === 'dead'
    ? ENCOUNTERS[w.encounter]!.x - LEAD
    : Math.max(w.camX, Math.min(LEVEL_W - VIEW_W, w.hero.x - LEAD));
  w.camX += (target - w.camX) * 0.1;
}

/** Avanza el mundo un fotograma (1/60 s). */
export function step(w: World, input: Input): void {
  w.events = [];
  const blockPressed = input.block && !w.blockHeld;
  w.blockHeld = input.block;
  const pressed: Action | null = input.dodge ? 'dodge' : input.grab ? 'grab' : input.heavy ? 'heavy' : input.light ? 'light' : null;
  if (pressed) w.buffer = { action: pressed, ttl: RULES.bufferFrames };
  w.shake = w.shake > 0.2 ? w.shake * 0.88 : 0;

  // La pausa de impacto congela a todos, pero recuerda lo que se pulse.
  if (w.hitstop > 0) { w.hitstop--; return; }
  if (w.buffer && !pressed && --w.buffer.ttl <= 0) w.buffer = null;

  w.frame++;
  w.phaseT++;
  if (w.phase !== 'end') w.stats.frames++;
  const h = w.hero;

  if (w.phase === 'choice') {
    choose(w, input, blockPressed);
    if (h.state === 'finish' || h.state === 'attack' || h.state === 'dodge') heroAct(w, NO_INPUT);
    else if (isFree(h) && h.state !== 'idle') setState(h, 'idle');
  } else if (w.phase !== 'end' && h.hp > 0) heroAct(w, input);
  else if (isFree(h) && h.state !== 'idle') setState(h, 'idle');

  dodgeGlide(h);
  recoverStamina(w, h);
  tick(h);

  for (const f of w.foes) {
    if (isGone(f)) { tick(f); continue; }
    recoverMorale(f);
    think(w, f);
    const attacking = f.state === 'attack' && f.attack;
    if (attacking) {
      const { windup, active } = timing(w, f, attacking);
      if (f.t >= windup && f.t < windup + active) f.x += f.facing * ATTACKS[attacking].lunge;
    }
    tick(f);
    if (f.state === 'held') {
      f.x = h.x + h.facing * RULES.holdDistance;
      f.z = h.z;
      f.facing = h.facing === 1 ? -1 : 1;
      if (h.partner !== f.id) { f.partner = null; setState(f, 'idle'); }
    }
  }
  separate(w.foes);
  plough(w);

  resolveAttack(w, h, w.foes);
  for (const f of w.foes) resolveAttack(w, f, [h]);

  if (w.phase === 'fight') {
    const cam = ENCOUNTERS[w.encounter]!.x - LEAD;
    h.x = Math.min(cam + VIEW_W - 45, Math.max(cam + 45, h.x));
    for (const f of w.foes) {
      if (f.encounter !== w.encounter || f.mood === 'flee' || isGone(f)) continue;
      const inside = f.x > cam + 30 && f.x < cam + VIEW_W - 30;
      if (!inside && ['stagger', 'down', 'held', 'surrender', 'kneel'].includes(f.state)) f.x = Math.min(cam + VIEW_W - 30, Math.max(cam + 30, f.x));
    }
    const captain = w.foes.find((f) => f.state === 'kneel');
    if (h.hp <= 0) setPhase(w, 'dead');
    else if (captain) {
      // Cae su capitán: a los suyos se les acaban las ganas.
      for (const f of w.foes) scare(w, f, 999);
      release(w, h);
      setPhase(w, 'choice');
    } else if (!w.foes.some((f) => f.encounter === w.encounter && isFighting(f))) {
      w.events.push({ type: 'clear', index: w.encounter });
      h.hp = Math.min(h.maxHp, h.hp + RULES.breather);
      w.encounter++;
      setPhase(w, 'walk');
    }
  } else if (w.phase === 'walk') {
    h.x = Math.min(LEVEL_W - 60, Math.max(w.camX + 45, h.x));
    const next = ENCOUNTERS[w.encounter];
    if (next && h.x >= next.x) startEncounter(w);
  } else if (w.phase === 'choice' && w.ending && w.phaseT > 45 + 110) setPhase(w, 'end');

  moveCamera(w);
}

/** Enemigos que se rindieron y siguen vivos, más el capitán si se le perdonó. */
export function sparedCount(w: World): number {
  return w.foes.filter((f) => f.state === 'surrender').length + (w.ending === 'spared' ? 1 : 0);
}
