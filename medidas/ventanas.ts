import { LEVELS, type LevelId } from '../src/sim/levels';
import { ATTACKS, KINDS } from '../src/sim/tuning';
import type { Row } from './vidas';

const ms = (frames: number): number => Math.round((frames / 60) * 1000);
/** Por jefe y por enemigo corriente: cuánto avisa cada golpe y cuánto hueco deja después, en milisegundos. */
export function windows(): Row[] {
  const bosses = (Object.keys(LEVELS) as LevelId[]).map((id) => ({ id, foes: [...new Set(LEVELS[id].encounters.flatMap((e) => e.foes.map((f) => f.kind)))] }));
  return bosses.flatMap(({ id, foes }) => foes.map((kind) => ({
    id, kind, jefe: KINDS[kind].boss ?? false, vida: KINDS[kind].hp, escudo: KINDS[kind].shield,
    golpes: KINDS[kind].attacks.map((a) => `${a} avisa ${ms(ATTACKS[a].windup)} abre ${ms(ATTACKS[a].recovery)} quita ${ATTACKS[a].damage}${ATTACKS[a].topples ? ' tumba' : ''}`),
  })));
}
