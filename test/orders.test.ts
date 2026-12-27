import { describe, expect, it } from 'vitest';
import { flee, kingCampaign, menAt, ranksAt, setupRaid, settle, outcomeOf, TROOP_IDS, type TroopId } from '../src/campaign/campaign';
import { forces } from '../src/sim/allies';
import { LEVELS, type LevelId } from '../src/sim/levels';
import type { Input, World } from '../src/sim/types';
import { createWorld, NEXT_ORDER, NO_INPUT, step } from '../src/sim/world';
import { sanitizeScreen } from '../src/render/look';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import { reader } from './bots';

const cast = (id: LevelId, troop: TroopId, c = kingCampaign()): World => createWorld(5, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(c, id, null, troop));

describe('las cuentas de la tropa', () => {
  for (const id of ['shamar', 'shamu', 'trono'] as const) for (const t of TROOP_IDS) {
    it(`${id}, ${t}: lo que dice el mapa es lo que entra, y nadie aparece ni desaparece`, () => {
      const c = kingCampaign();
      c.fallen = { [t]: 2 };
      const w = cast(id, t, c);
      const total = menAt(c, id, t);
      const { up, reserve, gone } = ranksAt(c, id, t);
      expect(up + reserve).toBe(total);
      expect(gone).toBe(2);
      let seen = false;
      for (let i = 0; i < 9000 && w.phase !== 'choice' && w.phase !== 'end' && w.phase !== 'dead'; i++) {
        step(w, reader(w));
        const f = forces(w);
        // Entran al empezar la primera pelea; hasta entonces vienen de camino.
        if (f.late || w.phase !== 'fight') continue;
        // Los guardias a los que sueltas y quien lleva el estandarte no salen de esas cuentas.
        const freed = w.allies.filter((a) => a.sworn && !['dead', 'gone'].includes(a.state)).length;
        expect(f.up - freed + f.reserve + f.lost - w.stats.others).toBe(total);
        if (!seen) { seen = true; expect(f.up - freed).toBe(up); }
      }
      expect(seen).toBe(true);
    });
  }

  it('al volver faltan los que han caído de esa tropa, y no el abanderado', () => {
    const c = kingCampaign();
    const w = cast('shamar', 'dragones', c);
    w.encounter = 1; w.stats.lost = 3; w.stats.others = 1;
    expect(flee(c, w).fallen.dragones).toBe(2);
    w.ending = 'killed';
    expect(settle(c, outcomeOf(w)).campaign.fallen.dragones).toBe(2);
  });

  it('O manda la orden que se anuncia', () => {
    const w = cast('shamar', 'dragones');
    for (let i = 0; i < 3; i++) {
      const next = NEXT_ORDER[w.order];
      const o: Input = { ...NO_INPUT, order: true };
      step(w, o);
      expect(w.order).toBe(next);
      for (let k = 0; k < 40; k++) step(w, NO_INPUT);
    }
  });
});

it('una partida de siempre llena la pantalla sin perder sus ajustes', () => {
  expect(sanitizeScreen({ shake: 0, intense: false, quality: 'baja' }, false)).toEqual({ shake: 0, intense: false, quality: 'baja', fill: true });
  expect(sanitizeScreen({ fill: false }, true).fill).toBe(false);
});
