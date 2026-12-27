import { describe, expect, it } from 'vitest';
import { Controls } from '../src/input';
import { forPad, namesOf, PAD, PadReader, type PadLike } from '../src/pad';
import { nearest } from '../src/ui/padNav';
import { hintFor, itemHint, lessonFor, moveList, tipList } from '../src/ui/hints';
import { gainOf, sanitizeVolume } from '../src/audio/volume';
import { kingCampaign, setupRaid } from '../src/campaign/campaign';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import { createWorld } from '../src/sim/world';

const pad = (down: number[] = [], axes = [0, 0, 0, 0]): PadLike => ({ id: 'Xbox Wireless Controller', axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })) });
const names = namesOf('Xbox 360 Controller');

describe('el mando', () => {
  it('avisa una vez de cada pulsación y mantiene el bloqueo', () => {
    const r = new PadReader();
    expect(r.read(pad([2])).pressed).toEqual(['light']);
    expect(r.read(pad([2])).pressed).toEqual([]);
    expect(r.read(pad([4])).block).toBe(true);
    expect(r.read(pad([4])).block).toBe(true);
    expect(r.read(pad([])).block).toBe(false);
  });

  it('todo lo que se puede hacer con el teclado se puede con el mando', () => {
    expect(new Set(Object.values(PAD))).toEqual(new Set(['dodge', 'grab', 'light', 'heavy', 'block', 'order', 'drink', 'item', 'cry']));
  });

  it('hace a la vez bloquear y pesado, bloquear y ligero, y moverse', () => {
    const r = new PadReader();
    const c = new Controls();
    const feed = (p: PadLike) => { const s = r.read(p); c.setPad(s.x, s.z, s.block, s.pressed); return c.sample(); };
    feed(pad([4]));
    expect(feed(pad([4, 3], [1, 0, 0, 0]))).toMatchObject({ block: true, heavy: true, x: 1 });
    feed(pad([4]));
    expect(feed(pad([4, 2]))).toMatchObject({ block: true, light: true });
    // Esquivar y, rodando, pesado: el salto.
    expect(feed(pad([0]))).toMatchObject({ dodge: true, block: false });
    expect(feed(pad([3]))).toMatchObject({ heavy: true });
    expect(feed(pad([5]))).toMatchObject({ order: true });
  });

  it('la palanca tiene holgura y la cruceta también mueve', () => {
    const r = new PadReader();
    expect(r.read(pad([], [0.2, 0.1, 0, 0]))).toMatchObject({ x: 0, z: 0, busy: false });
    expect(r.read(pad([14, 12]))).toMatchObject({ x: -1, z: -1 });
  });

  it('en los menús salta de uno en uno y sigue si se mantiene', () => {
    const r = new PadReader();
    expect(r.read(pad([13])).nav).toEqual(['down']);
    let more = 0;
    for (let i = 0; i < 23; i++) more += r.read(pad([13])).nav.length;
    expect(more).toBe(0);
    for (let i = 0; i < 30; i++) more += r.read(pad([13])).nav.length;
    expect(more).toBeGreaterThan(1);
  });

  it('reconoce los de PlayStation', () => { expect(namesOf('DualSense Wireless Controller (Vendor: 054c)').grab).toBe('○'); });

  it('los consejos nombran sus botones, y las frases siguen siendo frases', () => {
    expect(forPad('Q: un trago. L + K, y Espacio con I', names)).toBe('LT: un trago. LB + Y, y A con B');
    expect(forPad('Revienta la puerta. O a golpes pesados, con K', names)).toBe('Revienta la puerta. O a golpes pesados, con Y');
    for (const id of Object.keys(LEVELS) as LevelId[]) for (let i = 0; i < 6; i++) for (const t of [hintFor(id, i, false), lessonFor(id, i, false)]) {
      expect(forPad(t, names)).not.toMatch(/Espacio|(?<![\p{L}\d])[IJKLQF](?![\p{L}\d])/u);
    }
    const w = createWorld(1, { ...DEFAULT_TUNING }, LEVELS.shamar, setupRaid(kingCampaign(), 'shamar'));
    expect(forPad(moveList(w, false), names)).toContain('<dd>RB</dd>');
    expect(forPad(moveList(w, false) + tipList(w, false), names)).not.toMatch(/Espacio|W A S D/);
    expect(forPad(itemHint('veneno', false), names)).toContain('(RT)');
  });
});

it('el foco va a lo que queda en esa dirección, primero lo alineado', () => {
  const box = (x: number, y: number, w = 100, h = 40): DOMRect => ({ left: x, top: y, width: w, height: h, right: x + w, bottom: y + h }) as DOMRect;
  const all = [box(0, 50), box(110, 0), box(110, 60), box(0, 200)];
  expect(nearest(box(0, 0), all, 'right')).toBe(1);
  expect(nearest(box(0, 0), all, 'down')).toBe(0);
  expect(nearest(box(0, 0), all, 'left')).toBe(-1);
});

it('un volumen guardado a medias no deja mudo el juego', () => {
  expect(sanitizeVolume(null)).toEqual({ muted: false, fx: 1, music: 1, bed: 1 });
  expect(sanitizeVolume({ music: 0, fx: 7, bed: 'x', muted: true })).toEqual({ muted: true, fx: 1, music: 0, bed: 1 });
  expect(gainOf(0)).toBe(0); expect(gainOf(1)).toBe(1);
});
