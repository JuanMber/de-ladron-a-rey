import { describe, expect, it } from 'vitest';
import type { Lamp } from '../src/render/blaze';
import { aim, Lens } from '../src/render/lens';
import { litBy } from '../src/render/light';
import { LENS, MOODS, Pace, PACE, sanitizeScreen, screenDefaults } from '../src/render/look';
import { LEVELS } from '../src/sim/levels';
import { createWorld, step, VIEW_W } from '../src/sim/world';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import { input } from './helpers';

describe('Aspecto', () => {
  it('cada escenario tiene su aire', () => {
    expect(Object.keys(MOODS).sort()).toEqual(Object.keys(LEVELS).sort());
    for (const m of Object.values(MOODS)) {
      // Con más velo se pierden las figuras.
      expect(m.veil).toBeLessThanOrEqual(0.25);
      expect(m.wet).toBeGreaterThanOrEqual(0);
      expect(m.wet).toBeLessThanOrEqual(1);
    }
  });

  it('un fuego alumbra más de cerca, y por su lado', () => {
    const fire: Lamp = { x: 500, y: 300, r: 260, power: 1, hue: 'fire' };
    const [near, far] = [litBy([fire], 440, 330), litBy([fire], 300, 330)];
    expect(near.k).toBeGreaterThan(far.k);
    expect(near.side).toBeGreaterThan(0);
    expect(litBy([fire], 560, 330).side).toBeLessThan(0);
    expect(litBy([fire], 1200, 330).k).toBe(0);
  });
});

describe('Cámara', () => {
  it('mira por delante al andar y no deja fuera al héroe', () => {
    const w = createWorld(7, DEFAULT_TUNING);
    w.phase = 'walk';
    w.hero.facing = 1;
    expect(aim(w)).toBe(LENS.ahead);
    w.hero.facing = -1;
    expect(aim(w)).toBe(-LENS.behind);
  });

  it('nunca se sale del nivel ni se aparta más de lo previsto', () => {
    const w = createWorld(7, DEFAULT_TUNING);
    const lens = new Lens();
    let last = lens.x(w);
    for (let i = 0; i < 1500; i++) {
      step(w, input({ x: i % 400 < 330 ? 1 : -1 }));
      const cam = w.camX;
      lens.step(w);
      const x = lens.x(w);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(w.level.width - VIEW_W);
      expect(Math.abs(x - w.camX)).toBeLessThanOrEqual(LENS.sway + 1);
      expect(w.camX).toBe(cam);
      expect(Math.abs(x - last)).toBeLessThan(12);
      last = x;
    }
  });
});

describe('Ajustes de pantalla', () => {
  it('respeta a quien pide menos movimiento', () => {
    expect(screenDefaults(true)).toMatchObject({ shake: 0, intense: false });
    expect(screenDefaults(false)).toMatchObject({ shake: 1, intense: true });
  });

  it('lo guardado a medias o roto no estropea nada', () => {
    const base = screenDefaults(false);
    for (const raw of [null, 3, 'x', [], {}, { shake: 7, intense: 'si', quality: 'ultra' }]) expect(sanitizeScreen(raw, false)).toEqual(base);
    expect(sanitizeScreen({ shake: 0.5, quality: 'baja' }, false)).toEqual({ shake: 0.5, intense: true, quality: 'baja', fill: true });
  });

  it('en automática baja si va a tirones, y no por un parón suelto', () => {
    const [slow, hiccup] = [new Pace(), new Pace()];
    const s = screenDefaults(false);
    for (let i = 0; i < PACE.frames; i++) { slow.tick(40); hiccup.tick(i === 50 ? 2000 : 16); }
    expect(slow.fine(s)).toBe(false);
    expect(hiccup.fine(s)).toBe(true);
    expect(slow.fine({ ...s, quality: 'alta' })).toBe(true);
    expect(hiccup.fine({ ...s, quality: 'baja' })).toBe(false);
  });

  it('si va muy lento no espera tanto, pero la carga de una incursión no cuenta como lentitud', () => {
    const [crawl, loading] = [new Pace(), new Pace()];
    const s = screenDefaults(false);
    for (let i = 0; i < PACE.early; i++) { crawl.tick(130); loading.tick(i < 3 ? 240 : 16); }
    expect(crawl.fine(s)).toBe(false);
    expect(loading.fine(s)).toBe(true);
  });
});
