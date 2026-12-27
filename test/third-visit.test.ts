import { describe, expect, it } from 'vitest';
import { flee, newCampaign, sanitizeCampaign, setupRaid, startOf, veteranCampaign, type Campaign } from '../src/campaign/campaign';
import { setState } from '../src/sim/fighter';
import { LEVELS } from '../src/sim/levels';
import { DEFAULT_TUNING, KINDS } from '../src/sim/tuning';
import type { World } from '../src/sim/types';
import { createWorld, retry } from '../src/sim/world';
import { arena, run } from './helpers';

const enter = (c: Campaign): World => createWorld(3, { ...DEFAULT_TUNING }, LEVELS.callejon, setupRaid(c, 'callejon'), startOf(c, 'callejon'));
const toFight = (w: World): World => { for (let i = 0; i < 900 && w.phase !== 'fight'; i++) run(w, 1, { x: 1 }); return w; };
const reopen = (c: Campaign): Campaign => sanitizeCampaign(JSON.parse(JSON.stringify(c)))!;
const shields = (w: World): number[] => w.foes.filter((f) => KINDS[f.kind].shield > 0).map((f) => f.shield);
const fourth = (): Campaign => ({ ...newCampaign(), halfway: { id: 'callejon', at: 3 }, searched: { callejon: 3 } });
const smash = (w: World): void => { for (const f of w.foes) if (KINDS[f.kind].shield > 0) f.shield = 0; };

describe('la tercera visita de quien lo probó', () => {
  it('el escudo roto sigue roto al huir, cerrar y volver', () => {
    const w = toFight(enter(fourth()));
    expect(shields(w).some((s) => s > 0)).toBe(true);
    smash(w);
    const c = reopen(flee(fourth(), w));
    const again = toFight(enter(c));
    expect(shields(again).every((s) => s === 0)).toBe(true);
    // Y también al caer en la segunda visita.
    setState(again.hero, 'dead'); again.hero.hp = 0; run(again, 2);
    retry(again);
    expect(shields(again).every((s) => s === 0)).toBe(true);
  });

  it('entrar y salir sin llegar a pelear no lo arregla', () => {
    const w = toFight(enter(fourth()));
    smash(w);
    const c = reopen(flee(fourth(), w));
    expect(reopen(flee(c, enter(c))).halfway).toEqual(c.halfway);
  });

  it('la puerta de la fortaleza no se arregla sola: ni al caer, ni al huir y volver', () => {
    const base = (): Campaign => ({ ...veteranCampaign(), halfway: { id: 'fortaleza', at: 2 }, searched: { fortaleza: 2 } });
    const go = (c: Campaign): World => toFight(createWorld(3, { ...DEFAULT_TUNING }, LEVELS.fortaleza, setupRaid(c, 'fortaleza'), startOf(c, 'fortaleza')));
    const gate = (w: World) => w.foes.find((f) => f.kind === 'gate')!;
    const w = go(base());
    expect(gate(w).hp).toBe(gate(w).maxHp);
    expect(reopen(flee(base(), w)).halfway).not.toHaveProperty('door');
    gate(w).hp = gate(w).maxHp * 0.3;
    setState(w.hero, 'dead'); w.hero.hp = 0; run(w, 2);
    retry(w);
    expect(gate(w).hp / gate(w).maxHp).toBeCloseTo(0.3);
    const again = go(reopen(flee(base(), w)));
    expect(gate(again).hp / gate(again).maxHp).toBeCloseTo(0.3);
  });

  it('sin romperlo, vuelve entero; y en la pelea siguiente no hay nada roto', () => {
    const w = toFight(enter(fourth()));
    expect(reopen(flee(fourth(), w)).halfway).toEqual({ id: 'callejon', at: 3 });
    smash(w);
    for (const f of w.foes) if (f.encounter === 3) setState(f, 'dead');
    run(w, 3);
    expect(flee(fourth(), w).halfway).toEqual({ id: 'callejon', at: 4 });
  });

  it('las caídas también se recuerdan: seguirán viniendo de uno en uno', () => {
    const w = toFight(enter(fourth()));
    for (let i = 0; i < 2; i++) { w.hero.hp = 0; run(w, 2); if (i < 1) retry(w); }
    const c = reopen(flee(fourth(), w));
    expect(c.halfway?.falls).toBe(2);
    expect(toFight(enter(c)).falls).toBe(2);
  });

  it('una partida manipulada no rompe nada', () => {
    const c = sanitizeCampaign({ ...fourth(), halfway: { id: 'callejon', at: 3, broken: ['x', -1, 99, 0], falls: 'mil' } })!;
    expect(c.halfway).toEqual({ id: 'callejon', at: 3, broken: [0] });
    toFight(enter(c));
  });

  it('en el rincón caben también los que te rodean', () => {
    for (const side of [-1, 1] as const) {
      const w = arena([{ kind: 'brute', dx: -side * 60 }, { kind: 'guard', dx: side * 40 }]);
      const [brute, guard] = w.foes;
      for (let i = 0; i < 500; i++) {
        run(w, 1, { x: side });
        brute!.x = w.hero.x - side * 60; guard!.x = w.hero.x + side * 30;
      }
      for (const f of [w.hero, brute!, guard!]) {
        const gap = side < 0 ? f.x - w.camX : w.camX + 960 - f.x;
        expect(gap).toBeGreaterThan(110);
      }
    }
  });
});
