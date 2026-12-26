import { glow } from './blaze';
import { paintHall } from './hall';
import { drawCocoon } from './spider';
import { CHUNK, motes, type Scene } from './scene';

/** La gema late en la mesa, junto al trono de Yara. */
const HEART = { x: 3 * CHUNK + 763, y: 280 };

/** Lo que cuelga del techo donde vive la araña: distancia, largo de la cuerda y tamaño. */
const LARDER = [[2352, 34, 0.33], [2446, 76, 0.24], [3002, 52, 0.36], [3096, 22, 0.25]] as const;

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
  swaps: [{
    // La mesa sin la gema: pared del lado, y el cojín hundido donde estaba.
    spot: 'corazon', chunk: 3, box: [730, 250, 76, 62],
    paint(ctx, img) {
      const k = img.width / CHUNK;
      ctx.drawImage(img, 655 * k, 250 * k, 70 * k, 41 * k, 733, 250, 70, 41);
      ctx.fillStyle = '#2a0a14';
      ctx.beginPath(); ctx.ellipse(765, 294, 34, 8, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#4a1420';
      ctx.beginPath(); ctx.ellipse(765, 297, 30, 5, 0, 0, 7); ctx.fill();
    },
  }],
  alive(ctx, camX, time, done) {
    // Dos golpes y una pausa, como un corazón.
    const k = time % 1.5;
    const beat = Math.exp(-k * 6) + 0.7 * Math.exp(-Math.max(0, k - 0.28) * 6) * (k > 0.28 ? 1 : 0);
    if (!done('corazon')) glow(ctx, HEART.x - camX, HEART.y, 150, 130, 0.2 + 0.35 * beat, 'ruby');
    for (const [x, y, size] of LARDER) if (x > camX - 60 && x < camX + 1020) drawCocoon(ctx, x - camX, y, size, time);
  },
  front(ctx, camX, time) { motes(ctx, camX, time, '#b8f090', 30, 20); },
});
