import { describe, expect, it } from 'vitest';
import { kingCampaign, newCampaign, setupRaid, veteranCampaign, type Campaign } from '../src/campaign/campaign';
import { joltsOf } from '../src/render/body';
import { renewed } from '../src/render/motion';
import { scaleOf } from '../src/render/stance';
import { CREATURES } from '../src/render/view';
import { isWild, live, type Life } from '../src/render/wild';
import { hurt, kill, setState, startAttack, timing } from '../src/sim/fighter';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING, KINDS } from '../src/sim/tuning';
import type { AttackId, Fighter, Kind, World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';
import { dutiful, masher, reader, roller } from './bots';
import { arena, input } from './helpers';

const BEASTS = (Object.keys(KINDS) as Kind[]).filter((k) => KINDS[k].beast);
const breedOf = (f: Pick<Fighter, 'kind'>) => CREATURES[f.kind]!.breed;

/** Sigue a todas las criaturas de una pelea, como hace el juego al pintarlas. */
function watcher(w: World): (i: number, see: (f: Fighter, was: Life, now: Life, moved: number) => void) => void {
  const lives = new Map<Fighter, Life>();
  return (i, see) => {
    const all = [w.hero, ...w.foes, ...w.allies];
    const pause = { frozen: w.hitstop > 0, contact: w.hitstop > 0 && w.events.some((e) => joltsOf(e, (q) => all.find((o) => o.id === q)).length > 0) };
    for (const f of all) {
      if (!isWild('todo', f)) continue;
      const old = lives.get(f);
      const was = old && structuredClone(old);
      const now = live(old, breedOf(f), w, f, i / 60, pause);
      lives.set(f, now);
      // Lo que cuenta es dónde se dibuja.
      if (was) see(f, was, now, now.lastX + now.pace.off - was.lastX - was.pace.off);
    }
  };
}
/** Ninguna medida rota, y ninguna pata apoyada que se mueva del suelo. */
function sound(where: string, f: Fighter, was: Life, now: Life, moved: number): void {
  for (const v of [...Object.values(now.q), ...now.paws.flatMap((p) => [p.x, p.z, p.h])]) if (!Number.isFinite(v)) throw new Error(`postura rota: ${where}`);
  if (was.side !== now.side || Math.abs(moved) >= 40 || now.q.skid! > 0) return;
  now.paws.forEach((p, i) => {
    const o = was.paws[i]!;
    if (p.up || o.up || p.u < 1 || o.u < 1) return;
    const slip = Math.abs((p.x - o.x) * scaleOf(f) + moved * now.side);
    if (slip > 0.01) throw new Error(`patina ${slip}: ${where}`);
  });
}

describe('el movimiento nuevo de las criaturas', () => {
  it('está a prueba: en el juego de todos no cambia nada', () => {
    expect(BEASTS.sort()).toEqual(['fiend', 'iron', 'naga', 'severed', 'spider', 'wolf']);
    for (const kind of BEASTS) expect([isWild('antes', { kind }), isWild('ahora', { kind }), isWild('todo', { kind })], kind).toEqual([false, false, true]);
    const body = arena([{ kind: 'warlock', dx: 200 }]).foes[0]!;
    expect(renewed('ahora', body)).toBe(true);
    body.stage = 4;
    expect([renewed('antes', body), renewed('ahora', body), renewed('todo', body)]).toEqual([false, false, true]);
  });

  const BLOWS: [Kind, AttackId, string][] = [['wolf', 'bite', 'x'], ['spider', 'sting', 'x'], ['iron', 'hammer', 'hx'], ['iron', 'cuff', 'hx'], ['naga', 'fang', 'hx'], ['fiend', 'rake', 'hx']];
  it.each(BLOWS)('%s, %s: se echa atrás para avisar, y cuando da ya está delante', (kind, id, reach) => {
    const w = arena([{ kind, dx: 400 }]);
    const f = w.foes[0]!;
    f.stage = 2;
    startAttack(w, f, id);
    const { windup, total } = timing(w, f, id);
    let a: Life | undefined;
    const path: number[] = [];
    for (f.t = 0; f.t <= total; f.t++) { a = live(a, breedOf(f), w, f, 0, { frozen: false, contact: false }); path.push(a.q[reach]!); }
    const rest = breedOf(f).rest[reach]!;
    const back = Math.min(...path.slice(0, windup));
    expect(back).toBeLessThan(rest - 5);
    expect(path[windup]!).toBeGreaterThan(rest);
    // El aviso se sostiene: ese rato es el que se lee.
    expect(path.slice(0, windup).filter((x) => x < rest - (rest - back) * 0.6).length).toBeGreaterThanOrEqual(8);
    expect(Math.abs(path.at(-1)! - rest)).toBeLessThan(3);
  });

  it.each([['wolf', 4.3], ['wolf', 1.6], ['wolf', -2], ['spider', 3], ['iron', 1.5]] as const)('%s a %d: en cada ciclo, cada pata se levanta, barre el suelo y vuelve a pisar', (kind, speed) => {
    const w = arena([{ kind, dx: 600 }]);
    const f = w.foes[0]!;
    let a: Life | undefined;
    const paws = breedOf(f).paws.map(() => ({ lands: 0, up: 0, min: Infinity, max: -Infinity }));
    let [cycles, last] = [0, 0];
    setState(f, 'walk');
    for (let i = 0; i < 300; i++) {
      f.x += speed * f.facing;
      a = live(a, breedOf(f), w, f, i / 60, { frozen: false, contact: false });
      if (i < 60) { last = a.cycle; continue; }
      if (a.cycle < last) cycles++;
      last = a.cycle;
      a.paws.forEach((p, j) => { const o = paws[j]!; if (p.u < 1) o.up++; o.min = Math.min(o.min, p.x); o.max = Math.max(o.max, p.x); });
      for (const j of a.landed) paws[j]!.lands++;
    }
    expect(cycles).toBeGreaterThan(2);
    for (const o of paws) {
      expect(Math.abs(o.lands - cycles)).toBeLessThanOrEqual(1);
      expect(o.up / 240).toBeLessThan(0.8);
      expect(o.max - o.min).toBeGreaterThan(speed === 4.3 ? 60 : 28);
    }
  });

  it('al caer da una sola vez contra el suelo, y al levantarse vuelve a su postura', () => {
    for (const kind of ['wolf', 'iron', 'naga'] as const) for (const state of ['dead', 'down'] as const) {
      const w = arena([{ kind, dx: 200 }]);
      const f = w.foes[0]!;
      let a = live(undefined, breedOf(f), w, f, 0, { frozen: false, contact: false });
      setState(f, state, state === 'down' ? 60 : 0);
      let thuds = 0;
      for (f.t = 0; f.t < 60; f.t++) { a = live(a, breedOf(f), w, f, 0, { frozen: false, contact: false }); thuds += Number(a.thud); }
      expect(thuds, `${kind} ${state}`).toBe(1);
      if (state === 'dead') continue;
      setState(f, 'idle');
      for (let i = 0; i < 60; i++) a = live(a, breedOf(f), w, f, 0, { frozen: false, contact: false });
      for (const [c, v] of Object.entries(breedOf(f).rest)) expect(Math.abs(a.q[c]! - v), `${kind} ${c}`).toBeLessThan(6);
    }
  });

  it('el demonio se hunde donde estaba, no donde va', () => {
    const w = arena([{ kind: 'fiend', dx: 200 }]);
    const f = w.foes[0]!;
    const from = f.x;
    let a = live(undefined, breedOf(f), w, f, 0, { frozen: false, contact: false });
    f.hidden = true;
    for (let i = 0; i < 10; i++) { f.x += 4; a = live(a, breedOf(f), w, f, 0, { frozen: false, contact: false }); }
    expect(a.spot.x).toBe(from);
    expect(a.sunk).toBeGreaterThan(0.5);
    expect(a.sunk).toBeLessThan(1);
  });

  const RAIDS: [LevelId, () => Campaign][] = [['aldea', veteranCampaign], ['foso', veteranCampaign], ['fortaleza', veteranCampaign], ['torre', newCampaign], ['shamar', kingCampaign]];
  it.each(RAIDS)('en %s, haga lo que haga, ni se descoyuntan ni patinan', (id, make) => {
    for (const [n, bot] of [masher, dutiful(reader), roller('heavy')].entries()) {
      const w = createWorld(7 + n, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(make(), id));
      const watch = watcher(w);
      for (let i = 0; i < 3000; i++) {
        step(w, { ...bot(w), ...(i % 97 === 0 && { grab: true }) });
        if (w.phase !== 'dead') w.hero.hp = Math.max(w.hero.hp, 60);
        watch(i, (f, was, now, moved) => sound(`${id} ${n} ${i} ${f.kind} ${f.state} ${f.attack ?? ''} ${f.t}`, f, was, now, moved));
      }
    }
  });
  it.each(['spider', 'naga', 'iron', 'outlaw', 'warlock'] as const)('una pelea larga contra %s: lo mismo', (kind) => {
    for (const [n, bot] of [masher, dutiful(reader), roller('heavy')].entries()) {
      const w = arena([{ kind, dx: 200 }]);
      const watch = watcher(w);
      const seen = new Set<string>();
      w.foes[0]!.cooldown = 60;
      // De estos dos, la criatura sale cuando cae el hombre.
      if (kind === 'outlaw' || kind === 'warlock') kill(w, w.foes[0]!, 'blade');
      for (let i = 0; i < 2500; i++) {
        step(w, input({ ...bot(w), ...(i % 97 === 0 && { grab: true }) }));
        w.hero.hp = w.hero.maxHp;
        for (const f of w.foes) if (KINDS[f.kind].beast && f.hp > 0) { f.hp = Math.max(f.hp, f.maxHp * 0.4); if (i % 600 === 599) hurt(w, f, { id: 'heavy', fromX: w.hero.x, attacker: w.hero }); }
        watch(i, (f, was, now, moved) => { seen.add(f.state); sound(`${kind} ${n} ${i} ${f.kind} ${f.state} ${f.attack ?? ''} ${f.t}`, f, was, now, moved); });
      }
      expect([...seen], kind).toContain('attack');
    }
  });
});
