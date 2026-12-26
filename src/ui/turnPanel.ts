import { isFighting, isGone } from '../sim/fighter';
import { KINDS } from '../sim/tuning';
import type { World } from '../sim/types';
import type { Turn, TurnOptions } from '../turns';

/** El modo por turnos en pantalla: se escribe la orden o se pulsa, y se lee qué ha pasado. No hace falta la consola. */

const HELP = 'Palabras: izquierda, derecha, arriba, abajo, golpe, pesado, bloquear, esquivar, agarrar, beber, bolsa, esperar, ir:N y huir:N. '
  + 'Detrás, cuántos fotogramas dura (60 son un segundo). La coma encadena. Con ! al final no se para en los avisos.';

export const KILL = 'esperar 10, agarrar 20!';
export const SPARE = 'esperar 10, bloquear 20!';

export interface TurnTable {
  world: () => World;
  look: () => string;
  play: (orders: string, options?: TurnOptions) => Turn;
}

/** «pesado 30!» juega la orden entera aunque salten avisos. */
export function readOrder(text: string): { orders: string; options: TurnOptions } {
  const orders = text.trim().replace(/[!¡]+$/, '').trim();
  return { orders, options: { alert: !/!\s*$/.test(text) } };
}

/** Los botones, según lo que hay delante. */
export function quickOrders(w: World): [label: string, orders: string][] {
  if (w.phase === 'dead') return [];
  if (w.phase === 'choice') return w.ending ? [] : [['Rematarlo', KILL], ['Perdonarlo', SPARE]];
  const ahead = w.hero.facing > 0 ? 'derecha' : 'izquierda';
  const back = w.hero.facing > 0 ? 'izquierda' : 'derecha';
  const near = w.foes.filter((f) => isFighting(f) && !isGone(f) && !f.hidden && Math.abs(f.x - w.camX - 480) < 560)
    .sort((a, b) => Math.abs(a.x - w.hero.x) - Math.abs(b.x - w.hero.x)).slice(0, 4);
  return [
    ...(near.length ? [] : [['Avanzar', 'derecha 300'] as [string, string]]),
    ...near.map((f): [string, string] => [`Ir a ${KINDS[f.kind].name} ${f.id}`, `ir:${f.id} 40`]),
    ['Dos golpes', 'golpe 28, golpe 28'],
    ['Pesado', 'pesado 45'],
    ['Salto con mazazo', `esquivar ${ahead} 12, pesado ${ahead} 45!`],
    ['Bloquear', 'bloquear 30!'],
    ['Esquivar atrás', `esquivar ${back} 26!`],
    ['Agarrar', 'agarrar 20'],
    ['Beber', 'beber 60'],
    ['Esperar', 'esperar 20'],
  ];
}

export class TurnPanel {
  private readonly state: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly quick: HTMLElement;
  private shown = '';

  constructor(private readonly root: HTMLElement, private readonly table: TurnTable) {
    root.innerHTML = `<pre id="turn-state" role="log" tabindex="0" aria-label="Lo que ves"></pre>
      <div id="turn-orders">
        <form><input id="turn-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Orden" placeholder="ir:3 40, golpe 28, golpe 28"><button class="go" type="submit">Jugar</button></form>
        <div id="turn-quick"></div>
        <p>${HELP}</p>
      </div>`;
    this.state = root.querySelector('pre')!;
    this.input = root.querySelector('input')!;
    this.quick = root.querySelector('#turn-quick')!;
    root.querySelector('form')!.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.input.value.trim()) this.play(this.input.value);
      this.input.select();
    });
    this.quick.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      this.input.value = b.dataset.order!;
      this.play(b.dataset.order!);
    });
  }

  /** Al entrar en una incursión, o si algo cambia sin pasar por aquí. */
  refresh(): void {
    const w = this.table.world();
    const now = `${w.level.id}/${w.encounter}/${w.phase}/${w.stats.deaths}`;
    if (now === this.shown) return;
    this.show(w.phase === 'dead' ? 'Has caído. Pulsa «Levantarse» en la escena.' : 'Te toca.');
  }

  play(text: string): void {
    const { orders, options } = readOrder(text);
    try {
      const turn = this.table.play(orders, options);
      const { why, frames } = turn;
      this.show(`«${text.trim()}»: ${frames} fotogramas.${why.length ? ` Se para: ${why.join(', ')}.` : ''}`);
    } catch (e) { this.show((e as Error).message); }
  }

  private show(news: string): void {
    const w = this.table.world();
    this.shown = `${w.level.id}/${w.encounter}/${w.phase}/${w.stats.deaths}`;
    this.state.textContent = `${news}\n${this.table.look()}`;
    this.state.scrollTop = 0;
    this.quick.innerHTML = quickOrders(w).map(([label, orders]) => `<button type="button" data-order="${orders}">${label}</button>`).join('');
  }

  focus(): void { this.input.focus({ preventScroll: true }); }
  set hidden(v: boolean) { this.root.hidden = v; }
}
