/** Piezas de página que se repiten en el mapa, la taberna, el botín y el marcador. */

/** Una miniatura. El texto va al lado: para quien no la ve, sobra. */
export const pic = (url: string, cls = ''): string => `<img class="pic ${cls}" src="${url}" alt="" draggable="false">`;

export interface Fx { text: string; good: boolean }
/** Líneas con su más o su menos. Van dentro de botones: por eso no son una lista. */
export const effects = (all: readonly Fx[]): string =>
  (all.length ? `<span class="fx">${all.map((x) => `<span class="${x.good ? 'good' : 'bad'}"><span class="sr">${x.good ? 'A favor: ' : 'En contra: '}</span>${x.text}</span>`).join('')}</span>` : '');

export interface Card {
  /** Atributos del botón: qué pasa al pulsarlo. */
  data: string;
  art: string;
  /** Rostros a sangre; lo demás, sobre pergamino. */
  face?: boolean;
  name: string;
  hint: string;
  /** Lo que cuesta o lo que se saca. */
  tag?: string;
  /** Por qué no se puede, o qué falta. */
  why?: string;
  /** Lo que se gana y lo que se pierde. */
  fx?: readonly Fx[];
  /** `on`, elegido; `off`, no se puede; `poor`, no llega el oro. */
  state?: 'on' | 'off' | 'poor' | undefined;
  /** Elegida y sin vuelta atrás: ya no se pulsa. */
  held?: boolean;
  /** Solo en las que se marcan y se desmarcan. */
  pressed?: boolean;
}

/** Tarjeta de cuero con su miniatura. Toda ella es el botón. */
export const card = (c: Card): string =>
  `<button type="button" class="card ${c.state ? `is-${c.state}` : ''}" ${c.data} ${c.pressed === undefined ? '' : `aria-pressed="${c.pressed}"`} aria-disabled="${c.state === 'off' || c.state === 'poor' || !!c.held}">
    ${pic(c.art, c.face ? 'face' : '')}<span class="what"><b>${c.name}</b>${c.hint && `<small>${c.hint}</small>`}${c.why ? `<small class="why">${c.why}</small>` : ''}${effects(c.fx ?? [])}</span>${c.tag ? `<span class="tag">${c.tag}</span>` : ''}</button>`;
export const cards = (all: readonly string[], cls = ''): string => `<div class="cards ${cls}">${all.join('')}</div>`;

/** Lo que ya llevas: se ve, no se pulsa. */
export const worn = (art: string, name: string, hint: string, mark = 'Puesto'): string =>
  `<li class="card worn">${pic(art)}<span class="what"><b>${name}</b><small>${hint}</small></span><span class="tag">${mark}</span></li>`;
