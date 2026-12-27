import { describe, expect, it } from 'vitest';
import { disarmed, flee, newCampaign, outcomeOf, sanitizeCampaign, settle, setupRaid, type Campaign } from '../src/campaign/campaign';
import { hitchAt, inShade, spotsOf } from '../src/sim/chores';
import { kill, setState } from '../src/sim/fighter';
import { featsOf, goalsOf, isAsleep, isSly, marked } from '../src/sim/goals';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import type { Fighter, GoalId, Input, SimEvent, World } from '../src/sim/types';
import { createWorld, retry, step } from '../src/sim/world';
import { goalNews, linesOf, planOf, resultsOf, startNotice } from '../src/ui/goals';
import { hasDream, hintFor } from '../src/ui/hints';
import { dutiful, ghost, play, reader } from './bots';
import { input, press } from './helpers';

/** Un ladrón con algo que perder: hacha, tres odres y una pócima. */
const owner = (): Campaign => ({ ...newCampaign(), weapon: 'axe', uses: 30, wine: 3, bag: ['loto'] });
const raid = (id: LevelId, marks: string[] = [], from = 0, c = owner()): World => createWorld(5, { ...DEFAULT_TUNING }, LEVELS[id], { ...setupRaid(c, id), marks, tutorial: false }, from);
/** Lleva al héroe a donde empieza la pelea que toca. */
function begin(w: World): World {
  w.hero.x = w.level.encounters[w.encounter]!.x - (isSly(w) ? 600 : 0);
  w.camX = w.lockX = Math.max(0, w.hero.x - 400);
  for (let i = 0; i < 500 && w.phase === 'walk'; i++) step(w, input());
  return w;
}
const goal = (w: World, id: GoalId) => goalsOf(w).find((g) => g.id === id);
const spot = (w: World, id: string) => w.spots.find((s) => s.id === id)!;
/** Se pone delante de algo y le dedica las manos el tiempo que haga falta. */
function work(w: World, id: string, frames = 160): SimEvent[] {
  const s = spot(w, id);
  Object.assign(w.hero, { x: s.x, z: 16 });
  w.camX = Math.max(0, s.x - 400);
  const seen: SimEvent[] = [];
  for (let i = 0; i < frames && !marked(w, id); i++) { step(w, input({ grab: i === 0 })); seen.push(...w.events); }
  return seen;
}
const steps = (w: World, n: number, i: Partial<Input> = {}): SimEvent[] => { const seen: SimEvent[] = []; for (let k = 0; k < n; k++) { step(w, input(i)); seen.push(...w.events); } return seen; };
const mine = (w: World): Fighter[] => w.foes.filter((f) => f.encounter === w.encounter);
const calm = (w: World): World => { for (const f of w.foes) f.cooldown = 1e6; return w; };
const clear = (w: World): void => { for (const f of mine(w)) kill(w, f, 'finisher'); steps(w, 60); };
/** Una caída: el héroe, muerto y sentado a esperar. */
const fall = (w: World): void => { w.hero.hp = 0; setState(w.hero, 'dead'); w.phase = 'dead'; w.phaseT = 999; retry(w); };

const KEYS = 'llaves@0';
const CELLS = ['celda1@0', 'celda2@2', 'celda3@2'];

describe('las mazmorras: la fuga', () => {
  it('sin llaves no se abre nada; se las quitas al carcelero por la espalda', () => {
    const w = begin(raid('mazmorras'));
    expect(w.phase).toBe('prowl');
    expect(linesOf(w)).toHaveLength(2);
    Object.assign(w.hero, { x: 226, z: 16 });
    expect(hitchAt(w)?.why).toBe('keys');
    press(w, { grab: true }, 90);
    expect(marked(w, 'celda1')).toBe(false);
    const jailer = mine(w).find((f) => f.keys)!;
    Object.assign(w.hero, { x: jailer.x - 34, z: jailer.z, facing: 1 });
    const seen = [...steps(w, 1, { block: true }), ...steps(w, 1, { block: true, grab: true }), ...steps(w, 60, { block: true })];
    expect(seen.some((e) => e.type === 'keys')).toBe(true);
    expect(w.phase).not.toBe('fight');
    expect(goal(w, 'llaves')!.state).toBe('done');
    expect(goal(w, 'cosas')!.state).toBe('open');
    expect(goal(w, 'presos')!.count).toEqual([0, 3]);
    work(w, 'celda1');
    expect(goal(w, 'presos')!.count).toEqual([1, 3]);
  });

  it('por las malas también caen: al ganar la pelea; y si el primero se escapa, el otro guardia lleva otras', () => {
    const w = begin(raid('mazmorras'));
    w.phase = 'fight';
    clear(w);
    expect(marked(w, 'llaves', 0)).toBe(true);
    expect(LEVELS.mazmorras.encounters[1]!.foes.some((f) => f.keys)).toBe(true);
    // Dejado atrás el segundo, ya no hay más.
    const late = raid('mazmorras', [], 2);
    expect(['llaves', 'cosas', 'presos'].map((id) => goal(late, id as GoalId)!.state)).toEqual(['lost', 'lost', 'lost']);
    expect(goal(late, 'salida')!.state).toBe('open');
  });

  it('tras la puerta está lo tuyo: arma, vino y bolsa; y si caes en esa pelea, vuelve a estar allí', () => {
    const w = begin(raid('mazmorras', [KEYS], 1));
    expect([w.weapon, w.wine, w.bag]).toEqual(['dagger', 2, []]);
    // Los dos, lejos y de espaldas.
    for (const f of mine(w)) Object.assign(f, { x: f.x + 900, patrol: null });
    work(w, 'cosas');
    expect([w.weapon, w.uses, w.wine, w.bag]).toEqual(['axe', 30, 5, ['loto']]);
    expect(goal(w, 'cosas')!.state).toBe('done');
    fall(w);
    expect([w.weapon, w.bag]).toEqual(['dagger', []]);
    expect(goal(w, 'cosas')!.state).toBe('open');
  });

  it('a quien no han desarmado no se le pide que recupere nada', () => {
    const c: Campaign = { ...owner(), done: { callejon: 'spared' } };
    const w = raid('mazmorras', [KEYS], 1, c);
    expect(w.weapon).toBe('axe');
    expect(goal(w, 'cosas')).toBeUndefined();
    expect(spotsOf(w).some((s) => s.kind === 'gear')).toBe(false);
  });

  it('en silencio, los sacerdotes aún no han levantado a los muertos', () => {
    const loud = begin(raid('mazmorras', [], 2));
    expect(mine(loud).some((f) => f.kind === 'undead')).toBe(true);
    const w = begin(raid('mazmorras', ['calma@1'], 2));
    expect([isAsleep(w), w.phase]).toEqual([true, 'prowl']);
    expect(mine(w).some((f) => f.kind === 'undead')).toBe(false);
    expect(hintFor('mazmorras', 2, false, true)).toContain('los muertos siguen quietos');
  });

  it('en el motín pelea contigo uno por celda abierta, también si se repite; luego se van y el sacerdote es cosa tuya', () => {
    const w = raid('mazmorras', [KEYS, ...CELLS], 3);
    const seen: SimEvent[] = [];
    w.hero.x = w.level.encounters[3]!.x;
    for (let i = 0; i < 500 && w.phase === 'walk'; i++) seen.push(...steps(w, 1));
    expect(seen.find((e) => e.type === 'riot')).toMatchObject({ men: 3 });
    expect(w.allies.filter((f) => f.kind === 'bandit')).toHaveLength(3);
    fall(w);
    expect(w.allies).toHaveLength(3);
    calm(w);
    clear(w);
    expect(w.encounter).toBe(4);
    steps(w, 500);
    expect(w.allies.filter((f) => f.state !== 'gone' && f.state !== 'dead')).toHaveLength(0);
    // Con las celdas cerradas, nadie.
    expect(begin(raid('mazmorras', [KEYS], 3)).allies).toHaveLength(0);
  });

  it('las celdas valen hasta que estalla el motín', () => {
    const w = raid('mazmorras', [KEYS, 'celda1@0'], 3);
    expect(goal(w, 'presos')!.state).toBe('open');
    begin(w);
    expect(goal(w, 'presos')!.state).toBe('lost');
    expect(goalNews(w, 'presos', 'lost', false)).toBe('');
  });

  it('retirarse: lo recuperado es tuyo al volver, y lo que no, sigue tras la puerta', () => {
    const c = owner();
    const w = raid('mazmorras', [KEYS, 'cosas@1'], 2, { ...c, halfway: { id: 'mazmorras', at: 2, marks: [KEYS, 'cosas@1'] } });
    expect([w.weapon, w.wine]).toEqual(['axe', 3]);
    w.uses = 12;
    const back = sanitizeCampaign(JSON.parse(JSON.stringify(flee(c, w))))!;
    expect([back.weapon, back.uses, back.wine, back.bag]).toEqual(['axe', 12, 3, ['loto']]);
    expect(disarmed(back, 'mazmorras')).toBe(false);
    expect(setupRaid(back, 'mazmorras')).toMatchObject({ weapon: 'axe', uses: 12, stash: null, bag: ['loto'] });
    // Recuperado en la pelea que se deja a medias: no cuenta, y no se pierde nada.
    const half = begin(raid('mazmorras', [KEYS], 1, c));
    for (const f of mine(half)) f.x += 900;
    work(half, 'cosas');
    half.wine = 0;
    const kept = flee(c, half);
    expect([kept.weapon, kept.uses, kept.wine, kept.bag]).toEqual(['axe', 30, 3, ['loto']]);
    expect(disarmed(kept, 'mazmorras')).toBe(true);
  });

  it('al acabar, lo gastado gastado está, y a los Cuervos les llega lo de los presos una sola vez', () => {
    const c = owner();
    const w = raid('mazmorras', [KEYS, ...CELLS, 'cosas@1'], 4, { ...c, halfway: { id: 'mazmorras', at: 4, marks: [KEYS, 'cosas@1'] } });
    w.uses = 7;
    w.phase = 'end';
    w.ending = 'killed';
    expect(goalsOf(w).every((g) => g.state === 'done')).toBe(true);
    expect(featsOf(w)).toEqual(['presos']);
    const one = settle(c, outcomeOf(w));
    expect(one.campaign).toMatchObject({ weapon: 'axe', uses: 7, wine: 3 });
    const shut = settle(c, { ...outcomeOf(w), feats: [] });
    expect(one.campaign.standing.cuervos.favor).toBe(shut.campaign.standing.cuervos.favor + 1);
    expect(one.news.join(' ')).toContain('gente del Maul');
    const again = settle(one.campaign, outcomeOf(w));
    expect(again.news.join(' ')).not.toContain('gente del Maul');
    // Sin recuperarlo, te lo devuelven a la salida tal como estaba.
    w.marks = [KEYS];
    w.weapon = 'dagger';
    expect(settle(c, outcomeOf(w)).campaign).toMatchObject({ weapon: 'axe', uses: 30, wine: 3 });
  });
});

const FIRES = ['fuego1@0', 'fuego2@1', 'fuego3@2'];

describe('la torre: el robo del Corazón', () => {
  it('con el fuego encendido los muertos vuelven una y otra vez; apagado en plena pelea, no', () => {
    const w = calm(begin(raid('torre', [], 1)));
    expect(w.phase).toBe('fight');
    w.hero.safe = 1e6;
    const u = mine(w).find((f) => f.kind === 'undead')!;
    for (let n = 1; n <= RULES.flameRises; n++) {
      kill(w, u, 'blade', true);
      expect([n, u.state]).toEqual([n, 'down']);
      expect(u.hp).toBeCloseTo(u.maxHp * 0.6 ** n);
    }
    kill(w, u, 'blade');
    expect(u.state).toBe('dead');
    const other = raid('torre', [], 1);
    calm(begin(other));
    other.hero.safe = 1e6;
    const v = mine(other).find((f) => f.kind === 'undead')!;
    for (const f of mine(other)) f.x = 2300;
    kill(other, v, 'blade');
    expect(work(other, 'fuego2').some((e) => e.type === 'took' && e.kind === 'fire')).toBe(true);
    expect(v.state).toBe('dead');
  });

  it('pone en pie a uno de los caídos, y solo a uno', () => {
    const w = calm(begin(raid('torre', [], 1)));
    w.hero.safe = 1e6;
    const men = mine(w).filter((f) => f.kind !== 'undead');
    for (const f of men) kill(w, f, 'blade');
    expect(steps(w, 500).filter((e) => e.type === 'raised')).toHaveLength(1);
    const dark = calm(begin(raid('torre', [], 1)));
    dark.marks.push('fuego2@1');
    dark.hero.safe = 1e6;
    for (const f of mine(dark).filter((o) => o.kind !== 'undead')) kill(dark, f, 'blade');
    expect(steps(dark, 500).some((e) => e.type === 'raised')).toBe(false);
  });

  it('un fuego apagado deja sombra, y uno olvidado no tiene arreglo', () => {
    const w = begin(raid('torre'));
    Object.assign(w.hero, { x: 500, z: 16 });
    steps(w, 3, { block: true });
    expect(inShade(w)).toBe(false);
    work(w, 'fuego1');
    steps(w, 3, { block: true });
    expect(inShade(w)).toBe(true);
    expect(goal(w, 'fuegos')!.count).toEqual([1, 3]);
    const late = raid('torre', [], 3);
    expect(goal(late, 'fuegos')!.state).toBe('lost');
    expect(goalNews(late, 'fuegos', 'lost', false)).toContain('te ha visto venir');
  });

  it('a oscuras, Yara duerme: se le quita el Corazón, y se queda sin copias', () => {
    const lit = begin(raid('torre', FIRES.slice(1), 4));
    expect([isAsleep(lit), lit.phase]).toEqual([false, 'fight']);
    const w = begin(raid('torre', FIRES, 4));
    expect([isAsleep(w), w.phase]).toEqual([true, 'prowl']);
    expect(hasDream('torre', 4)).toBe(true);
    const yara = mine(w).find((f) => f.kind === 'sorcerer')!;
    const seen = work(w, 'corazon');
    expect(seen.some((e) => e.type === 'took' && e.kind === 'heart')).toBe(true);
    expect([w.phase, yara.aware, yara.state]).toEqual(['fight', true, 'stagger']);
    expect(goal(w, 'corazon')!.state).toBe('done');
    w.hero.safe = 1e6;
    yara.hp = yara.maxHp * 0.6;
    steps(w, 1500);
    expect(w.foes.some((f) => f.illusion)).toBe(false);
    expect(featsOf(w)).not.toContain('jefe');
  });

  it('despierto también se le puede arrancar, y sus copias se deshacen; al caer, se repite entero', () => {
    const w = begin(raid('torre', [], 4));
    const yara = mine(w).find((f) => f.kind === 'sorcerer')!;
    yara.hp = yara.maxHp * 0.7;
    for (let i = 0; i < 2500 && !w.foes.some((f) => f.illusion); i++) { w.hero.hp = w.hero.maxHp; step(w, input()); }
    expect(w.foes.some((f) => f.illusion)).toBe(true);
    w.hero.safe = 1e6;
    expect(goal(w, 'corazon')!.late).toBe(true);
    expect(goalNews(w, 'corazon', 'late', true)).toContain('Agarrar');
    for (let i = 0; i < 12 && !marked(w, 'corazon'); i++) { w.shots = []; w.hazards = []; work(w, 'corazon', 120); }
    expect(marked(w, 'corazon')).toBe(true);
    steps(w, 60);
    expect(w.foes.some((f) => f.illusion && f.state !== 'gone' && f.state !== 'dead')).toBe(false);
    fall(w);
    expect(marked(w, 'corazon')).toBe(false);
  });

  it('robado se cobra; recogido al final cumple, pero no da para presumir', () => {
    const c = owner();
    const w = raid('torre', [...FIRES, 'corazon@4'], 4, c);
    w.marks = [...FIRES, 'corazon@4'];
    w.phase = 'end';
    w.ending = 'killed';
    expect(featsOf(w)).toEqual(expect.arrayContaining(['corazon', 'fuegos']));
    const paid = settle(c, outcomeOf(w));
    w.marks = [...FIRES];
    expect(goal(w, 'corazon')!.state).toBe('done');
    expect(featsOf(w)).not.toContain('corazon');
    expect(resultsOf(w).map((r) => r.text).join(' ')).toContain('Lo cogiste al final');
    expect(paid.campaign.gold - settle(c, outcomeOf(w)).campaign.gold).toBe(25);
  });

  it('las joyas se cobran una vez, y los fuegos hay que apagarlos cada vez', () => {
    const c: Campaign = { ...owner(), searched: { torre: 5 } };
    expect(spotsOf(raid('torre', [], 0, c)).map((s) => s.kind)).toEqual(['fire', 'fire', 'fire', 'heart']);
  });
});

describe('las dos: lo que se cuenta', () => {
  it('cada una avisa al empezar, tiene plan en el mapa y no usa el nombre de las teclas en el móvil', () => {
    for (const id of ['mazmorras', 'torre'] as const) {
      expect(startNotice(raid(id), false)).not.toBe('');
      expect(startNotice(raid(id), true)).not.toMatch(/\bcon [IL]\b/);
      expect(planOf(LEVELS[id]).every((p) => p.text.length > 0)).toBe(true);
    }
  });

  it('se pueden acabar en silencio, cumpliéndolo todo, y también a golpes', () => {
    for (const id of ['mazmorras', 'torre'] as const) {
      for (const [name, bot] of [['ghost', ghost], ['dutiful', dutiful(reader)], ['reader', reader]] as const) {
        const w = createWorld(7, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(owner(), id));
        play(w, bot, 6);
        expect([id, name, w.ending]).not.toEqual([id, name, null]);
        if (name !== 'reader') expect([id, name, goalsOf(w).filter((g) => g.state !== 'done').map((g) => g.id)]).toEqual([id, name, []]);
      }
    }
  }, 60_000);
});
