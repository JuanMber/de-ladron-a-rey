import {
  attitudes, bidsAt, buy, changesAt, COMPANION_IDS, COMPANIONS, FACTIONS, factionsOf, GEAR, isOpen, MAX_WINE, declines, epilogue, menAt, nodeOf, nodesOf, OFFERS, price, refusal, RISK, stageCleared, startOf, TAX, TROOP_IDS, TROOPS, waresOf,
  type Attitude, type Campaign, type FactionId, type Good, type Offer, type StageId, type Realm, type Report, type TroopId,
} from '../campaign/campaign';
import { LEVELS, type LevelId } from '../sim/levels';
import { BAG, ITEMS, WEAPONS } from '../sim/tuning';
import { itemArt } from '../render/items';
import type { GoalState, ItemId } from '../sim/types';
import { planOf } from './goals';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const ATTITUDE: Record<Attitude, string> = {
  temen: 'Te temen', precio: 'Precio a tu cabeza', contratan: 'Te contratan', indiferentes: 'Indiferentes',
};
/** A un rey no lo contratan: lo apoyan, lo temen o conspiran. */
const AT_COURT: Record<Attitude, string> = { temen: 'Miedo', precio: 'En tu contra', contratan: 'De tu lado', indiferentes: 'Esperan a ver' };
const mood = (c: Campaign, f: FactionId): string =>
  attitudes(c, f).map((a) => `<b class="is-${a}">${(c.stage === 'rey' ? AT_COURT : ATTITUDE)[a]}</b>`).join(' ');

const icons = new Map<ItemId, string>();
/** El dibujo de un objeto, para meterlo en la página. */
export function itemIcon(id: ItemId): string {
  let url = icons.get(id);
  if (!url) { url = itemArt(id).toDataURL(); icons.set(id, url); }
  return `<img src="${url}" alt="" width="30" height="30">`;
}

/** No es que falte oro: es que no serviría de nada. */
const useless = (c: Campaign, good: Good): boolean => (good === 'repair' || good.startsWith('bribe:')) && refusal(c, good) !== null && refusal(c, good) !== 'No te llega el oro';

type Tab = 'raid' | 'tavern' | 'memory';
const TABS: readonly [Tab, string][] = [['raid', 'Incursión'], ['tavern', 'Taberna'], ['memory', 'Memoria']];

const LOOT: Record<LevelId, string> = {
  callejon: 'y a elegir: hacha, jubón o más oro', caravana: 'y a elegir: lanza, capa o vino',
  mazmorras: 'y a elegir: daga, brazales o fama', torre: 'y el fin de la etapa de ladrón',
  aldea: 'y a elegir: maza, cota de malla o vino', puente: 'y a elegir: mandoble, escudo grande o más oro',
  foso: 'y a elegir: un aliado, piel de lobo o fama', fortaleza: 'y el fin de la etapa de mercenario',
  alcoba: 'y a elegir: hacha, coraza real o más oro', shamar: 'y a elegir: mandoble, un hombre más o reputación',
  shamu: 'y a elegir: maza, escudo grande o vino', trono: 'y el final de tu historia',
};

/** El mapa: nodos sobre la pintura y un panel al lado. Solo pinta y avisa; las reglas están en `campaign`. */
export class MapScreen {
  private node: LevelId = 'callejon';
  private tab: Tab = 'raid';
  private c!: Campaign;
  /** Con quién se firma; `null` es ir por cuenta propia. */
  private realm: Realm | null = null;
  private troop: TroopId = 'dragones';

  constructor(
    private readonly nodes: HTMLElement,
    private readonly panel: HTMLElement,
    private readonly on: { enter: (id: LevelId, realm: Realm | null, troop: TroopId) => void; grow: () => void; change: (c: Campaign) => void },
  ) {
    nodes.addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-node]')?.dataset.node as LevelId | undefined;
      if (!id) return;
      this.node = id;
      this.tab = 'raid';
      this.haggle();
      this.refresh();
      this.top();
    });
    panel.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
      if (!el) return;
      const { tab, good, enter, realm, troop } = el.dataset;
      if (tab) { this.tab = tab as Tab; this.refresh(`[data-tab=${tab}]`); this.top(); }
      else if (el.dataset.grow !== undefined) this.on.grow();
      else if (realm !== undefined && el.getAttribute('aria-disabled') !== 'true') { this.realm = (realm || null) as Realm | null; this.refresh(`[data-realm="${realm}"]`); }
      else if (troop && el.getAttribute('aria-disabled') !== 'true') { this.troop = troop as TroopId; this.refresh(`[data-troop=${troop}]`); }
      else if (good && el.getAttribute('aria-disabled') !== 'true') {
        this.c = buy(this.c, good as Good);
        this.on.change(this.c);
        this.refresh(`[data-good="${good}"]`);
      } else if (enter !== undefined) this.on.enter(this.node, this.realm, this.troop);
    });
  }

  show(c: Campaign): void {
    this.c = c;
    this.tab = 'raid';
    // Propone lo siguiente que falta por hacer.
    this.node = nodesOf(c).find((n) => c.done[n.id] === undefined && isOpen(c, n.id))?.id ?? (nodeOf(this.node).stage === c.stage ? this.node : nodesOf(c)[0]!.id);
    this.haggle();
    this.refresh();
    this.nodes.querySelector<HTMLElement>(`[data-node=${this.node}]`)?.focus({ preventScroll: true });
  }

  /** Propone el contrato que mejor paga. */
  private haggle(): void {
    if (declines(this.c, this.troop)) this.troop = 'dragones';
    this.realm = bidsAt(this.c, this.node).filter((b) => !b.refused).sort((a, b) => b.pay - a.pay)[0]?.realm ?? null;
  }

  private refresh(focus?: string): void {
    const { c } = this;
    const held = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.node : undefined;
    this.nodes.innerHTML = nodesOf(c).map((n) => {
      const fate = c.done[n.id];
      const state = !isOpen(c, n.id) ? 'Cerrada' : fate ? (n.id === 'torre' || n.id === 'shamu' || fate === 'killed' ? 'Hecho: remate' : 'Hecho: perdón') : `Riesgo ${RISK[n.risk]!.toLowerCase()}`;
      return `<button type="button" data-node="${n.id}" class="${fate ? 'done' : ''} ${isOpen(c, n.id) ? '' : 'shut'} ${n.at[0] > 0.45 ? 'edge' : ''} ${{ alcoba: 'west', shamu: 'under' }[n.id as string] ?? ''}" aria-pressed="${n.id === this.node}"
        style="left:${n.at[0] * 100}%;top:${n.at[1] * 100}%"><i></i><span>${n.name}<small>${state}</small></span></button>`;
    }).join('');
    if (held) this.nodes.querySelector<HTMLElement>(`[data-node=${held}]`)?.focus({ preventScroll: true });
    const body = { raid: () => this.raid(), tavern: () => this.tavern(), memory: () => this.memory() }[this.tab]();
    const at = this.scroller?.scrollTop ?? 0;
    this.panel.innerHTML = `<div class="scroll">${this.purse()}
      <nav>${TABS.map(([id, name]) => `<button type="button" data-tab="${id}" aria-pressed="${id === this.tab}">${id === 'tavern' && c.stage === 'rey' ? 'Consejo' : name}</button>`).join('')}</nav>
      <div class="body">${body}</div></div>${this.tab === 'raid' ? this.foot() : ''}`;
    this.scroller!.scrollTop = at;
    if (focus) this.panel.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }

  /** Lo que se desplaza. Los botones de entrar van aparte, para no tapar nada. */
  private get scroller(): HTMLElement | null { return this.panel.querySelector('.scroll'); }
  private top(): void { this.scroller!.scrollTop = 0; }

  private foot(): string {
    const { c } = this;
    const open = isOpen(c, this.node);
    return `<div class="foot">${GROW[c.stage] && stageCleared(c) ? `<button type="button" data-grow>${GROW[c.stage]}</button>` : ''}
      <button type="button" class="go" data-enter ${open ? '' : 'disabled'}>${!open ? 'Cerrada' : startOf(c, this.node) ? `Seguir por la pelea ${startOf(c, this.node) + 1} de ${LEVELS[this.node].encounters.length}` : c.done[this.node] !== undefined ? 'Volver a entrar' : 'Entrar'}</button></div>`;
  }

  private purse(): string {
    const { c } = this;
    const uses = c.uses === null ? '' : ` (${c.uses})`;
    const gear = c.gear.map((g) => GEAR[g].name);
    return `<p class="purse"><span><b>${c.gold}</b> de oro</span><span><b>${c.wine}</b> de vino</span><span>${[WEAPONS[c.weapon].name + uses, ...gear].join(', ')}</span>${c.bag.map((i) => `<span class="item">${itemIcon(i)}${ITEMS[i].name}</span>`).join('')}</p>`;
  }

  private raid(): string {
    const { c } = this;
    const n = nodeOf(this.node);
    const open = isOpen(c, n.id);
    const done = c.done[n.id] !== undefined;
    const changes = changesAt(c, n.id);
    const plan = planOf(LEVELS[n.id]);
    return `<h2>${n.name}</h2><p>${n.what}</p>
      ${plan.length ? `<h3>A qué vas</h3><ul class="aims">${plan.map((g) => `<li class="${g.main ? 'main' : ''}">${g.text}${g.main ? '' : ' <small>(si puedes)</small>'}</li>`).join('')}</ul>` : ''}
      ${n.bids && open ? this.contracts() : ''}
      ${n.men && open ? this.troops() : ''}
      <dl>
        <div><dt>Riesgo</dt><dd><span class="pips" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= n.risk ? 'on' : ''}"></i>`).join('')}</span>${RISK[n.risk]}</dd></div>
        <div><dt>Botín</dt><dd>${done ? `${Math.round(n.gold / 2)} de oro, lo que queda` : `${n.gold} de oro ${LOOT[n.id]}`}</dd></div>
        ${n.bids ? '' : `<div><dt>Controla</dt><dd>${n.owner ? `${FACTIONS[n.owner].name} ${mood(c, n.owner)}` : n.holder ?? ''}</dd></div>`}
        ${c.companion ? `<div><dt>Contigo</dt><dd>${COMPANIONS[c.companion].name}</dd></div>` : ''}
      </dl>
      ${changes.length ? `<h3>${c.raids ? 'El mapa recuerda' : 'Antes de entrar'}</h3><ul>${changes.map((x) => `<li class="${x.good ? 'good' : 'bad'}">${x.text}</li>`).join('')}</ul>` : ''}`;
  }

  private contracts(): string {
    const row = (realm: Realm | null, name: string, hint: string, no = false): string =>
      `<button type="button" data-realm="${realm ?? ''}" aria-pressed="${this.realm === realm}" aria-disabled="${no}"><b>${name}</b><small>${hint}</small></button>`;
    const troop = { corona: 'dos lanceros', clanes: 'dos guerreros' };
    return `<h3>¿Por quién luchas?</h3><div class="bids">
      ${bidsAt(this.c, this.node).map((b) => row(b.realm, FACTIONS[b.realm].name, b.refused ?? `${b.pay} de oro y ${troop[b.realm]}`, b.refused !== null)).join('')}
      ${row(null, 'Por mi cuenta', 'Sin paga y sin tropas')}</div>`;
  }

  private troops(): string {
    const men = menAt(this.c, this.node);
    return `<h3>¿Quién va contigo?</h3><div class="bids">${TROOP_IDS.map((t) => {
      const no = declines(this.c, t);
      return `<button type="button" data-troop="${t}" aria-pressed="${this.troop === t}" aria-disabled="${no !== null}"><b>${TROOPS[t].name}</b><small>${no ?? TROOPS[t].hint}</small></button>`;
    }).join('')}</div><p>${men} hombres en total. Quien cae no vuelve.</p>`;
  }

  private merchant(row: (good: Good, name: string, hint: string, label?: string) => string): string {
    return `<h3>El mercader de Estigia</h3><p>Lo que vende se usa una vez.${this.c.stage === 'ladron' ? ' El veneno ablanda a brutos y capitanes. El loto saca de la pelea a varios de golpe.' : ''} ${this.c.bag.length < BAG ? `En la bolsa caben ${BAG} y llevas ${this.c.bag.length}.` : 'Llevas la bolsa llena: gasta algo antes de comprar más.'}</p>
      <ul class="shop wares">${waresOf(this.c).map((i) => row(`item:${i}`, itemIcon(i) + ITEMS[i].name, ITEMS[i].hint)).join('')}</ul>`;
  }

  private council(row: (good: Good, name: string, hint: string, label?: string) => string): string {
    const { c } = this;
    const crew = COMPANION_IDS.filter((id) => COMPANIONS[id].when(c));
    return `<h2>Consejo</h2>
      <h3>A tu lado</h3><p>Uno por incursión, además de la tropa. Si cae, se levanta al acabar la pelea.</p><ul class="shop">${crew.map((id) => row(`hire:${id}`, COMPANIONS[id].name, COMPANIONS[id].hint)).join('')}</ul>
      <h3>El reino</h3><ul class="shop">
        ${row('tax', 'Subir los impuestos', 'El pueblo lo recordará.', `+${TAX} de oro`)}
        ${row('bribe:nobles', 'Repartir tierras a los nobles', 'Conspiran menos.')}
        ${row('bribe:pueblo', 'Abrir los graneros al pueblo', 'Olvida parte de lo que hiciste.')}
        ${row('wine', 'Odre de vino', `Cura en la pelea. Llevas ${c.wine} de ${MAX_WINE}.`)}
        ${row('repair', 'Afilar el arma', 'La deja como nueva.')}
      </ul>${this.merchant(row)}`;
  }

  private tavern(): string {
    const { c } = this;
    const row = (good: Good, name: string, hint: string, label?: string): string => {
      const no = refusal(c, good);
      return `<li><div><b>${name}</b><small>${good.startsWith('item:') || !no ? hint : `<span class="no">${no}</span>`}</small></div>
        <button type="button" data-good="${good}" aria-disabled="${no !== null}">${useless(c, good) ? 'No hace falta' : label ?? (price(c, good) ? `${price(c, good)} de oro` : 'Gratis')}</button></li>`;
    };
    if (c.stage === 'rey') return this.council(row);
    const war = c.stage === 'mercenario';
    const [smith, cellar] = factionsOf(c).map((f) => FACTIONS[f].theirs);
    const crew = war ? COMPANION_IDS.filter((id) => COMPANIONS[id].when(c)) : [];
    return `<h2>Taberna</h2>
      ${war ? `<h3>Compañeros</h3><p>Uno por incursión. Si cae, se levanta al acabar la pelea.</p><ul class="shop">${crew.map((id) => row(`hire:${id}`, COMPANIONS[id].name, COMPANIONS[id].hint)).join('')}</ul><h3>Provisiones</h3>` : ''}
      <p>El vino lo venden ${cellar} y la forja es cosa de ${smith}. Cada uno cobra según te mire.</p>
      <ul class="shop">
        ${row('wine', 'Odre de vino', `Cura en la pelea. Llevas ${c.wine} de ${MAX_WINE}.`)}
        ${row('repair', 'Afilar el arma', 'La deja como nueva.')}
        ${factionsOf(c).map((f) => row(`bribe:${f}`, `Sobornar a ${FACTIONS[f].theirs}`, 'Olvidan parte de lo que hiciste: dejan de cobrarte de más y de mandar a alguien a por ti.')).join('')}
      </ul>${this.merchant(row)}`;
  }

  private memory(): string {
    const { c } = this;
    return `<h2>Memoria</h2>
      <dl>${factionsOf(c).map((f) => `<div><dt>${FACTIONS[f].name}</dt><dd>${mood(c, f)}</dd></div>`).join('')}
      ${c.stage === 'ladron' ? '<div><dt>El culto</dt><dd><b class="is-precio">Te quiere muerto</b></dd></div>' : ''}</dl>
      ${c.log.length ? `<ul class="log">${c.log.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p>Zamora aún no sabe quién eres.</p>'}`;
  }
}

const GROW: Record<StageId, string> = { ladron: 'Diez años después: ser mercenario', mercenario: 'Años después: ser rey', rey: '' };

const TITLES: Record<LevelId, readonly [killed: string, spared: string]> = {
  callejon: ['El capitán ha muerto', 'El capitán te debe la vida'],
  caravana: ['El Tuerto ha muerto', 'El Tuerto te debe la vida'],
  mazmorras: ['Sales por encima de un sacerdote', 'Sales con lo que sabía el sacerdote'],
  torre: ['La Torre del Elefante es tuya', 'La Torre del Elefante es tuya'],
  aldea: ['La Loba ha muerto', 'La Loba te debe la vida'],
  puente: ['El puente es tuyo', 'El puente es tuyo, y su campeón vive'],
  foso: ['El simio gris ha muerto', 'El simio gris corre libre'],
  fortaleza: ['La fortaleza es tuya', 'La fortaleza y la Compañía son tuyas'],
  alcoba: ['Ascalante no verá amanecer', 'Ascalante te debe la vida'],
  shamar: ['Shamar resiste y Koth no tiene rey', 'Shamar resiste y Koth paga'],
  shamu: ['La llanura de Shamu es tuya', 'La llanura de Shamu es tuya'],
  trono: ['El trono vuelve a ser tuyo', 'El trono vuelve a ser tuyo'],
};

/** Lo que te llevas y lo que ha cambiado, antes de volver al mapa. */
export function showSpoils(root: HTMLElement, c: Campaign, level: LevelId, report: Report | null, tally: readonly [string, string | number][], goals: readonly { state: GoalState; text: string }[], pick: (o: Offer | null, grow: boolean) => void): void {
  const offers = c.pending === level ? OFFERS[level] : [];
  const last = nodeOf(level).last && stageCleared(c) && (report?.first ?? false);
  const { stage } = nodeOf(level);
  const ending = {
    ladron: ['Aquí acaba la etapa de ladrón. Lo que dejas detrás decidirá quién quiera contratar tu espada.'],
    mercenario: ['Aquí acaba la etapa de mercenario. Tienes un ejército sin dueño, y en Tarantia hay un rey, Numedides, al que ya no quiere nadie.'],
    rey: epilogue(c),
  }[stage];
  const next = last ? { ladron: 'Diez años después', mercenario: 'Años después', rey: '' }[stage] : '';
  const close = last ? ending.map((t) => `<p>${t}</p>`).join('') : '';
  const news = report ? `<ul class="news">${report.news.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
  // La historia del rey se cierra después de contar su última incursión.
  root.innerHTML = `<div class="inner">
    <h2>${TITLES[level][c.done[level] === 'killed' ? 0 : 1]}</h2>
    ${goals.length ? `<ul class="aims">${goals.map((g) => `<li class="${g.state}">${g.text}</li>`).join('')}</ul>` : ''}
    ${stage === 'rey' ? news + close : close + news}
    ${offers.length ? `<h3>Elige una cosa</h3><div class="offers">${offers.map((o, i) => `<button type="button" data-i="${i}"><small>${o.kind}</small><b>${o.name}</b><span>${o.hint}${
      o.weapon && c.weapon !== 'sword' ? ` Dejas: ${WEAPONS[c.weapon].name.toLowerCase()}.` : ''}</span></button>`).join('')}</div>` : ''}
    ${report ? `<dl class="tally">${report.pay.map((p) => `<div><dt>${p.label}</dt><dd>+${p.gold} de oro</dd></div>`).join('')}
      ${tally.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
    ${offers.length ? '' : `<div class="row">${next ? `<button type="button" class="go" data-i="-2">${next}</button>` : ''}<button type="button" class="${next ? '' : 'go'}" data-i="-1">Al mapa</button></div>`}
  </div>`;
  root.hidden = false;
  root.scrollTop = 0;
  root.onclick = (e) => {
    const i = (e.target as HTMLElement).closest<HTMLElement>('[data-i]')?.dataset.i;
    if (i === undefined) return;
    root.hidden = true;
    root.onclick = null;
    pick(offers[Number(i)] ?? null, i === '-2');
  };
  root.querySelector<HTMLElement>('h2')!.tabIndex = -1;
  root.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
}
