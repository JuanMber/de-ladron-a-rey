import { ATTACKS, KINDS, RULES } from './tuning';
import type { AttackId, Fighter, Hazard, Projectile, World } from './types';
import { DEPTH, hurt, isFighting, isGone, random, shielded } from './fighter';
import { mine } from './items';
import { blow } from './river';
import { isHeartless } from './goals';
import { callArrows, holdsWall } from './assault';
import { backfire, chase, mark, wheel } from './tricks';

function shoot(w: World, f: Fighter, h: Fighter, kind: Projectile['kind'], speed: number, damage: number, spread = 0): void {
  const flight = Math.max(20, Math.abs(h.x - f.x) / speed);
  const aim = Math.max(-1.2, Math.min(1.2, (h.z - f.z) / flight));
  // Solo los orbes que Tsotha-lanti suelta en su serie se pueden devolver.
  const owner = kind === 'axe' || (f.combo?.key === 'return' && !spread) ? { owner: f.id } : {};
  w.shots.push({ id: w.nextId++, kind, x: f.x + f.facing * Math.min(46, Math.max(0, Math.abs(h.x - f.x) - 24)), z: f.z, vx: f.facing * speed, vz: kind === 'axe' ? 0 : aim + spread, damage, life: 210, ally: f.ally, by: { kind: f.kind, combo: f.combo?.id }, pack: w.frame, ...owner });
}

/** Qué golpe es cada cosa que brota. */
const HARM: Record<Hazard['kind'], AttackId> = { serpent: 'serpents', fire: 'eruption', arrows: 'signal', quake: 'pound', lotus: 'serpents', blaze: 'burn' };

function sprout(w: World, kind: Hazard['kind'], x: number, z: number, delay: number, f?: Fighter): void {
  w.hazards.push({ id: w.nextId++, kind, x, z, t: -delay, damage: ATTACKS[HARM[kind]].damage, hit: false, ...(f && { by: { kind: f.kind, combo: f.combo?.id } }) });
}

/** Lluvia de flechas: la primera cae donde estás; las otras, alrededor. */
export function volley(w: World, n = 4): void {
  const h = w.hero;
  for (let i = 0; i < n; i++) {
    const x = i ? h.x + (random(w) - 0.5) * 360 : h.x;
    sprout(w, 'arrows', Math.min(w.lockX + 900, Math.max(w.lockX + 60, x)), i ? random(w) * DEPTH : h.z, i * 12);
  }
}

/** La antorcha vuela a donde estás y prende el suelo. */
function hurl(w: World, f: Fighter, h: Fighter): void {
  w.hazards.push({ id: w.nextId++, kind: 'blaze', x: h.x, z: h.z, t: 0, damage: ATTACKS.burn.damage, hit: false, struck: [], from: { x: f.x + f.facing * 30, z: f.z }, by: { kind: f.kind, combo: f.combo?.id } });
}

/** El suelo que arde: a ti te quema cada poco mientras no salgas; a ellos, una vez. */
function smoulder(w: World, z: Hazard, open: boolean): void {
  if (z.t < RULES.hazardWarn || z.t >= RULES.hazardWarn + RULES.blazeFor) return;
  const r = RULES.hazardRadius;
  const inside = (v: Fighter): boolean => ((v.x - z.x) / r) ** 2 + ((v.z - z.z) / (r * 0.55)) ** 2 <= 1;
  const burn = (v: Fighter): void => hurt(w, v, { id: 'burn', fromX: z.x === v.x ? v.x + v.facing : z.x, damage: z.damage, magic: true, by: z.by });
  const h = w.hero;
  if (open && h.lift <= 24 && inside(h) && z.t - (z.burnt ?? -RULES.blazeEvery) >= RULES.blazeEvery) { z.burnt = z.t; burn(h); }
  for (const v of [...w.foes, ...w.allies]) {
    if (z.struck!.includes(v.id) || isGone(v) || !isFighting(v) || v.safe > 0 || v.state === 'down' || v.state === 'held' || KINDS[v.kind].still || KINDS[v.kind].boss || !inside(v)) continue;
    z.struck!.push(v.id);
    burn(v);
  }
}

/** El momento en que la flecha sale o el conjuro se suelta. */
export function unleash(w: World, f: Fighter, h: Fighter = w.hero): void {
  const id = f.attack!;
  const damage = ATTACKS[id].damage * (f.illusion ? 0.5 : 1);
  switch (id) {
    case 'shoot': shoot(w, f, h, 'arrow', 9.5, damage); break;
    case 'throwKnife': if (f.kind === 'torcher') { hurl(w, f, h); break; } if (f.combo && f.kind === 'warlord') shoot(w, f, h, 'axe', RULES.axeSpeed, ATTACKS.cut.damage); else shoot(w, f, h, 'knife', 11, damage); break;
    case 'bolt':
      shoot(w, f, h, 'bolt', 5.6, damage);
      // Lo que se puede devolver sale solo: tres a la vez no habría quien los leyera.
      if (f.stage >= 2 && !f.illusion && !isHeartless(w) && f.combo?.key !== 'return') { shoot(w, f, h, 'bolt', 5.2, damage, 0.55); shoot(w, f, h, 'bolt', 5.2, damage, -0.55); }
      break;
    case 'silk': shoot(w, f, h, 'silk', 7.2, damage); break;
    case 'serpents': {
      // Una fila de serpientes que avanza por el suelo hacia donde estabas.
      const n = 7;
      const dx = Math.max(70, Math.min(92, (Math.abs(h.x - f.x) + 120) / n));
      for (let i = 0; i < n; i++) sprout(w, 'serpent', f.x + f.facing * (70 + i * dx), f.z + ((h.z - f.z) * (i + 1)) / Math.max(1, Math.abs(h.x - f.x) / dx), i * 7, f);
      break;
    }
    case 'eruption':
      for (let i = 0; i < (f.stage >= 2 ? 4 : 3); i++) sprout(w, 'fire', h.x, h.z, i * 30, f);
      break;
    case 'pound':
      // El suelo se abre en línea delante del simio.
      for (let i = 0; i < 4; i++) sprout(w, 'quake', f.x + f.facing * (90 + i * 88), f.z, i * 9, f);
      break;
    case 'signal': if (f.calls) blow(w, f); if (f.combo && !holdsWall(w)) mark(w, f); else callArrows(w, f.stage >= 3 ? 6 : 4); w.events.push({ type: 'signal', id: f.id, x: f.x, z: f.z }); break;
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
    if (s.life <= 0) continue;
    if (s.kind === 'axe' && wheel(w, s)) { s.life = 0; w.events.push({ type: 'caught', id: s.owner!, x: s.x, z: s.z }); continue; }
    if (s.mine) { chase(w, s); continue; }
    const near = (v: Fighter): boolean => Math.abs(s.x - v.x) < 26 && Math.abs(s.z - v.z) < 18;
    const others = (s.ally ? w.foes : w.allies).filter((v) => !isGone(v) && isFighting(v) && v.safe <= 0 && v.state !== 'down');
    const struck = !s.ally && open && near(h) ? h : others.find(near);
    if (!struck || s.struck) continue;
    // El hacha no se para en ti: sigue su camino.
    if (s.kind === 'axe') s.struck = true; else for (const o of w.shots) if (o === s || (s.kind === 'bolt' && o.pack === s.pack && o.kind === 'bolt')) o.life = 0;
    if (s.kind === 'silk' && struck === h && h.state !== 'block') { w.webbed = RULES.webFor; w.events.push({ type: 'webbed', id: h.id, x: h.x, z: h.z }); }
    const id = s.kind === 'arrow' ? 'shoot' : s.kind === 'knife' ? 'throwKnife' : s.kind === 'silk' ? 'silk' : s.kind === 'axe' ? 'cut' : 'bolt';
    hurt(w, struck, { id, fromX: struck.x - Math.sign(s.vx) * 20, damage: s.damage, magic: s.kind === 'bolt', ally: s.ally, by: s.by });
    if (struck === h) break;
  }
  w.shots = w.shots.filter((s) => s.life > 0);

  for (const z of w.hazards) {
    z.t++;
    const live = z.t >= RULES.hazardWarn && z.t < RULES.hazardWarn + RULES.hazardActive;
    if (live && z.owner !== undefined) backfire(w, z);
    if (z.mine) { mine(w, z); continue; }
    // El fuego busca tus pies en el momento de asomar: hay que seguir moviéndose.
    if (z.t === 0 && z.kind === 'fire') { z.x = h.x; z.z = h.z; }
    if (z.t === RULES.hazardWarn) w.events.push({ type: 'erupt', kind: z.kind, x: z.x, z: z.z });
    if (z.kind === 'blaze') { smoulder(w, z, open); continue; }
    if (!live || z.hit || h.safe > 0 || h.hp <= 0 || h.state === 'down' || h.state === 'finish') continue;
    // En pleno salto, lo que brota del suelo pasa por debajo.
    if (h.lift > 24 && z.kind !== 'arrows') continue;
    const r = RULES.hazardRadius;
    if (((h.x - z.x) / r) ** 2 + ((h.z - z.z) / (r * 0.55)) ** 2 > 1) continue;
    z.hit = true;
    // Con la espada no se para una lluvia de flechas: hace falta escudo.
    const steel = z.kind === 'arrows';
    hurt(w, h, { id: HARM[z.kind], fromX: z.x === h.x ? h.x + h.facing : z.x, damage: z.damage, magic: !(steel && shielded(w)), overhead: steel, by: z.by });
  }
  w.hazards = w.hazards.filter((z) => z.t < RULES.hazardWarn + (z.kind === 'lotus' ? RULES.lotusFor : z.kind === 'blaze' ? RULES.blazeFor : RULES.hazardActive) + 24);
}
