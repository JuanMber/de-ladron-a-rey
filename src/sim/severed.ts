import { KINDS, RULES } from './tuning';
import type { Fighter, World } from './types';
import { createFighter, DEPTH, impact, isFree, isGone, random, release, setState, startAttack } from './fighter';
import { carryOn, walk } from './ai';

/**
 * Tsotha-lanti decapitado: dos enemigos que son uno.
 * La cabeza vuela, ve y conjura, pero solo se la alcanza cuando baja.
 * El cuerpo pega a ciegas, donde te oye; tumbarlo no lo mata, pero ella baja a levantarlo.
 */

const BEHEADED = 4;
/** Altura del cuello, de vuelo y a la que se la puede golpear. */
const NECK = 160;
const ALOFT = 205;
export const LOW = 78;

export const isHeadless = (f: Fighter): boolean => f.kind === 'warlock' && f.stage >= BEHEADED;
export const headOf = (w: World): Fighter | undefined => w.foes.find((f) => f.kind === 'severed' && !isGone(f));
export const bodyOf = (w: World): Fighter | undefined => w.foes.find((f) => isHeadless(f) && !isGone(f));

/** Lo que pasa en lugar de morir. Devuelve si le toca a este. */
export function outlives(w: World, f: Fighter): boolean {
  if (f.kind === 'severed') { silence(w, f); return true; }
  if (f.kind !== 'warlock') return false;
  if (isHeadless(f)) {
    f.hp = f.maxHp;
    f.engaged = 0;
    f.heard = null;
    setState(f, 'down', RULES.headlessRest);
    w.events.push({ type: 'collapse', id: f.id, x: f.x, z: f.z });
  } else behead(w, f);
  return true;
}

function behead(w: World, f: Fighter): void {
  f.stage = BEHEADED;
  f.hp = f.maxHp = Math.round(f.maxHp * RULES.headlessHp);
  f.engaged = 0;
  f.cooldown = 60;
  setState(f, 'stagger', 80);
  f.safe = 80;
  const head = createFighter(w.nextId++, 'severed', f.x, f.z, f.encounter);
  head.hp = head.maxHp = head.maxHp * w.setup.bossHp;
  head.facing = f.facing;
  head.lift = NECK;
  head.safe = 80;
  head.cooldown = 110;
  w.foes.push(head);
  w.events.push({ type: 'behead', id: head.id, x: f.x, z: f.z });
  impact(w, 18, 16);
}

/** Sin quien lo mande, el cuerpo se queda de rodillas. */
function silence(w: World, head: Fighter): void {
  head.hp = 0;
  setState(head, 'dead');
  w.events.push({ type: 'death', id: head.id, x: head.x, z: head.z });
  const body = bodyOf(w);
  if (!body) return;
  release(w, body);
  body.hp = 0;
  body.vx = 0;
  setState(body, 'kneel');
  w.events.push({ type: 'kneel', id: body.id, x: body.x, z: body.z });
}

const clear = (w: World, x: number): number => Math.min(w.lockX + 900, Math.max(w.lockX + 60, x));

export function drift(w: World, f: Fighter): void {
  const h = w.hero;
  const body = bodyOf(w);
  const fallen = body?.state === 'down' && body.duration > RULES.downFrames ? body : null;
  const low = fallen || f.state === 'attack' || f.state === 'stagger' || f.state === 'held';
  const want = f.state === 'down' ? 0 : low ? LOW : ALOFT + Math.sin(w.frame * 0.05) * 8;
  f.lift += Math.max(-7, Math.min(4, want - f.lift));
  if (f.lift > RULES.overhead) f.safe = Math.max(f.safe, 8);

  if (carryOn(w, f, h)) return;
  if (!isFree(f)) return;
  if (f.cooldown > 0) f.cooldown--;
  if (w.phase !== 'fight') return;
  const { speed } = KINDS.severed;
  const side: 1 | -1 = h.x >= f.x ? 1 : -1;
  f.facing = side;
  if (fallen) { walk(f, fallen.x + 10 - f.x, fallen.z - f.z, speed); f.engaged = 0; return; }

  if (f.cooldown <= 0 && h.state !== 'down' && h.safe < 10) {
    // `drift` guarda lo que viene: conjurar desde donde está, o alinearse y caer sobre ti.
    if (!f.engaged) f.drift = random(w) < 0.5 ? 1 : -1;
    f.engaged++;
    if (f.drift > 0) { startAttack(w, f, 'bolt'); return; }
    const from = clear(w, h.x - side * 250);
    if ((Math.abs(from - f.x) < 40 && Math.abs(h.z - f.z) < 8) || f.engaged > 150) { startAttack(w, f, 'swoop'); return; }
    walk(f, from - f.x, h.z - f.z, speed);
    return;
  }
  const sway = Math.sin(w.frame * 0.017 + f.id);
  walk(f, clear(w, h.x - side * (KINDS.severed.keeps! + sway * 50)) - f.x, DEPTH * (0.5 + sway * 0.4) - f.z, speed * 0.7);
}

/** Lo que hace ruido. Quien se queda quieto o se cubre, no existe para él. */
const noisy = (h: Fighter): boolean => !['idle', 'block', 'sneak', 'down'].includes(h.state);

export function grope(w: World, f: Fighter): void {
  const h = w.hero;
  if (carryOn(w, f, h)) { if (f.state !== 'attack') f.heard = null; return; }
  if (!isFree(f)) return;
  if (f.cooldown > 0) f.cooldown--;
  if (w.phase !== 'fight') { if (f.state === 'walk') setState(f, 'idle'); return; }
  if (noisy(h) && w.frame % 20 === 0) f.heard = { x: h.x, z: h.z };
  f.heard ??= { x: clear(w, f.x + (random(w) - 0.5) * 420), z: random(w) * DEPTH };
  const dx = f.heard.x - f.x;
  const dz = f.heard.z - f.z;
  if (Math.abs(dx) > 8) f.facing = dx > 0 ? 1 : -1;
  if (Math.abs(dx) > 96 || Math.abs(dz) > 12) { walk(f, dx - f.facing * 80, dz, KINDS.warlock.speed * 1.25); return; }
  if (f.state === 'walk') setState(f, 'idle');
  if (f.cooldown <= 0) startAttack(w, f, random(w) < 0.5 ? 'chop' : 'claw');
}
