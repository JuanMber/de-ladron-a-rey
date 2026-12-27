import { describe, expect, it } from 'vitest';
import { kingCampaign, newCampaign, setupRaid } from '../src/campaign/campaign';
import { hurt, startAttack, timing } from '../src/sim/fighter';
import { LEVELS } from '../src/sim/levels';
import { ALL_PATTERNS, nextPattern, tipOf } from '../src/sim/patterns';
import { ATTACKS, DEFAULT_TUNING } from '../src/sim/tuning';
import type { SimEvent, World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';
import { dodger, play, reader, roller, type Bot } from './bots';
import { arena, input } from './helpers';

const until = (w: World, bot: Bot, done: (e: SimEvent) => boolean, most = 900): SimEvent | undefined => {
  for (let i = 0; i < most; i++) { step(w, bot(w)); const e = w.events.find(done); if (e) return e; }
  return undefined;
};
const shield: Bot = (w) => input({ block: true, x: Math.sign(w.foes[0]!.x - w.hero.x) * 0.01 });

/** El capitán, solo y con ganas. */
const duel = (): World => { const w = arena([{ kind: 'captain', dx: 100 }]); w.foes[0]!.cooldown = 0; return w; };

describe('los jefes que pelean por series', () => {
  it('cada serie se distingue por cómo empieza y se explica al caer', () => {
    for (const kind of ['captain', 'usurper'] as const) {
      const mine = ALL_PATTERNS.filter(([k]) => k === kind).map(([, p]) => p);
      expect(new Set(mine.map((p) => p.shout)).size).toBe(mine.length);
      for (const p of mine) expect(tipOf(kind, p.id).length).toBeGreaterThan(40);
    }
  });

  it('van siempre en el mismo orden, y a media vida cambian', () => {
    const w = arena([{ kind: 'captain', dx: 100 }]);
    const f = w.foes[0]!;
    const seen = (n: number): string[] => Array.from({ length: n }, () => { const p = nextPattern(f); f.turn++; return p.id; });
    expect(seen(4)).toEqual(['cuenta', 'rodillas', 'cuenta', 'rodillas']);
    f.hp = f.maxHp * 0.4;
    expect(seen(4)).toEqual(['amago', 'sentencia', 'amago', 'sentencia']);
  });

  it('el golpe con retraso avisa durante todo lo que tarda', () => {
    const w = arena([{ kind: 'captain', dx: 100 }]);
    const f = w.foes[0]!;
    f.combo = nextPattern(f);
    f.beat = 2;
    startAttack(w, f, 'cut');
    expect(timing(w, f, 'cut').windup).toBe(ATTACKS.cut.windup + 30);
  });

  it('aguantar la cuenta entera en guardia lo deja vendido', () => {
    const w = duel();
    expect(until(w, shield, (e) => e.type === 'bare')).toBeDefined();
    expect(w.hero.hp).toBe(w.hero.maxHp);
    expect(w.foes[0]!.bare).toBeGreaterThan(60);
  });

  it('si te da por el camino, apenas se abre', () => {
    const w = duel();
    let taken = false;
    const late: Bot = (o) => { taken ||= o.hero.hp < o.hero.maxHp; return taken ? shield(o) : input(); };
    until(w, late, (e) => e.type === 'bare');
    expect(taken).toBe(true);
    expect(w.foes[0]!.bare).toBeLessThan(40);
  });

  it('un mazazo le corta la serie una vez, pero no dos seguidas', () => {
    const w = duel();
    const f = w.foes[0]!;
    const cut = (): string => { until(w, () => input(), (e) => e.type === 'pattern'); hurt(w, f, { id: 'heavy', fromX: w.hero.x, attacker: w.hero }); return f.state; };
    expect(cut()).toBe('down');
    f.cooldown = 0;
    expect(cut()).toBe('attack');
  });

  for (const [id, make] of [['callejon', newCampaign], ['trono', kingCampaign]] as const) {
    it(`${id}: contra el jefe, golpear y rodar no basta; leerle sí`, () => {
      const level = LEVELS[id];
      const seeds = Array.from({ length: 16 }, (_, i) => (i + 1) * 53);
      const wins = (bot: Bot): number => seeds.filter((s) => play(createWorld(s, { ...DEFAULT_TUNING }, level, setupRaid(make(), id), level.encounters.length - 1), bot, 0, 60 * 60 * 4).finished).length;
      expect(wins(dodger)).toBeLessThanOrEqual(6);
      expect(wins(roller('heavy'))).toBeLessThanOrEqual(3);
      expect(wins(reader)).toBeGreaterThanOrEqual(13);
    }, 60000);
  }
});
