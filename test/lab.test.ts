import { describe, expect, it } from 'vitest';
import type { SimEvent } from '../src/sim/types';
import { NO_INPUT } from '../src/sim/world';
import { LAB_SCENES, LabStage, shuffled, tally } from '../src/ui/labScenes';

/** Una vuelta entera de una escena: por dónde pasa el héroe y qué ocurre. */
function play(id: string): { states: string[]; events: SimEvent[]; stage: LabStage; xs: number[]; zs: number[] } {
  const scene = LAB_SCENES.find((s) => s.id === id)!;
  const stage = new LabStage(scene);
  const [states, events, xs, zs] = [[] as string[], [] as SimEvent[], [] as number[], [] as number[]];
  for (let i = 0; i < scene.frames; i++) {
    expect(stage.step(NO_INPUT)).toBe(false);
    const h = stage.world.hero;
    const now = `${h.state}${h.attack ? ` ${h.attack} ${h.swing}` : ''}`;
    if (states.at(-1) !== now) states.push(now);
    events.push(...stage.world.events);
    xs.push(h.x); zs.push(h.z);
  }
  return { states, events, stage, xs, zs };
}

describe('la sala de movimiento', () => {
  it('cada escena enseña lo que dice', () => {
    expect(play('andar').states).toEqual(['idle', 'walk', 'idle', 'walk', 'idle']);
    const turn = play('giro');
    expect(Math.max(...turn.xs) - turn.xs[0]!).toBeGreaterThan(80);
    expect(Math.min(...play('fondo').zs)).toBeLessThan(20);
    expect(play('tajos').states.filter((s) => s.startsWith('attack'))).toEqual(['attack light 0', 'attack light 1', 'attack light 2']);
    expect(play('pesado').events.some((e) => e.type === 'hit' && e.heavy)).toBe(true);
    const parry = play('parar');
    expect(parry.events.some((e) => e.type === 'block' || e.type === 'clang')).toBe(true);
    expect(parry.states.some((s) => s.startsWith('attack light'))).toBe(true);
    expect(parry.states).not.toContain('stagger');
    expect(play('rodar').states.filter((s) => s === 'dodge' || s.startsWith('attack roll')).slice(0, 2)).toEqual(['dodge', 'attack roll 0']);
    expect(play('encajar').states).toContain('stagger');
  });
  it('acaba quieto, vuelve a empezar igual y no se queda sin rival', () => {
    for (const s of LAB_SCENES) {
      const { stage, states } = play(s.id);
      expect(states.at(-1), s.id).toBe('idle');
      expect(stage.step(NO_INPUT)).toBe(true);
      expect(stage.world.foes.length).toBe(s.foe ? 1 : 0);
    }
  });
  it('a mando no se acaba nunca', () => {
    const stage = new LabStage(null);
    for (let i = 0; i < 1500; i++) stage.step({ ...NO_INPUT, light: i % 30 === 0, x: i % 200 < 100 ? 1 : 0 });
    expect(stage.world.hero.hp).toBe(stage.world.hero.maxHp);
    expect(stage.world.foes.length).toBe(1);
    expect(stage.world.phase).toBe('fight');
  });
  it('cuenta los votos sin que el lado engañe', () => {
    expect(tally(['A', 'B', 'igual', null], [true, true, false, false])).toEqual({ nuevo: 1, antes: 1, igual: 1 });
    expect(shuffled(() => 0.1)).toEqual(LAB_SCENES.map(() => true));
  });
});
