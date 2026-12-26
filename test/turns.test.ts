import { describe, expect, it } from 'vitest';
import { Controls } from '../src/input';
import { startAttack } from '../src/sim/fighter';
import { step } from '../src/sim/world';
import type { World } from '../src/sim/types';
import { describe as tell, keysFor, Turns } from '../src/turns';
import { arena } from './helpers';

/** El modo por turnos sobre un mundo de prueba, con el mando de verdad. */
function table(w: World): Turns {
  const c = new Controls();
  return new Turns(() => w, c, () => step(w, c.sample()), () => '');
}

describe('modo por turnos', () => {
  it('nada se mueve hasta que se da una orden, y dura lo que se pide', () => {
    const w = arena([{ kind: 'guard', dx: 2000 }]);
    const t = table(w);
    const at = w.frame;
    t.look();
    expect(w.frame).toBe(at);
    const x = w.hero.x;
    expect(t.act('derecha 20').frames).toBe(20);
    expect(w.hero.x).toBeGreaterThan(x + 30);
  });

  it('encadena órdenes y al acabar suelta las teclas', () => {
    const w = arena([{ kind: 'guard', dx: 2000 }]);
    const t = table(w);
    expect(t.act('derecha 10, izquierda 10').frames).toBe(20);
    const x = w.hero.x;
    t.act('esperar 30');
    expect(Math.abs(w.hero.x - x)).toBeLessThan(12);
  });

  it('una palabra que no existe se explica', () => {
    expect(() => table(arena([])).act('volar 10')).toThrow(/No entiendo «volar»/);
  });

  it('«ir» se acerca, se alinea y, ya encima, no empuja', () => {
    const w = arena([{ kind: 'guard', dx: -300, z: 80 }]);
    const id = w.foes[0]!.id;
    expect(keysFor(w, [`ir:${id}`])).toEqual(['KeyA', 'KeyS']);
    expect(keysFor(w, [`huir:${id}`])).toEqual(['KeyD']);
    w.foes[0]!.x = w.hero.x + 50;
    w.foes[0]!.z = w.hero.z;
    w.hero.facing = 1;
    expect(keysFor(w, [`ir:${id}`, 'golpe'])).toEqual(['KeyJ']);
  });

  it('se corta cuando un enemigo levanta el arma, con el retraso de una persona', () => {
    const w = arena([{ kind: 'guard', dx: 80 }]);
    startAttack(w, w.foes[0]!, 'slash');
    const r = table(w).act('esperar 200');
    expect(r.warnings[0]).toMatchObject({ kind: 'amaga', id: w.foes[0]!.id });
    expect(r.frames).toBeGreaterThanOrEqual(13);
    expect(r.frames).toBeLessThan(200);
  });

  it('se corta al recibir daño aunque no se pidan avisos', () => {
    const w = arena([{ kind: 'guard', dx: 60 }]);
    startAttack(w, w.foes[0]!, 'slash');
    const r = table(w).act('esperar 200', { alert: false });
    expect(r.warnings).toEqual([]);
    expect(r.why[0]).toMatch(/te quitan \d+ de vida/);
  });

  it('no cuenta lo que no se ve', () => {
    const w = arena([{ kind: 'guard', dx: 100 }, { kind: 'archer', dx: 2000 }, { kind: 'bandit', dx: 200 }]);
    w.foes[2]!.hidden = true;
    const text = tell(w);
    expect(text).toContain('Guardia');
    expect(text).not.toContain('Arquero');
    expect(text).not.toContain('Bandido');
    // La vida ajena solo sale un rato después de cada golpe, como en pantalla.
    expect(text).not.toMatch(/vida \d+ %/);
  });
});
