import { describe, expect, it } from 'vitest';
import { kingCampaign, newCampaign, setupRaid } from '../src/campaign/campaign';
import { recruit } from '../src/sim/allies';
import { isSpent, ROOF } from '../src/sim/beasts';
import { hurt, isFighting, kill, startAttack, timing } from '../src/sim/fighter';
import { LEVELS } from '../src/sim/levels';
import { DEFAULT_TUNING, KINDS, RULES } from '../src/sim/tuning';
import type { Fighter, Kind, World } from '../src/sim/types';
import { createWorld, sparedCount } from '../src/sim/world';
import { arena, press, run } from './helpers';

/** Una criatura sola frente a un héroe que no se cansa de recibir. */
function versus(kind: Kind, dx = 200): { w: World; f: Fighter } {
  const w = arena([{ kind, dx }]);
  w.hero.hp = w.hero.maxHp = 1e6;
  return { w, f: w.foes[0]! };
}
const strike = (w: World, f: Fighter, id: 'light' | 'heavy'): number => {
  const before = f.hp;
  f.safe = 0;
  hurt(w, f, { id, fromX: w.hero.x, attacker: w.hero });
  return before - f.hp;
};
const until = (w: World, ok: () => boolean, max = 900): boolean => {
  for (let i = 0; i < max && !ok(); i++) run(w, 1);
  return ok();
};

describe('el demonio del anillo', () => {
  function summoned(): { w: World; f: Fighter; lord: Fighter } {
    const { w, f: lord } = versus('outlaw');
    kill(w, lord, 'blade');
    return { w, lord, f: w.foes.find((o) => o.kind === 'fiend')! };
  }

  it('sus hombres huyen del demonio, también los rendidos, y nadie se queda de rodillas mientras peleas', () => {
    const w = arena([{ kind: 'outlaw', dx: 200 }, { kind: 'guard', dx: 260 }, { kind: 'guard', dx: -160 }, { kind: 'bandit', dx: 300 }]);
    w.hero.hp = w.hero.maxHp = 1e6;
    Object.assign(w.foes[1]!, { state: 'surrender', mood: 'surrender', hp: 9 });
    w.foes[2]!.hp = 9;
    kill(w, w.foes[0]!, 'blade');
    for (let i = 0; i < 420; i++) {
      run(w, 1);
      expect(w.foes.some((o) => o.state === 'kneel' || o.state === 'surrender')).toBe(false);
    }
    expect(w.foes.slice(0, 4).map((o) => o.state)).toEqual(['out', 'gone', 'gone', 'gone']);
    expect([w.phase, sparedCount(w)]).toEqual(['fight', 1]);
  });

  it('llega cuando cae Ascalante, y hasta vencerlo no se decide nada', () => {
    const { w, lord, f } = summoned();
    expect([lord.state, f.hidden, w.events.some((e) => e.type === 'fiend')]).toEqual(['out', true, true]);
    run(w, 100);
    expect(w.phase).toBe('fight');
    kill(w, f, 'blade');
    run(w, 60);
    expect([f.state, lord.state, w.phase, w.foes.filter((o) => o.kind === 'fiend').length]).toEqual(['dead', 'kneel', 'choice', 1]);
    press(w, { grab: true });
    run(w, 250);
    expect([w.ending, lord.state]).toEqual(['killed', 'finished']);
  });

  it('en las sombras no se le toca; al aterrizar, sí', () => {
    const { w, f } = summoned();
    f.x = w.hero.x + 60; f.z = w.hero.z; f.cooldown = 1e6;
    run(w, 2);
    const before = f.hp;
    press(w, { light: true }, 20);
    expect(f.hp).toBe(before);
    f.cooldown = 0;
    expect(until(w, () => f.attack === 'pounce')).toBe(true);
    const { windup, active } = timing(w, f, 'pounce');
    expect(until(w, () => f.t > windup + active + 6 && f.safe === 0, 120)).toBe(true);
    expect(f.hidden).toBe(false);
    hurt(w, f, { id: 'light', fromX: w.hero.x, attacker: w.hero });
    expect([f.hp < before, f.state]).toEqual([true, 'stagger']);
  });
});

describe('el demonio de hierro', () => {
  it('el acero rebota; los golpes pesados lo agrietan hasta que sangra hierro', () => {
    const { w, f } = versus('iron', 80);
    expect(strike(w, f, 'light')).toBe(0);
    expect(w.hero.state).toBe('stagger');
    let blows = 0;
    while (f.stage === 0 && blows < 9) { expect(strike(w, f, 'heavy')).toBe(0); blows++; }
    expect(blows).toBeGreaterThan(1);
    expect(blows).toBeLessThan(6);
    expect(strike(w, f, 'light')).toBeGreaterThan(0);
  });

  it('si falla el mazazo junto a la muralla, se agrieta solo; en medio del campo, no', () => {
    for (const [z, cracks] of [[20, true], [90, false]] as const) {
      const { w, f } = versus('iron', 80);
      f.z = z;
      w.hero.z = z > 50 ? 20 : 95;
      startAttack(w, f, 'hammer');
      run(w, timing(w, f, 'hammer').windup + 12);
      expect(f.shield < KINDS.iron.shield).toBe(cracks);
    }
  });

  it('el hierro se cierra si le das tiempo', () => {
    const { w, f } = versus('iron', 500);
    while (f.stage === 0) strike(w, f, 'heavy');
    const seen = run(w, RULES.moltenFor + 60);
    expect(seen.some((e) => e.type === 'mend')).toBe(true);
    expect([f.stage, f.shield > 0]).toEqual([0, true]);
  });

  it('en Shamar va a por la puerta mientras nadie le estorbe', () => {
    const w = createWorld(3, { ...DEFAULT_TUNING }, LEVELS.shamar, setupRaid(kingCampaign(), 'shamar', null, 'dragones'));
    w.encounter = 3;
    w.phaseT = 999; w.hero.x = 2500; w.camX = 2100; w.hero.maxHp = w.hero.hp = 1e6;
    run(w, 1);
    const f = w.foes.find((o) => o.kind === 'iron')!;
    w.foes = [f];
    w.allies = []; w.reserve = 0;
    w.hero.x = w.lockX + 850; w.hero.z = 100;
    const before = w.ward!.hp;
    f.x = w.ward!.x - 200; f.sinceHit = 999; f.cooldown = 0;
    w.hero.x = w.ward!.x + 260;
    run(w, 260);
    expect(w.ward!.hp).toBeLessThan(before);
  });
});

describe('Arpello, la Serpiente que Habla', () => {
  function shed(): { w: World; f: Fighter } {
    const { w, f } = versus('usurper');
    kill(w, f, 'blade');
    run(w, 100);
    return { w, f };
  }

  it('a media vida se quita la máscara, y no muere sin haberlo hecho', () => {
    const { w, f } = versus('usurper');
    f.hp = f.maxHp * 0.45;
    expect(until(w, () => f.kind === 'naga', 200)).toBe(true);
    const other = shed().f;
    expect([other.kind, isFighting(other)]).toEqual(['naga', true]);
  });

  it('al verlo huyen los suyos; los muertos, no', () => {
    const w = arena([{ kind: 'usurper', dx: 200 }, { kind: 'guard', dx: 260 }, { kind: 'undead', dx: 300 }]);
    w.hero.hp = w.hero.maxHp = 1e6;
    w.foes[1]!.hp = 9;
    kill(w, w.foes[0]!, 'blade');
    expect(w.foes.map((o) => o.mood)).toEqual(['firm', 'flee', 'firm']);
    run(w, 300);
    expect(w.foes[1]!.state).toBe('gone');
  });

  it('las escamas paran casi todo, menos con la cabeza en el suelo', () => {
    const { w, f } = shed();
    f.cooldown = 1e6;
    const scaled = strike(w, f, 'light');
    f.state = 'idle';
    startAttack(w, f, 'fang');
    const { windup, active } = timing(w, f, 'fang');
    run(w, windup + active + 4);
    expect(isSpent(w, f)).toBe(true);
    expect(strike(w, f, 'light')).toBeGreaterThan(scaled * 2);
  });

  it('la cola alcanza también por la espalda', () => {
    const { w, f } = shed();
    f.cooldown = 1e6;
    f.x = w.hero.x + 100; f.z = w.hero.z; f.facing = 1;
    const before = w.hero.hp;
    startAttack(w, f, 'tail');
    run(w, 50);
    expect(w.hero.hp).toBeLessThan(before);
  });

  it('vencida, baja la cabeza y se decide', () => {
    const { w, f } = shed();
    kill(w, f, 'blade');
    run(w, 60);
    expect([f.state, w.phase]).toEqual(['kneel', 'choice']);
  });
});

describe('la araña de la torre', () => {
  it('espera arriba, donde no se la alcanza, y cae sobre ti', () => {
    const { w, f } = versus('spider');
    run(w, 60);
    expect(f.lift).toBeGreaterThan(RULES.overhead);
    f.x = w.hero.x + 50; f.z = w.hero.z;
    const before = f.hp;
    press(w, { light: true }, 20);
    expect(f.hp).toBe(before);
    f.cooldown = 0;
    expect(until(w, () => f.attack === 'drop')).toBe(true);
    const life = w.hero.hp;
    run(w, timing(w, f, 'drop').windup + 6);
    expect([f.lift, w.hero.hp < life]).toEqual([0, true]);
    f.safe = 0;
    expect(strike(w, f, 'light')).toBeGreaterThan(0);
  });

  it('sin presa abajo, vuelve a trepar', () => {
    const { w, f } = versus('spider');
    f.stage = 2; f.post = w.frame - 1000; f.lift = 0;
    expect(until(w, () => f.lift > ROOF - 10, 200)).toBe(true);
  });

  it('la seda te deja lento y rodar la suelta', () => {
    const steps = (webbed: number): number => {
      const { w } = versus('spider', 500);
      w.webbed = webbed;
      const from = w.hero.x;
      run(w, 30, { x: -1 });
      return from - w.hero.x;
    };
    expect(steps(200)).toBeLessThan(steps(0) * 0.6);
    const { w, f } = versus('spider', 300);
    f.stage = 2; f.post = w.frame; f.lift = 0; f.facing = -1;
    startAttack(w, f, 'silk');
    expect(until(w, () => w.webbed > 0, 200)).toBe(true);
    w.hero.state = 'idle';
    const before = w.webbed;
    press(w, { dodge: true, x: -1 }, 3);
    expect(w.webbed).toBeLessThan(before - RULES.webShake + 1);
  });

  it('vencerla no acaba la incursión: queda Yara, con el aliento recobrado', () => {
    const w = createWorld(5, { ...DEFAULT_TUNING }, LEVELS.torre, setupRaid(newCampaign(), 'torre', null));
    w.encounter = 3;
    w.phaseT = 999; w.hero.x = 2700; w.camX = 2300;
    run(w, 1);
    const f = w.foes.find((o) => o.kind === 'spider')!;
    w.hero.hp = 40;
    const wine = w.wine;
    kill(w, f, 'blade');
    expect([w.wine, w.hero.hp]).toEqual([wine + 1, 40 + RULES.respite]);
    run(w, 60);
    expect([f.state, w.phase]).toEqual(['dead', 'walk']);
  });
});

describe('la decisión', () => {
  it('si el jefe cae a tus pies, te separas de él sin salir de la pantalla', () => {
    for (const dx of [12, -12]) for (const at of [0, -900, 900]) {
      const w = arena([{ kind: 'captain', dx }]);
      const boss = w.foes[0]!;
      if (at) { w.hero.x = w.lockX + (at < 0 ? 50 : 910); boss.x = w.hero.x + dx; }
      kill(w, boss, 'blade');
      run(w, 100);
      expect([w.phase, w.hero.state, Math.abs(w.hero.x - boss.x) > 95]).toEqual(['choice', 'idle', true]);
      expect(w.hero.x > w.camX + 20 && w.hero.x < w.camX + 940).toBe(true);
      expect(w.hero.facing).toBe(Math.sign(boss.x - w.hero.x));
      press(w, { grab: true });
      run(w, 250);
      expect(w.ending).toBe('killed');
    }
  });

  it('contra el borde de la pantalla, los soldados no te tapan ni se salen', () => {
    for (const edge of [900, 60]) {
      const w = arena([{ kind: 'captain', dx: 0 }]);
      const boss = w.foes[0]!;
      w.hero.x = w.lockX + edge;
      boss.x = w.hero.x + (edge > 480 ? -150 : 150);
      const men = [-20, 0, 30].map((at, i) => recruit(w, 'soldier', w.hero.x + at, 30 + i * 20, false));
      kill(w, boss, 'blade');
      run(w, 260);
      for (const m of men) {
        expect(Math.abs(m.x - w.hero.x)).toBeGreaterThan(60);
        expect(Math.abs(m.x - boss.x)).toBeGreaterThan(170);
        expect(Math.abs(m.x - w.camX - 480)).toBeLessThan(480);
      }
    }
  });

  it('tus soldados se apartan del jefe vencido, estén al lado que estén', () => {
    for (const dx of [200, -200]) {
      // Una criatura rematada antes no es el jefe del que apartarse.
      const w = arena([{ kind: 'iron', dx: -dx * 2 }, { kind: 'captain', dx }]);
      kill(w, w.foes[0]!, 'finisher');
      const boss = w.foes[1]!;
      const men = [-60, 0, 70].map((at, i) => recruit(w, 'soldier', boss.x + at, 30 + i * 20, false));
      kill(w, boss, 'blade');
      run(w, 220);
      expect(w.phase).toBe('choice');
      for (const m of men) expect((w.hero.x - boss.x) * (m.x - boss.x) > 0 && Math.abs(m.x - boss.x) > Math.abs(w.hero.x - boss.x) + 60).toBe(true);
    }
  });
});

describe('el perdón', () => {
  const spareable: Kind[] = ['captain', 'chief', 'priest', 'lieutenant', 'knight', 'warlord', 'ape', 'general', 'outlaw', 'overlord', 'naga'];
  it.each(spareable)('%s se levanta y se marcha, y los rendidos con él', (kind) => {
    for (const dx of [160, -160]) {
      const w = arena([{ kind, dx }, { kind: 'guard', dx: dx * 1.6 }]);
      const [boss, man] = [w.foes[0]!, w.foes[1]!];
      kill(w, boss, 'blade');
      const demon = w.foes.find((o) => o.kind === 'fiend');
      if (demon) kill(w, demon, 'blade');
      run(w, 90);
      if (!demon) expect(man.state).toBe('surrender');
      press(w, { block: true }, 25);
      expect([w.ending, w.hero.state, boss.state]).toEqual(['spared', 'mercy', 'kneel']);
      const [from, seen] = [Math.abs(boss.x - w.hero.x), sparedCount(w)];
      expect(seen).toBe(demon ? 1 : 2);
      run(w, 25);
      expect(boss.state).toBe('idle');
      run(w, 190);
      expect([w.phase, boss.state, isFighting(boss), sparedCount(w)]).toEqual(['end', 'walk', false, seen]);
      expect(Math.abs(boss.x - w.hero.x)).toBeGreaterThan(from + 220);
      expect(boss.facing).toBe(Math.sign(boss.x - w.hero.x));
      if (!demon) expect(man.state).toBe('walk');
    }
  });
});
