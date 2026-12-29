import { describe, expect, it } from 'vitest';
import { kingCampaign, newCampaign, setupRaid, veteranCampaign, type Campaign } from '../src/campaign/campaign';
import { joltsOf } from '../src/render/body';
import { advance, newAnim, renewed, type Anim, type Motion } from '../src/render/motion';
import { scaleOf } from '../src/render/stance';
import { newPace, paced } from '../src/render/steps';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING, KINDS } from '../src/sim/tuning';
import type { Fighter, Kind } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';
import { dutiful, reader } from './bots';
import { arena } from './helpers';

const STILL = { frozen: false, contact: false };
/** Andando a su velocidad, en línea recta: pasos por segundo y lo que se abren las piernas. */
function march(kind: Kind, motion: Motion): { rate: number; open: number; slip: number } {
  const w = arena([{ kind: kind === 'hero' ? 'guard' : kind, dx: 700 }]);
  const f = kind === 'hero' ? w.hero : w.foes[0]!;
  f.state = 'walk';
  const a = newAnim(w, f, 0);
  let [steps, open, slip] = [0, 0, 0];
  for (let i = 0; i < 360; i++) {
    const was = { ...a.pose };
    f.t++;
    f.x += KINDS[kind].speed * f.facing;
    f.walked += KINDS[kind].speed;
    const beat = advance(a, w, f, i / 60, motion, STILL)!;
    if (i < 60) continue;
    steps += beat.landed.length;
    open = Math.max(open, Math.abs(a.pose.f1x - a.pose.f2x));
    for (const [x, y] of [['f1x', 'f1y'], ['f2x', 'f2y']] as const) if (!was[y] && !a.pose[y]) slip = Math.max(slip, Math.abs((a.pose[x] - was[x]) * scaleOf(f) + KINDS[kind].speed));
  }
  return { rate: steps / 5, open, slip };
}
const FOLK: Kind[] = ['hero', 'guard', 'soldier', 'captain', 'knight', 'bandit', 'archer', 'hunter', 'torcher', 'lieutenant', 'cultist', 'priest', 'sorcerer', 'warlock', 'brute', 'clansman', 'warlord', 'ape', 'overlord', 'merc', 'chief', 'outlaw', 'general', 'usurper'];

describe('la marcha', () => {
  it.each(FOLK)('%s da pasos de persona: ni corretea ni patina', (kind) => {
    const { rate, open, slip } = march(kind, 'ahora');
    expect(rate).toBeGreaterThan(0.9);
    expect(rate).toBeLessThan(2.9);
    expect(open).toBeGreaterThan(40);
    expect(slip).toBeLessThan(0.01);
  });
  it('el cultista ya no va a pasitos', () => {
    expect(march('cultist', 'ahora').rate).toBeLessThan(2.6);
    expect(march('cultist', 'ahora').open).toBeGreaterThan(march('cultist', 'antes').open * 1.8);
  });

  it('empujado adelante y atrás no anda ni tiembla; si avanza a tirones, anda', () => {
    const p = newPace();
    let [x, most] = [0, 0];
    for (let i = 0; i < 60; i++) { const d = i % 2 ? 0.9 : -0.9; x += d; paced(p, d, 0, true); if (i > 10) most = Math.max(most, Math.abs(x + p.off - (x - d + p.off + d))); }
    expect(p.on).toBe(false);
    expect(most).toBeLessThan(0.01);
    let stops = 0;
    for (let i = 0; i < 60; i++) { paced(p, i % 3 ? 1.6 : 0, 0, true); if (i > 10 && !p.on) stops++; }
    expect(stops).toBe(0);
    for (let i = 0; i < 12; i++) paced(p, 0, 0, true);
    expect(p.on).toBe(false);
  });

  const RAIDS: [LevelId, () => Campaign][] = [['callejon', newCampaign], ['foso', veteranCampaign], ['trono', kingCampaign]];
  it.each(RAIDS)('en %s nadie anda y se para a cada momento, y nada se descoyunta', (id, make) => {
    const cuts = (): number => {
      const w = createWorld(7, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(make(), id));
      const bot = dutiful(reader);
      const anims = new Map<Fighter, Anim>();
      const last = new Map<Fighter, number>();
      let [walked, cut] = [0, 0];
      for (let i = 0; i < 2500; i++) {
        step(w, bot(w));
        if (w.phase !== 'dead') w.hero.hp = Math.max(w.hero.hp, 60);
        const all = [w.hero, ...w.foes, ...w.allies];
        const pause = { frozen: w.hitstop > 0, contact: w.hitstop > 0 && w.events.some((e) => joltsOf(e, (q) => all.find((o) => o.id === q)).length > 0) };
        for (const f of all) {
          if (!renewed('ahora', f)) continue;
          const a = anims.get(f) ?? newAnim(w, f, 0);
          anims.set(f, a);
          const was = a.walking;
          advance(a, w, f, i / 60, 'ahora', pause);
          for (const v of Object.values(a.pose)) if (!Number.isFinite(v)) throw new Error(`postura rota: ${id} ${i} ${f.kind}`);
          if (f.kind === 'hero' || (f.state !== 'walk' && f.state !== 'idle')) continue;
          if (a.walking) walked++;
          // Un paso suelto al que lo empujan vale; arrancar y parar en un suspiro, no.
          if (a.walking !== was) { if (i - (last.get(f) ?? -99) < 6) cut++; last.set(f, i); }
        }
      }
      return cut / walked;
    };
    expect(cuts()).toBeLessThan(0.01);
  });
});
