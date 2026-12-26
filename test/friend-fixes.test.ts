import { describe, expect, it } from 'vitest';
import { flee, newCampaign, refusal, sanitizeCampaign, settle, outcomeOf, startOf, setupRaid } from '../src/campaign/campaign';
import { windingUp } from '../src/render/crowd';
import { LEVELS } from '../src/sim/levels';
import { DEFAULT_SETUP, DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import { startAttack } from '../src/sim/fighter';
import { createWorld, resumeAt, retry } from '../src/sim/world';
import { arena, press, run } from './helpers';

const at = (n: number, seed = 5) => createWorld(seed, { ...DEFAULT_TUNING }, LEVELS.callejon, DEFAULT_SETUP, n);

describe('lo que pidió quien lo probó', () => {
  it('el héroe no asoma por el borde mientras la cámara se desliza', () => {
    const w = arena([{ kind: 'guard', dx: 300 }]);
    for (let i = 0; i < 260; i++) { run(w, 1, { x: -1 }); expect(w.hero.x - w.camX).toBeGreaterThanOrEqual(58); }
    for (let i = 0; i < 500; i++) { run(w, 1, { x: 1 }); expect(w.hero.x - w.camX).toBeLessThanOrEqual(960 - 58); }
  });

  it('el escudo roto sigue roto al levantarse', () => {
    const w = at(2);
    run(w, 200, { x: 1 });
    const brute = w.foes.find((f) => f.kind === 'brute')!;
    brute.shield = 0;
    w.hero.hp = 0; run(w, 5); retry(w);
    const again = w.foes.filter((f) => f.encounter === 2);
    expect(again.length).toBe(2);
    expect(again.find((f) => f.kind === 'brute')!.shield).toBe(0);
    // Y si no lo rompiste, entero.
    const o = at(2);
    run(o, 200, { x: 1 }); o.hero.hp = 0; run(o, 5); retry(o);
    expect(o.foes.find((f) => f.kind === 'brute' && f.encounter === 2)!.shield).toBeGreaterThan(0);
  });

  it('romper un escudo devuelve aliento', () => {
    const w = arena([{ kind: 'brute', dx: 90 }]);
    w.foes[0]!.shield = 10;
    w.hero.stamina = 20;
    const seen = press(w, { heavy: true }, 34);
    expect(seen.some((e) => e.type === 'shieldBreak')).toBe(true);
    expect(w.hero.exhausted).toBe(false);
    expect(w.hero.stamina).toBeGreaterThanOrEqual(RULES.recoverAt);
  });

  it('sin escudo propio, quien va a pegar espera si acabas de encajar un golpe', () => {
    const w = arena([{ kind: 'guard', dx: -80 }]);
    const f = w.foes[0]!;
    f.cooldown = 0; f.engaged = 2;
    w.hero.sinceHit = 0;
    run(w, RULES.beat - 5);
    expect(f.state).not.toBe('attack');
    run(w, 60);
    expect(f.attack ?? f.state).not.toBe('idle');
  });

  it('beber: ni a medias ni de más', () => {
    const w = arena([]);
    w.phase = 'walk'; w.wine = 2;
    expect(press(w, { drink: true }, 3).some((e) => e.type === 'sated')).toBe(true);
    expect(w.wine).toBe(2);
    w.hero.hp = 30;
    press(w, { drink: true }, 60);
    expect([w.wine, w.hero.hp]).toEqual([1, 30 + RULES.wineHeal]);
    const o = arena([{ kind: 'guard', dx: 80 }]);
    o.wine = 1; o.hero.hp = 60;
    startAttack(o, o.foes[0]!, 'slash'); o.foes[0]!.t = 20;
    const seen = press(o, { drink: true }, 40);
    expect(seen.some((e) => e.type === 'spilt')).toBe(true);
    expect(o.wine).toBe(1);
  });

  it('pedir vino en mitad de un golpe no se pierde', () => {
    const w = arena([]);
    w.phase = 'walk'; w.wine = 1; w.hero.hp = 40;
    press(w, { heavy: true }, 28);
    press(w, { drink: true }, 90);
    expect(w.wine).toBe(0);
  });

  it('huir guarda la pelea en la que ibas, y terminar la incursión la borra', () => {
    const c = newCampaign();
    const w = at(3);
    const back = flee(c, w);
    expect(back.halfway).toEqual({ id: 'callejon', at: 3 });
    expect(startOf(back, 'callejon')).toBe(3);
    expect(startOf(back, 'caravana')).toBe(0);
    const again = createWorld(1, { ...DEFAULT_TUNING }, LEVELS.callejon, setupRaid(back, 'callejon'), startOf(back, 'callejon'));
    run(again, 160, { x: 1 });
    expect([again.encounter, again.phase]).toEqual([3, 'fight']);
    again.ending = 'spared';
    expect(settle(back, outcomeOf(again)).campaign.halfway).toBeNull();
    expect(sanitizeCampaign(JSON.parse(JSON.stringify(back)))!.halfway).toEqual(back.halfway);
    expect(sanitizeCampaign({ ...back, halfway: { id: 'nada', at: 'x' } })!.halfway).toBeNull();
  });

  it('se puede retomar cualquier incursión por cualquier pelea', () => {
    for (const level of Object.values(LEVELS)) for (let i = 0; i < level.encounters.length; i++) {
      const w = createWorld(3, { ...DEFAULT_TUNING }, level, { ...DEFAULT_SETUP, maxHp: 9999 }, i);
      expect(level.encounters[resumeAt(level, i)]!.wait, level.id).toBeFalsy();
      run(w, 200, { x: 1 });
      expect(['fight', 'prowl', 'choice'], `${level.id} ${i}`).toContain(w.phase);
      expect(w.hero.x - w.camX).toBeGreaterThan(40);
    }
  });

  it('se sabe quién arma el golpe y si tumba', () => {
    const w = arena([{ kind: 'brute', dx: -90 }]);
    const f = w.foes[0]!;
    expect(windingUp(w, f)).toBeNull();
    startAttack(w, f, 'smash'); f.t = 24;
    expect(windingUp(w, f)).toMatchObject({ red: true });
  });

  it('la forja dice por qué no hace falta', () => expect(refusal(newCampaign(), 'repair')).toContain('no se mella'));
});
