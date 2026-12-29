import { describe, expect, it } from 'vitest';
import type { SimEvent } from '../src/sim/types';
import { NO_INPUT } from '../src/sim/world';
import { LAB_SCENES, LabStage, shuffled, tally } from '../src/ui/labScenes';

/** Una vuelta entera de una escena: lo que hacen el héroe y su rival, con qué golpes, y qué ocurre. */
function play(id: string): { states: string[]; events: SimEvent[]; stage: LabStage; foe: string[]; blows: string[] } {
  const scene = LAB_SCENES.find((s) => s.id === id)!;
  const stage = new LabStage(scene);
  const [states, events, foe, blows] = [[] as string[], [] as SimEvent[], [] as string[], [] as string[]];
  for (let i = 0; i < scene.frames; i++) {
    expect(stage.step(NO_INPUT)).toBe(false);
    const h = stage.world.hero;
    const now = `${h.state}${h.attack ? ` ${h.attack} ${h.swing}` : ''}`;
    if (states.at(-1) !== now) states.push(now);
    events.push(...stage.world.events);
    const other = stage.world.foes[0]?.state;
    const blow = stage.world.foes[0]?.attack;
    if (blow && blows.at(-1) !== blow) blows.push(blow);
    if (other && foe.at(-1) !== other) foe.push(other);
  }
  return { states, events, stage, foe, blows };
}

describe('la sala de movimiento', () => {
  it('cada escena enseña lo que dice', () => {
    for (const id of ['lobo', 'arana', 'serpiente', 'hierro', 'cuerpo']) {
      const { events, foe, blows } = play(id);
      expect(foe.slice(0, 2), id).toEqual(['walk', 'attack']);
      expect(blows.at(-1), id).toBe(LAB_SCENES.find((s) => s.id === id)!.foe!.blow);
      expect(events.some((e) => e.type === 'block' || e.type === 'hit'), id).toBe(true);
    }
    for (const id of ['salto', 'hilo', 'cola', 'demonio', 'cabeza']) {
      const { states, blows } = play(id);
      expect(blows[0], id).toBe(LAB_SCENES.find((s) => s.id === id)!.foe!.blow);
      expect(states.some((q) => q === 'stagger' || q === 'down'), id).toBe(true);
    }
    for (const id of ['guardia', 'bandido', 'cultista', 'yara', 'simio']) expect(play(id).foe[0], id).toBe('walk');
    expect(play('correr').states).toContain('walk');
    expect(play('tumbar').foe).toEqual(expect.arrayContaining(['stagger', 'down']));
    expect(play('derrumbe').foe.at(-1)).toBe('dead');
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
