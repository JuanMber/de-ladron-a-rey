import type { LevelId } from '../sim/levels';
import { paintBridge, paintFortress, paintPit, paintVillage } from './frontier';
import { paintAlley } from './alley';
import type { Scene } from './scene';
import { paintDungeon } from './dungeon';
import { paintSteppe } from './steppe';
import { paintTowerHall } from './themes';

const PAINT: Record<LevelId, (density: number) => Scene> = {
  callejon: paintAlley, caravana: paintSteppe, mazmorras: paintDungeon, torre: paintTowerHall,
  aldea: paintVillage, puente: paintBridge, foso: paintPit, fortaleza: paintFortress,
};
export const paintLevel = (id: LevelId, density: number): Scene => PAINT[id](density);
