import { ATTACKS, RULES } from './tuning';
import type { Fighter, Hazard, Projectile, World } from './types';
import { DEPTH, hurt } from './fighter';

function shoot(w: World, f: Fighter, kind: Projectile['kind'], speed: number, damage: number, spread = 0): void {
  const flight = Math.max(20, Math.abs(w.hero.x - f.x) / speed);
  const aim = Math.max(-1.2, Math.min(1.2, (w.hero.z - f.z) / flight));
  w.shots.push({ id: w.nextId++, kind, x: f.x + f.facing * 46, z: f.z, vx: f.facing * speed, vz: aim + spread, damage, life: 210 });
}

function sprout(w: World, kind: Hazard['kind'], x: number, z: number, delay: number): void {
  w.hazards.push({ id: w.nextId++, kind, x, z, t: -delay, damage: ATTACKS[kind === 'fire' ? 'eruption' : 'serpents'].damage, hit: false });
}

/** El momento en que la flecha sale o el conjuro se suelta. */
export function unleash(w: World, f: Fighter): void {
  const h = w.hero;
  const id = f.attack!;
  const damage = ATTACKS[id].damage * (f.illusion ? 0.5 : 1);
  switch (id) {
    case 'shoot': shoot(w, f, 'arrow', 9.5, damage); break;
    case 'throwKnife': shoot(w, f, 'knife', 11, damage); break;
    case 'bolt':
      shoot(w, f, 'bolt', 5.6, damage);
      if (f.stage >= 2 && !f.illusion) { shoot(w, f, 'bolt', 5.2, damage, 0.55); shoot(w, f, 'bolt', 5.2, damage, -0.55); }
      break;
    case 'serpents': {
      // Una fila de serpientes que avanza por el suelo hacia donde estabas.
      const n = 7;
      const dx = Math.max(70, Math.min(92, (Math.abs(h.x - f.x) + 120) / n));
      for (let i = 0; i < n; i++) sprout(w, 'serpent', f.x + f.facing * (70 + i * dx), f.z + ((h.z - f.z) * (i + 1)) / Math.max(1, Math.abs(h.x - f.x) / dx), i * 7);
      break;
    }
    case 'eruption':
      for (let i = 0; i < (f.stage >= 2 ? 4 : 3); i++) sprout(w, 'fire', h.x, h.z, i * 30);
      break;
    default: break;
  }
  if (id === 'bolt' || id === 'serpents' || id === 'eruption') w.events.push({ type: 'cast', id: f.id, x: f.x, z: f.z });
}

export function stepMagic(w: World): void {
  const h = w.hero;
  const open = h.safe <= 0 && h.hp > 0 && h.state !== 'down' && h.state !== 'finish';
  for (const s of w.shots) {
    s.life--;
    s.x += s.vx;
    s.z += s.vz;
    if (s.z < -8 || s.z > DEPTH + 8 || s.x < w.camX - 160 || s.x > w.camX + 1120) s.life = 0;
    if (s.life > 0 && open && Math.abs(s.x - h.x) < 26 && Math.abs(s.z - h.z) < 18) {
      s.life = 0;
      const id = s.kind === 'arrow' ? 'shoot' : s.kind === 'knife' ? 'throwKnife' : 'bolt';
      hurt(w, h, { id, fromX: h.x - Math.sign(s.vx) * 20, damage: s.damage, magic: s.kind === 'bolt' });
      break;
    }
  }
  w.shots = w.shots.filter((s) => s.life > 0);

  for (const z of w.hazards) {
    z.t++;
    // El fuego busca tus pies en el momento de asomar: hay que seguir moviéndose.
    if (z.t === 0 && z.kind === 'fire') { z.x = h.x; z.z = h.z; }
    if (z.t === RULES.hazardWarn) w.events.push({ type: 'erupt', kind: z.kind, x: z.x, z: z.z });
    const live = z.t >= RULES.hazardWarn && z.t < RULES.hazardWarn + RULES.hazardActive;
    if (!live || z.hit || h.safe > 0 || h.hp <= 0 || h.state === 'down' || h.state === 'finish') continue;
    const r = RULES.hazardRadius;
    if (((h.x - z.x) / r) ** 2 + ((h.z - z.z) / (r * 0.55)) ** 2 > 1) continue;
    z.hit = true;
    hurt(w, h, { id: z.kind === 'fire' ? 'eruption' : 'serpents', fromX: z.x === h.x ? h.x + h.facing : z.x, damage: z.damage, magic: true });
  }
  w.hazards = w.hazards.filter((z) => z.t < RULES.hazardWarn + RULES.hazardActive + 24);
}
