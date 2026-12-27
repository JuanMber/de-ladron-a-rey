import { describe, expect, it } from 'vitest';
import { kingCampaign, newCampaign, NODES, setupRaid, veteranCampaign, type Campaign } from '../src/campaign/campaign';
import { choreAt, hitchAt } from '../src/sim/chores';
import { createFighter } from '../src/sim/fighter';
import { mark, marked } from '../src/sim/goals';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { CROWD, DEFAULT_TUNING, KINDS } from '../src/sim/tuning';
import type { Spot, World } from '../src/sim/types';
import { createWorld, handAt } from '../src/sim/world';
import { choreWord, hitchWord } from '../src/render/chores';
import { arena, press, run } from './helpers';

const camp = (id: LevelId): Campaign => ({ ladron: newCampaign, mercenario: veteranCampaign, rey: kingCampaign })[NODES.find((n) => n.id === id)!.stage]();

/** Lo que solo se hace en su propia pelea. El escudo está más allá de donde empieza la última. */
const hot = (s: Spot): boolean => s.when === 'fight' || s.kind === 'mirror';
/** Delante de cada cosa, en el momento en que toca y sin nadie que estorbe. */
function before(id: LevelId, s: Spot): World {
  const setup = { ...setupRaid(camp(id), id, null), stash: { weapon: 'sword' as const, uses: Infinity, wine: 1, bag: [] }, bag: [] };
  const w = createWorld(5, { ...DEFAULT_TUNING }, LEVELS[id], setup);
  w.foes = [];
  w.allies = [];
  w.phase = hot(s) ? 'fight' : 'walk';
  w.encounter = hot(s) || s.id === 'paga' ? s.of : Math.min(LEVELS[id].encounters.length - 1, s.of + 1);
  // Con un enemigo lejos y quieto, la pelea no se da por acabada.
  if (w.phase === 'fight') { const f = createFighter(w.nextId++, 'guard', s.x + 420, 100, w.encounter); f.cooldown = 1e6; w.foes.push(f); }
  mark(w, 'llaves', 0);
  if (s.id === 'paga') mark(w, 'calma', s.of - 1);
  w.camX = w.lockX = w.arena = s.x - 400;
  Object.assign(w.hero, { x: s.x, z: 12, hp: 1000, maxHp: 1000 });
  return w;
}
const SPOTS = (Object.keys(LEVELS) as LevelId[]).flatMap((id) => (LEVELS[id].spots ?? []).map((s) => [id, s.id, s] as const));

describe('lo que se hace con las manos', () => {
  it.each(SPOTS)('%s, %s: se anuncia, se hace y deja huella una sola vez', (id, name, spot) => {
    const w = before(id, spot);
    expect(choreAt(w)?.id).toBe(name);
    expect(choreWord(w)).not.toBe('');
    const seen = press(w, { grab: true }, spot.need + 10);
    expect(seen.filter((e) => e.type === 'took')).toHaveLength(1);
    expect(marked(w, name)).toBe(true);
    // Hecho está: ni rótulo, ni segunda vez.
    Object.assign(w.hero, { x: spot.x, z: 12 });
    expect(choreAt(w)?.id).not.toBe(name);
    expect(press(w, { grab: true }, spot.need + 10).some((e) => e.type === 'took' && e.spot === name)).toBe(false);
  });

  it.each(SPOTS)('%s, %s: desde el borde de la calle dice qué falta, en pantalla y al pulsar', (id, _name, spot) => {
    const w = before(id, spot);
    w.hero.z = 95;
    expect(choreAt(w)).toBeNull();
    expect(hitchAt(w)?.why).toBe('deep');
    expect(hitchWord(w)).toMatch(/más al fondo/);
    expect(press(w, { grab: true }, 20).find((e) => e.type === 'snag')).toMatchObject({ why: 'deep' });
  });

  it('a un paso de la puerta señala hacia dónde; en plena pelea, que primero caigan', () => {
    const door = LEVELS.alcoba.spots![0]!;
    const w = before('alcoba', door);
    w.hero.x = door.x + 100;
    expect(hitchWord(w)).toBe('La puerta: más cerca ←');
    w.hero.x = door.x;
    w.phase = 'fight';
    w.encounter = 0;
    w.foes.push(Object.assign(createFighter(w.nextId++, 'guard', door.x + 400, 100, 0), { cooldown: 1e6 }));
    expect(hitchWord(w)).toBe('');
    expect(press(w, { grab: true }, 20).find((e) => e.type === 'snag')).toMatchObject({ why: 'foes' });
  });

  it('con alguien delante y algo que hacer, el rótulo dice lo que hará la mano', () => {
    const fire = LEVELS.torre.spots!.find((s) => s.id === 'fuego2')!;
    const w = before('torre', fire);
    w.phase = 'fight';
    w.encounter = fire.of;
    const foe = Object.assign(createFighter(w.nextId++, 'guard', w.hero.x + 40, 12, 1), { cooldown: 1e6, facing: -1 });
    w.foes = [foe];
    w.hero.facing = 1;
    // Entero, no estorba: la mano va al fuego.
    expect(handAt(w)).toHaveProperty('chore');
    expect(choreWord(w)).toBe('Apagar el fuego verde');
    press(w, { grab: true });
    expect(w.hero.state).toBe('toil');
    // A punto de caer, es él quien importa.
    run(w, 5, { x: -0.5 });
    Object.assign(w.hero, { state: 'idle', x: fire.x, facing: 1, vx: 0 });
    Object.assign(foe, { hp: 1, x: fire.x + 40, z: w.hero.z, state: 'idle' });
    expect(handAt(w)).toHaveProperty('foe');
    expect(choreWord(w)).toBe('');
    expect(press(w, { grab: true }, 20).some((e) => e.type === 'grab')).toBe(true);
  });
});

describe('cada cuerpo en su sitio', () => {
  const ally = (w: World, dx: number, z: number) => { const f = createFighter(w.nextId++, 'soldier', w.hero.x + dx, z, -1); f.ally = true; f.cooldown = 1e6; w.allies.push(f); return f; };

  it('los tuyos se apartan de ti hacia el fondo, y tú no te mueves', () => {
    const w = arena([{ kind: 'guard', dx: 400 }]);
    w.hero.z = 60;
    const f = ally(w, 6, 66);
    const x = w.hero.x;
    run(w, 60);
    expect(w.hero.x).toBe(x);
    expect(f.z < w.hero.z - 8 || Math.abs(f.x - x) > CROWD.allyRoom - 8).toBe(true);
  });

  it('ni se quedan encima de un enemigo al que no pegan', () => {
    const w = arena([{ kind: 'brute', dx: 200 }]);
    const foe = w.foes[0]!;
    const f = ally(w, 204, foe.z);
    const at = foe.x;
    run(w, 50);
    expect(Math.abs(f.x - foe.x)).toBeGreaterThan(CROWD.room * (KINDS.soldier.scale + KINDS.brute.scale) * CROWD.foeRoom * 0.8);
    // Cede el tuyo, no el enemigo: su reparto no cambia.
    expect(Math.abs(foe.x - at)).toBeLessThan(90);
  });
});
