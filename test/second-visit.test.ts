import { describe, expect, it } from 'vitest';
import { flee, newCampaign, outcomeOf, sanitizeCampaign, settle, setupRaid, startOf } from '../src/campaign/campaign';
import { comingAt, covered, windingUp } from '../src/render/crowd';
import { LEVELS } from '../src/sim/levels';
import { DEFAULT_TUNING, KINDS, RULES } from '../src/sim/tuning';
import { setState } from '../src/sim/fighter';
import type { World } from '../src/sim/types';
import { createWorld } from '../src/sim/world';
import type { Campaign } from '../src/campaign/campaign';
import { arena, press, run } from './helpers';

const enter = (c: Campaign): World => createWorld(3, { ...DEFAULT_TUNING }, LEVELS.callejon, setupRaid({ ...c, taught: true }, 'callejon'), startOf(c, 'callejon'));
/** Entra en la pelea que toca y la gana: los `yield` primeros se rinden. */
function win(w: World, yields = 0): number {
  for (let i = 0; i < 900 && w.phase !== 'fight'; i++) run(w, 1, { x: 1 });
  const foes = w.foes.filter((f) => f.encounter === w.encounter);
  foes.forEach((f, i) => { f.mood = i < yields ? 'surrender' : f.mood; setState(f, i < yields ? 'surrender' : 'dead'); });
  const before = w.stats.purse;
  run(w, 2);
  expect(w.phase).toBe('walk');
  return w.stats.purse - before;
}

describe('la segunda visita de quien lo probó', () => {
  it('tumbado contra el borde se le ve entero', () => {
    for (const side of [-1, 1] as const) {
      const w = arena([{ kind: 'guard', dx: -side * 300 }]);
      run(w, 400, { x: side });
      const gap = (): number => (side < 0 ? w.hero.x - w.camX : w.camX + 960 - w.hero.x);
      expect(gap()).toBeGreaterThan(100);
      w.hero.facing = -side as 1 | -1;
      setState(w.hero, 'down', 200);
      run(w, 60);
      expect(gap()).toBeGreaterThan(180);
    }
  });

  it('un trago pedido en el suelo se bebe al levantarse', () => {
    const w = arena([{ kind: 'guard', dx: 400 }]);
    w.hero.hp = 40; w.wine = 1;
    setState(w.hero, 'down', 90);
    press(w, { drink: true }, 150);
    expect([w.wine, w.hero.hp]).toEqual([0, 40 + RULES.wineHeal]);
  });

  it('si no hay hueco para beber, se dice', () => {
    const w = arena([{ kind: 'guard', dx: 400 }]);
    w.hero.hp = 40; w.wine = 1;
    setState(w.hero, 'attack', 200); w.hero.attack = 'heavy';
    expect(press(w, { drink: true }, RULES.drinkBuffer + 2).some((e) => e.type === 'cantDrink')).toBe(true);
    expect(w.wine).toBe(1);
  });

  it('las peleas del camino dan monedas, y quien se rinde paga el doble', () => {
    const two = 2 * KINDS.guard.coins!;
    expect(win(enter(newCampaign()))).toBe(two);
    expect(win(enter(newCampaign()), 1)).toBe(two + KINDS.guard.coins!);
  });

  it('al huir te las quedas, y cada pelea paga una vez', () => {
    const w = enter(newCampaign());
    const won = win(w) + win(w);
    const c = flee(newCampaign(), w);
    expect(c.gold).toBe(newCampaign().gold + won);
    expect(c.searched.callejon).toBe(2);
    expect(sanitizeCampaign(JSON.parse(JSON.stringify(c)))!.searched).toEqual({ callejon: 2 });
    // Aunque otra huida borre por dónde ibas, lo cobrado está cobrado.
    const again = enter({ ...c, halfway: null });
    expect([win(again), win(again)]).toEqual([0, 0]);
    expect(win(again)).toBeGreaterThan(0);
  });

  it('a quien ya iba por la cuarta se le abona lo peleado', () => {
    const { searched, ...old } = { ...newCampaign(), gold: 5, halfway: { id: 'callejon' as const, at: 3 } };
    expect(searched).toEqual({});
    const c = sanitizeCampaign(old)!;
    // Solo cuentan las peleas: por la tercera ya se puede pasar sin pelear.
    expect(c.gold).toBeGreaterThanOrEqual(15);
    expect(c.searched).toEqual({ callejon: 3 });
    // Y solo una vez.
    expect(sanitizeCampaign(JSON.parse(JSON.stringify(c)))!.gold).toBe(c.gold);
  });

  it('al terminar se suman al botín, y en el repaso ya no hay', () => {
    const w = enter(newCampaign());
    const won = win(w);
    w.ending = 'spared';
    const r = settle(newCampaign(), outcomeOf(w));
    expect(r.pay.find((p) => p.label === 'Monedas del camino')?.gold).toBe(won);
    expect(win(enter(r.campaign))).toBe(0);
  });

  it('todo golpe se anuncia con el aro encendido, y la mayoría, antes, con el fino', () => {
    const w = createWorld(11, { ...DEFAULT_TUNING }, LEVELS.callejon, { ...setupRaid(newCampaign(), 'callejon'), maxHp: 9999 }, 3);
    run(w, 200, { x: 1 });
    let hits = 0;
    let early = 0;
    for (let i = 0; i < 3000; i++) {
      const marked = new Set(w.foes.filter(comingAt).map((f) => f.id));
      const calm = new Set(w.foes.filter((f) => f.state !== 'attack').map((f) => f.id));
      run(w, 1);
      for (const f of w.foes) {
        if (f.state !== 'attack' || !calm.has(f.id)) continue;
        hits++;
        if (marked.has(f.id)) early++;
        expect(windingUp(w, f)).not.toBeNull();
      }
    }
    expect(hits).toBeGreaterThan(5);
    expect(early / hits).toBeGreaterThan(0.5);
  });

  it('se sabe cuándo un cuerpo tapa al héroe', () => {
    const w = arena([{ kind: 'brute', dx: 10, z: 60 }]);
    expect(covered(w)).toBe(1);
    w.foes[0]!.z = 40;
    expect(covered(w)).toBe(0);
    w.foes[0]!.z = 60; w.foes[0]!.x = w.hero.x + 120;
    expect(covered(w)).toBe(0);
  });
});
