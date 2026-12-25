import type { LevelId } from '../sim/levels';
import { paintBridge } from './bridge';
import { paintChamber, paintGates, paintPlain, paintThrone } from './crown';
import { paintFortress } from './fortress';
import { paintPit } from './pit';
import { paintAlley } from './alley';
import type { Scene } from './scene';
import { paintDungeon } from './dungeon';
import { paintSteppe } from './steppe';
import { paintTowerHall } from './tower';
import { paintVillage } from './village';

const PAINT: Record<LevelId, (density: number) => Scene> = {
  callejon: paintAlley, caravana: paintSteppe, mazmorras: paintDungeon, torre: paintTowerHall,
  aldea: paintVillage, puente: paintBridge, foso: paintPit, fortaleza: paintFortress,
  alcoba: paintChamber, shamar: paintGates, shamu: paintPlain, trono: paintThrone,
};
export const paintLevel = (id: LevelId, density: number): Scene => PAINT[id](density);
