import { makeCanvas } from '../render/paint';

/** El grano del cuero y del pergamino, hecho una vez al arrancar: dos retales pequeños que se repiten. */
export function tan(root: HTMLElement): void {
  const patch = (light: string, dark: string, n: number): string => {
    const [c, ctx] = makeCanvas(160, 160);
    let seed = 7;
    const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const [x, y, r, turn] = [rnd() * 160, rnd() * 160, 1.5 + rnd() * 5, rnd() * 3];
      ctx.strokeStyle = i % 2 ? light : dark;
      ctx.lineWidth = 0.5 + rnd() * 0.7;
      // Cada arruga se repite en los bordes, para que el retal case consigo mismo.
      for (const dx of [-160, 0, 160]) for (const dy of [-160, 0, 160]) { ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r, r * 0.55, turn, 0.3, 2.6); ctx.stroke(); }
    }
    return `url(${c.toDataURL()})`;
  };
  root.style.setProperty('--hide', patch('rgba(255,214,160,.05)', 'rgba(0,0,0,.2)', 900));
  root.style.setProperty('--fibre', patch('rgba(255,246,216,.2)', 'rgba(92,54,20,.14)', 260));
}
