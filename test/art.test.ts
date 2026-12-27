import { describe, expect, it } from 'vitest';
import { HELD } from '../src/render/figure';
import { ARMS, BOW, DRAGON, IN_BED, KING, KOTHIAN, rigOf, RIGS, SHOTS, VETERAN } from '../src/render/rigs';
import { stanceOf } from '../src/render/stance';
import { LEVELS, type LevelId } from '../src/sim/levels';
import type { Kind } from '../src/sim/types';

const SHEETS = Object.keys(import.meta.glob('../src/render/art/*.webp'));
/** El lobo y las criaturas no son muñecos: cada uno tiene su esqueleto. Ni la puerta, que está en `siege.ts`. El arco va aparte, en `BOW`: la cuerda tiene que seguir a la mano. */
const CAST: Kind[] = ['hero', 'hunter', 'clansman', 'warlord', ...Object.values(LEVELS).flatMap((l) => l.encounters.flatMap((e) => e.foes.map((f) => f.kind))).filter((k) => !['wolf', 'gate', 'iron', 'spider'].includes(k))];

const DRESSED = [VETERAN, KING, IN_BED, DRAGON, KOTHIAN];

describe('láminas pintadas', () => {
  it('todo el que pisa un nivel ya pintado tiene lámina y arma pintadas', () => {
    for (const kind of CAST) {
      const rig = RIGS[kind];
      expect(rig, kind).toBeDefined();
      expect(SHEETS, kind).toContain(`../src/render/art/${rig!.sheet}.webp`);
      if (HELD[kind] !== 'bow' && !rig!.claws) expect(ARMS[rig!.arm ?? (HELD[kind] as keyof typeof ARMS)], kind).toBeDefined();
    }
  });

  it('quien cambia de ropa con la etapa tiene su lámina', () => {
    for (const { sheet, head, shield } of DRESSED) for (const s of [sheet, head.sheet, shield?.sheet]) if (s) expect(SHEETS).toContain(`../src/render/art/${s}.webp`);
  });

  it('cada uno lleva lo suyo en cada nivel', () => {
    const wears = (kind: Kind, id: LevelId, ally = false, companion = false): string => rigOf({ kind, ally, companion }, id)!.sheet;
    expect(['callejon', 'puente', 'shamar'].map((id) => wears('hero', id as LevelId))).toEqual(['heroe', 'veterano', 'rey']);
    expect(rigOf({ kind: 'hero', ally: false, companion: false }, 'alcoba')).toBe(IN_BED);
    expect([wears('soldier', 'trono', true), wears('soldier', 'puente', true), wears('soldier', 'puente')]).toEqual(['dragon', 'soldado', 'soldado']);
    // El veterano a sueldo no se cambia de bando.
    expect([wears('merc', 'shamu'), wears('merc', 'shamu', true, true), wears('merc', 'trono'), wears('merc', 'aldea')]).toEqual(['koth', 'mercenario', 'mercenario', 'mercenario']);
  });

  it('nadie está de pie como otro', () => {
    const kinds = [...new Set(CAST)];
    const ways = kinds.map((kind) => JSON.stringify(stanceOf({ kind, stage: 0 }).rest));
    expect(new Set(ways).size).toBe(kinds.length);
    expect(stanceOf({ kind: 'warlock', stage: 4 })).not.toBe(stanceOf({ kind: 'warlock', stage: 3 }));
  });

  it('lo que cambia al cumplir un objetivo y los iconos están pintados', () => {
    for (const sheet of ['retoques', 'fosa', 'iconos']) expect(SHEETS).toContain(`../src/render/art/${sheet}.webp`);
  });

  it('las cuatro criaturas tienen lámina', () => {
    for (const sheet of ['demonio', 'hierro', 'serpiente', 'arana']) expect(SHEETS).toContain(`../src/render/art/${sheet}.webp`);
  });

  it('los recortes no se salen de la lámina', () => {
    const boxes = [
      BOW.box,
      ...Object.values(SHOTS).map((a) => a.box),
      ...Object.values(ARMS).map((a) => a.box),
      ...[...DRESSED, ...Object.values(RIGS)].flatMap((r) => [r.head, r.torso, r.hips, r.cape, r.shield].flatMap((p) => (p ? [p.box] : []))),
    ];
    for (const [x, y, w, h] of boxes) {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x + w, y + h)).toBeLessThanOrEqual(1024);
    }
  });
});
