import { describe, expect, it } from 'vitest';
import type { SimEvent } from '../src/sim/types';
import { NO_INPUT } from '../src/sim/world';
import { LAB_SCENES, LabStage, shuffled, tally } from '../src/ui/labScenes';

/** Una vuelta entera de una escena: lo que hacen el héroe y su rival, y qué ocurre. */
function play(id: string): { states: string[]; events: SimEvent[]; stage: LabStage; foe: string[] } {
  const scene = LAB_SCENES.find((s) => s.id === id)!;
  const stage = new LabStage(scene);
  const [states, events, foe] = [[] as string[], [] as SimEvent[], [] as string[]];
  for (let i = 0; i < scene.frames; i++) {
    expect(stage.step(NO_INPUT)).toBe(false);
    const h = stage.world.hero;
    const now = `${h.state}${h.attack ? ` ${h.attack} ${h.swing}` : ''}`;
    if (states.at(-1) !== now) states.push(now);
    events.push(...stage.world.events);
    const other = stage.world.foes[0]?.state;
    if (other && foe.at(-1) !== other) foe.push(other);
  }
  return { states, events, stage, foe };
}

describe('la sala de movimiento', () => {
  it('cada escena enseña lo que dice', () => {
    expect(play('salto').states.some((q) => q.startsWith('attack leap'))).toBe(true);
    expect(play('salto').events.some((e) => e.type === 'hit')).toBe(true);
    expect(play('escudo').states).toContain('attack bash 0');
    expect(play('molinete').states).toContain('attack whirl 0');
    expect(play('grito').events.some((e) => e.type === 'cry')).toBe(true);
    const kill = play('remate');
    expect(kill.states).toEqual(expect.arrayContaining(['reach', 'grab', 'finish']));
    expect(kill.events.some((e) => e.type === 'finisher')).toBe(true);
    expect(play('caer').states).toContain('down');
    expect(play('beber').states).toContain('drink');
    for (const id of ['guardia', 'lancero', 'mercenario']) {
      const { events, foe } = play(id);
      expect(foe, id).toEqual(expect.arrayContaining(['walk', 'attack']));
      expect(events.some((e) => e.type === 'block' || e.type === 'clang'), id).toBe(true);
    }
    expect(play('tumbar').foe).toEqual(expect.arrayContaining(['stagger', 'down']));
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
