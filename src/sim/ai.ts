import { ATTACKS, KINDS, RULES } from './tuning';
import type { AttackId, Fighter, World } from './types';
import { DEPTH, isFighting, isFree, random, setState, startAttack, timing } from './fighter';

function walk(f: Fighter, dx: number, dz: number, speed: number): void {
  const len = Math.hypot(dx, dz);
  if (len < 3) {
    if (f.state === 'walk') setState(f, 'idle');
    return;
  }
  const s = Math.min(speed, len);
  const mx = (dx / len) * s;
  const mz = (dz / len) * s * 0.7;
  f.x += mx;
  f.z = Math.min(DEPTH, Math.max(0, f.z + mz));
  f.walked += Math.hypot(mx, mz) * (Math.sign(mx || 1) === f.facing ? 1 : -1);
  if (f.state !== 'walk') setState(f, 'walk');
}

function chooseAttack(w: World, f: Fighter): AttackId {
  const options = KINDS[f.kind].attacks;
  if (options.length === 1) return options[0]!;
  // El capitán arriesga más con el golpe grande cuando va perdiendo.
  const big = f.hp < f.maxHp * 0.5 ? 0.45 : 0.3;
  return random(w) < big ? options[1]! : options[0]!;
}

function newCooldown(w: World, f: Fighter): number {
  const [min, max] = KINDS[f.kind].cooldown;
  const pace = f.mood === 'doubt' ? 1.7 : f.kind === 'captain' && f.hp < f.maxHp * 0.5 ? 0.6 : 1;
  return Math.round((min + random(w) * (max - min)) * pace);
}

/** El capitán lee al héroe y levanta la espada ante golpes ligeros. */
function captainGuards(w: World, f: Fighter): boolean {
  const h = w.hero;
  if (f.kind !== 'captain' || f.engaged > 0 || f.cooldown <= 0) return false;
  return h.state === 'attack' && h.attack === 'light' && h.t < 3 && Math.abs(h.x - f.x) < 150 && random(w) < 0.3;
}

export function think(w: World, f: Fighter): void {
  const spec = KINDS[f.kind];
  const h = w.hero;
  const dx = h.x - f.x;
  const dz = h.z - f.z;
  const side: 1 | -1 = dx >= 0 ? 1 : -1;

  if (f.state === 'attack' && f.attack) {
    const { total } = timing(w, f, f.attack);
    if (f.t < total) return;
    // El tajo del capitán encadena con un barrido si el héroe sigue cerca.
    if (f.attack === 'cut' && Math.abs(dx) < 170 && Math.abs(dz) < 40 && random(w) < 0.65) {
      f.facing = side;
      startAttack(w, f, 'sweep');
      return;
    }
    f.engaged = 0;
    f.cooldown = newCooldown(w, f);
    setState(f, 'idle');
    return;
  }
  if (f.state === 'block') {
    // Tras parar, abre la guardia y responde.
    if (f.t < 26) return;
    setState(f, 'idle');
    f.stamina = RULES.stamina;
    f.exhausted = false;
    f.cooldown = 0;
    return;
  }
  if (!isFree(f)) return;
  if (f.mood === 'surrender') {
    setState(f, 'surrender');
    return;
  }

  if (f.mood === 'flee') {
    const away: 1 | -1 = f.x < w.camX + 480 ? -1 : 1;
    f.facing = away;
    walk(f, away * 200, 0, spec.speed * 1.45);
    if (f.x < w.camX - 90 || f.x > w.camX + 1050) {
      setState(f, 'gone');
      w.stats.fled++;
    }
    return;
  }

  f.facing = side;
  if (f.cooldown > 0) f.cooldown--;
  if (w.phase !== 'fight') {
    if (f.state === 'walk') setState(f, 'idle');
    return;
  }
  if (captainGuards(w, f)) {
    setState(f, 'block');
    return;
  }

  // Turnos: solo unos pocos atacan a la vez; el resto acecha.
  const busy = w.foes.filter((o) => o !== f && o.engaged > 0 && isFighting(o)).length;
  const reachable = !['down', 'finish'].includes(h.state) && h.safe < 10;
  if (f.engaged === 0 && f.cooldown <= 0 && busy < w.tuning.maxAttackers && reachable) f.engaged = 1;

  if (f.engaged > 0) {
    f.engaged++;
    if (f.engaged > 260) {
      f.engaged = 0;
      f.cooldown = newCooldown(w, f);
      return;
    }
    const reach = ATTACKS[spec.attacks[0]!].reach;
    const want = reach * 0.78;
    if (Math.abs(dx) <= reach * 0.9 && Math.abs(dz) <= 12) {
      startAttack(w, f, chooseAttack(w, f));
      return;
    }
    walk(f, dx - side * want, dz, spec.speed);
    return;
  }

  // Acecho: mantiene distancia y se mueve en profundidad para no hacer cola.
  if (random(w) < 0.012) f.drift = -f.drift;
  const hover = spec.hover * (f.mood === 'doubt' ? 1.4 : 1);
  const lane = Math.min(DEPTH, Math.max(0, h.z + f.drift * (30 + (f.id % 3) * 16)));
  const tx = h.x - side * hover;
  if (Math.abs(tx - f.x) > 26 || Math.abs(lane - f.z) > 14) walk(f, tx - f.x, lane - f.z, spec.speed * 0.75);
  else if (f.state === 'walk') setState(f, 'idle');
}

/** Evita que los cuerpos se amontonen en el mismo sitio. */
export function separate(foes: Fighter[]): void {
  for (let i = 0; i < foes.length; i++) {
    const a = foes[i]!;
    if (!isFree(a) || a.mood === 'flee') continue;
    for (let j = i + 1; j < foes.length; j++) {
      const b = foes[j]!;
      if (!isFree(b) || b.mood === 'flee') continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      if (Math.abs(dx) > 58 || Math.abs(dz) > 26) continue;
      const push = (58 - Math.abs(dx)) * 0.03;
      const s = dx >= 0 ? 1 : -1;
      a.x -= s * push;
      b.x += s * push;
      const sz = dz >= 0 ? 1 : -1;
      a.z = Math.max(0, a.z - sz * 0.4);
      b.z = Math.min(DEPTH, b.z + sz * 0.4);
    }
  }
}
