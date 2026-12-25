import { describe, expect, it } from 'vitest';
import { hurt, kill } from '../src/sim/fighter';
import { bodyOf, headOf, isHeadless, LOW } from '../src/sim/severed';
import { RULES } from '../src/sim/tuning';
import type { Fighter, World } from '../src/sim/types';
import { arena, press, run } from './helpers';

/** Tsotha-lanti recién decapitado, con el héroe a salvo. */
function severed(): { w: World; body: Fighter; head: Fighter } {
  const w = arena([{ kind: 'warlock', dx: 200 }]);
  w.hero.hp = w.hero.maxHp = 1e6;
  kill(w, w.foes[0]!, 'blade');
  const body = bodyOf(w)!;
  const head = headOf(w)!;
  return { w, body, head };
}

describe('Tsotha-lanti sin cabeza', () => {
  it('al caer pierde la cabeza y sigue peleando', () => {
    const { w, body, head } = severed();
    expect(isHeadless(body)).toBe(true);
    expect([body.state, body.hp > 0, head.hp > 0]).toEqual(['stagger', true, true]);
    expect(w.events.some((e) => e.type === 'behead')).toBe(true);
    run(w, 200);
    expect(w.phase).toBe('fight');
    expect(w.foes.filter((f) => f.kind === 'severed')).toHaveLength(1);
  });

  it('en lo alto no se la alcanza; baja para atacar', () => {
    const { w, head } = severed();
    body(w).cooldown = 1e6;
    head.cooldown = 1e6;
    run(w, 160);
    expect(head.lift).toBeGreaterThan(RULES.overhead);
    head.x = w.hero.x + 60; head.z = w.hero.z;
    const before = head.hp;
    press(w, { light: true }, 20);
    expect(head.hp).toBe(before);
    head.cooldown = 0;
    let low = Infinity;
    for (let i = 0; i < 400; i++) { run(w, 1); low = Math.min(low, head.lift); }
    expect(low).toBeLessThan(LOW + 15);
  });

  it('tumbar el cuerpo no acaba con él, pero hace bajar la cabeza', () => {
    const { w, body, head } = severed();
    run(w, 160);
    kill(w, body, 'blade');
    expect(body.state).toBe('down');
    run(w, 120);
    expect(head.lift).toBeLessThan(RULES.overhead);
    expect(Math.abs(head.x - body.x)).toBeLessThan(60);
    run(w, RULES.headlessRest);
    expect([body.state === 'down', body.hp > 0, w.phase]).toEqual([false, true, 'fight']);
  });

  it('muerta la cabeza, el cuerpo cae de rodillas y se le puede rematar', () => {
    const { w, body, head } = severed();
    run(w, 100);
    hurt(w, head, { id: 'heavy', fromX: w.hero.x, attacker: w.hero, damage: 999 });
    kill(w, head, 'blade');
    run(w, 60);
    expect([head.state, head.lift, body.state, w.phase]).toEqual(['dead', 0, 'kneel', 'choice']);
    press(w, { grab: true });
    run(w, 250);
    expect([w.ending, w.phase, body.state]).toEqual(['killed', 'end', 'finished']);
  });

  it('el cuerpo no ve: solo va a donde te oye', () => {
    const { w, body, head } = severed();
    head.cooldown = 1e6;
    run(w, 120);
    body.x = w.hero.x + 380; body.z = w.hero.z; body.heard = null; body.cooldown = 0;
    // Quieto, no te encuentra.
    for (let i = 0; i < 120; i++) { run(w, 1); const at = bodyOf(w)!.heard; if (at) expect(at.x).not.toBe(w.hero.x); }
    for (let i = 0; i < 40; i++) press(w, { x: i % 2 ? 1 : -1 });
    const heard = bodyOf(w)!.heard;
    expect(Math.abs(heard!.x - w.hero.x)).toBeLessThan(80);
  });
});

const body = (w: World): Fighter => bodyOf(w)!;
