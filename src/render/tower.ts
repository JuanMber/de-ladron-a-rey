import { glow } from './blaze';
import { paintHall } from './hall';
import { CHUNK, motes, type Scene } from './scene';

/** La gema late en la mesa, junto al trono de Yara. */
const HEART = { x: 3 * CHUNK + 763, y: 280 };

/** Por dentro de la Torre del Elefante: se entra y se sale por puertas de marfil. */
export const paintTowerHall = (density: number): Scene => paintHall(density, {
  level: 'torre',
  walls: [{ art: 'salon' }, { art: 'santuario' }, { art: 'salon', flip: true }, { art: 'camara' }, { art: 'salon' }],
  wallH: 398,
  fires: {
    salon: [{ x: 500, y: 248, hue: 'witch', size: 0.95 }],
    santuario: [{ x: 679, y: 249, hue: 'witch', size: 0.95 }, { x: 213, y: 214, hue: 'witch', size: 0.46 }],
    camara: [{ x: 886, y: 246, hue: 'witch', size: 0.95 }],
  },
  floor: 'suelo-torre',
  gloom: 0.5,
  alive(ctx, camX, time) {
    // Dos golpes y una pausa, como un corazón.
    const k = time % 1.5;
    const beat = Math.exp(-k * 6) + 0.7 * Math.exp(-Math.max(0, k - 0.28) * 6) * (k > 0.28 ? 1 : 0);
    glow(ctx, HEART.x - camX, HEART.y, 150, 130, 0.2 + 0.35 * beat, 'ruby');
  },
  front(ctx, camX, time) { motes(ctx, camX, time, '#b8f090', 30, 20); },
});
