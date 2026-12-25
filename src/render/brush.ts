import { makeCanvas, seeded } from './paint';

/** Pinceladas sueltas de los efectos: se pintan una vez y luego solo se estampan. */

export type Smoke = 'dust' | 'witch' | 'soot' | 'gore' | 'ash' | 'lotus';
/** De la sombra a la luz. */
const SMOKE: Record<Smoke, readonly [string, string, string]> = {
  dust: ['74,60,50', '132,110,90', '184,160,132'],
  witch: ['20,56,38', '62,140,74', '160,226,130'],
  soot: ['20,17,20', '48,42,44', '92,80,74'],
  gore: ['50,6,8', '104,14,14', '150,34,26'],
  ash: ['58,52,38', '112,102,74', '160,150,112'],
  lotus: ['20,12,28', '58,36,74', '128,96,142'],
};
const cache = new Map<string, HTMLCanvasElement>();
function once(key: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D, rnd: () => number) => void, seed: number): HTMLCanvasElement {
  let c = cache.get(key);
  if (c) return c;
  const [canvas, ctx] = makeCanvas(w, h);
  paint(ctx, seeded(seed));
  c = canvas;
  cache.set(key, c);
  return c;
}

export const PUFFS = 3;
/** Voluta de humo o polvo, con su luz por arriba. */
export const puff = (tint: Smoke, i: number): HTMLCanvasElement => once(`${tint}${i}`, 96, 96, (ctx, rnd) => {
  for (const [layer, col] of SMOKE[tint].entries()) {
    for (let n = 0; n < 9; n++) {
      const a = rnd() * 6.28;
      const d = rnd() * (24 - layer * 4);
      const r = 10 + rnd() * (15 - layer * 3);
      const x = 48 + Math.cos(a) * d - layer * 2;
      const y = 50 + Math.sin(a) * d * 0.8 - layer * 7;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${col},${0.5 - layer * 0.12})`);
      g.addColorStop(0.6, `rgba(${col},${0.24 - layer * 0.05})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
}, 40 + i * 7);

export const SPLATS = 6;
/** Mancha de sangre en el suelo, ya en perspectiva. */
export const splat = (i: number): HTMLCanvasElement => once(`splat${i}`, 160, 72, (ctx, rnd) => {
  const blots: [number, number, number, number][] = [];
  for (let n = 0; n < 9; n++) { const a = rnd() * 6.28; const d = rnd() * 26; blots.push([80 + Math.cos(a) * d * 1.3, 36 + Math.sin(a) * d * 0.5, 12 + rnd() * 16, 6 + rnd() * 7]); }
  // Salpicones hacia fuera, cada vez más finos.
  for (let n = 0; n < 16; n++) { const a = rnd() * 6.28; const d = 0.7 + rnd() * 0.5; const r = 1.2 + rnd() * 3.4; blots.push([80 + Math.cos(a) * d * 62, 36 + Math.sin(a) * d * 27, r * 1.7, r * 0.8]); }
  for (const [grow, dy, col] of [[1, 0, '#2c0507'], [0.84, 0.6, '#560b0c'], [0.55, 1.4, '#6e110f']] as const) {
    ctx.fillStyle = col;
    for (const [x, y, w, h] of blots) { ctx.beginPath(); ctx.ellipse(x, y + dy, w * grow, h * grow, 0, 0, 7); ctx.fill(); }
  }
  // Brillo húmedo.
  ctx.lineCap = 'round';
  for (const [x, y, w, h] of blots.slice(0, 5)) {
    ctx.strokeStyle = `rgba(226,120,100,${0.16 + rnd() * 0.2})`; ctx.lineWidth = 1 + rnd() * 1.2;
    ctx.beginPath(); ctx.ellipse(x, y, w * 0.55, h * 0.5, 0, 3.5 + rnd(), 5 + rnd()); ctx.stroke();
  }
}, 90 + i * 13);

/** Cerco de hechizo o de grieta que avisa de dónde va a golpear algo. */
export const ring = (kind: 'witch' | 'steel'): HTMLCanvasElement => once(`ring${kind}`, 240, 240, (ctx, rnd) => {
  const [lit, mid] = kind === 'witch' ? ['214,255,170', '96,200,90'] : ['255,206,150', '214,96,48'];
  ctx.translate(120, 120);
  ctx.lineCap = 'round';
  // Trazo de pincel seco: muchos arcos cortos que no coinciden del todo.
  for (let n = 0; n < 130; n++) {
    const a = rnd() * 6.28;
    const inner = kind === 'witch' && n % 3 === 0;
    ctx.strokeStyle = `rgba(${rnd() < 0.4 ? lit : mid},${0.2 + rnd() * 0.4})`;
    ctx.lineWidth = 1 + rnd() * (inner ? 2 : 4);
    ctx.beginPath(); ctx.arc(0, 0, (inner ? 82 : 107) + (rnd() - 0.5) * 7, a, a + 0.15 + rnd() * 0.5); ctx.stroke();
  }
  if (kind === 'witch') {
    for (let n = 0; n < 12; n++) {
      ctx.save(); ctx.rotate((n / 12) * 6.283); ctx.translate(95, 0);
      ctx.strokeStyle = `rgba(${lit},.8)`; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-6, -7); ctx.bezierCurveTo(8, -8, -8, 2 + (n % 3) * 3, 6, 7); ctx.stroke();
      if (n % 2) { ctx.beginPath(); ctx.arc(3, -8, 1.6, 0, 7); ctx.stroke(); }
      ctx.restore();
    }
    return;
  }
  for (let n = 0; n < 9; n++) {
    let a = (n / 9) * 6.283 + rnd() * 0.4;
    ctx.strokeStyle = `rgba(${mid},.6)`; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let r = 34; r < 108; r += 14) { a += (rnd() - 0.5) * 0.26; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.stroke();
  }
}, kind === 'witch' ? 5 : 11);

/** Estampa centrada, girada y a su tamaño. */
export function stampAt(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number, w: number, h: number, turn = 0): void {
  if (!turn) { ctx.drawImage(img, x - w / 2, y - h / 2, w, h); return; }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

interface Edge { x: number; y: number; bx: number; by: number }
/** Estela del arma: pinceladas de luz que se afinan hacia la cola. */
export function sweep(ctx: CanvasRenderingContext2D, trail: readonly Edge[], camX: number, rgb: string, strength: number): void {
  if (trail.length < 3) return;
  const at = (e: Edge, t: number): [number, number] => [e.bx + (e.x - e.bx) * t - camX, e.by + (e.y - e.by) * t];
  const curve = (pts: [number, number][], join: boolean): void => {
    if (join) ctx.lineTo(...pts[0]!); else ctx.moveTo(...pts[0]!);
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i]!;
      const [nx, ny] = pts[i + 1]!;
      ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    ctx.lineTo(...pts[pts.length - 1]!);
  };
  const tail = at(trail[0]!, 1);
  const head = at(trail[trail.length - 1]!, 1);
  ctx.globalCompositeOperation = 'lighter';
  for (const [from, to, a] of [[0, 1, 0.1], [0.36, 1, 0.13], [0.62, 1, 0.17], [0.7, 0.78, 0.2], [0.84, 1, 0.24], [0.95, 1, 0.5]] as const) {
    const g = ctx.createLinearGradient(...tail, ...head);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},${a * strength})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    curve(trail.map((e) => at(e, to)), false);
    // Por dentro se junta con el filo en la cola: así acaba en punta.
    curve(trail.map((e, i) => at(e, to + (from - to) * Math.min(1, (i / (trail.length - 1)) * 1.6))).reverse(), true);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}
