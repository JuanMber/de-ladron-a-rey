import { glow } from './blaze';
import { paintHall, type Swap } from './hall';
import { CHUNK, GROUND, motes, VIEW_H, type Scene } from './scene';

const TEMPLE = 4 * CHUNK;
/** Los ojos de la serpiente del relieve. */
const EYES = [{ x: TEMPLE + 454, y: 109 }, { x: TEMPLE + 495, y: 109 }];

/** La reja, abierta: el arco de la celda vacía de la misma lámina, puesto sobre el de la cerrada. */
const openCell = (spot: string, chunk: number): Swap => ({
  spot, chunk, box: [98, 60, 256, 338],
  paint(ctx, img) {
    const k = img.width / CHUNK;
    // Solo el arco, siguiendo sus piedras: alrededor sigue la pared que había.
    ctx.save();
    ctx.beginPath();
    for (const [x, y] of ARCH) ctx.lineTo(x, y);
    ctx.clip();
    ctx.drawImage(img, 648 * k, 60 * k, 248 * k, 338 * k, 102, 60, 248, 338);
    ctx.restore();
  },
});
/** La puerta de madera, abierta hacia dentro: se ve el canto, y lo demás es oscuridad. */
const openDoor = (spot: string, chunk: number): Swap => ({
  spot, chunk, box: [762, 176, 110, 216],
  paint(ctx, img) {
    const k = img.width / CHUNK;
    const [x, y, w, h] = DOOR;
    const dark = ctx.createLinearGradient(0, y, 0, y + h);
    dark.addColorStop(0, '#050406'); dark.addColorStop(0.8, '#0b080a'); dark.addColorStop(1, '#1c1512');
    ctx.fillStyle = dark;
    ctx.fillRect(x, y, w, h);
    ctx.drawImage(img, x * k, y * k, w * k, h * k, x + w - 24, y, 24, h);
    ctx.fillStyle = 'rgba(5,4,6,.45)';
    ctx.fillRect(x + w - 24, y, 24, h);
  },
});
const ARCH = [[104, 398], [104, 202], [112, 178], [131, 140], [171, 100], [205, 78], [231, 69], [256, 76], [290, 95], [328, 134], [348, 175], [350, 202], [350, 398]] as const;
const DOOR = [769, 183, 88, 205] as const;

export const paintDungeon = (density: number): Scene => paintHall(density, {
  level: 'mazmorras',
  walls: [{ art: 'celdas' }, { art: 'celdas-2' }, { art: 'celdas', flip: true }, { art: 'celdas-2', flip: true }, { art: 'templo' }],
  wallH: 400,
  fires: {
    celdas: [{ x: 500, y: 152, hue: 'fire', size: 0.46 }],
    'celdas-2': [{ x: 698, y: 152, hue: 'fire', size: 0.46 }],
    templo: [{ x: 203, y: 269, hue: 'witch', size: 0.95 }, { x: 796, y: 269, hue: 'witch', size: 0.95 }],
  },
  floor: 'suelo-losas',
  gloom: 1,
  swaps: [openCell('celda1', 0), openDoor('cosas', 1), openCell('celda2', 2), openDoor('celda3', 3)],
  // La luz de las brujas ya se nota antes de llegar al templo.
  tint(ctx, x0) {
    const eerie = (to: number, end: number): CanvasGradient => {
      const g = ctx.createLinearGradient(TEMPLE - 420, 0, to, 0);
      g.addColorStop(0, 'rgba(20,58,44,0)');
      g.addColorStop(420 / (to - TEMPLE + 420), 'rgba(20,58,44,.34)');
      g.addColorStop(1, `rgba(20,58,44,${end})`);
      return g;
    };
    ctx.fillStyle = eerie(TEMPLE + 360, 0);
    ctx.fillRect(x0, 0, CHUNK, GROUND + 4);
    ctx.fillStyle = eerie(TEMPLE + 361, 0.34);
    ctx.fillRect(x0, GROUND + 4, CHUNK, VIEW_H);
  },
  alive(ctx, camX, time) {
    for (const e of EYES) glow(ctx, e.x - camX, e.y, 34, 28, 0.45 + 0.3 * Math.sin(time * 1.7), 'witch');
  },
  front(ctx, camX, time) { motes(ctx, camX, time, camX > TEMPLE - 500 ? '#b6d8a0' : '#cfc0a4', 26, -9); },
});
