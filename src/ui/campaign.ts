import {
  attitudes, bidsAt, buy, changesAt, COMPANION_IDS, COMPANIONS, FACTIONS, factionsOf, GEAR, isOpen, MAX_WINE, nodeOf, nodesOf, OFFERS, price, refusal, RISK, stageCleared,
  type Attitude, type Campaign, type FactionId, type Good, type Offer, type Realm, type Report,
} from '../campaign/campaign';
import type { LevelId } from '../sim/levels';
import { WEAPONS } from '../sim/tuning';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const ATTITUDE: Record<Attitude, string> = {
  temen: 'Te temen', precio: 'Precio a tu cabeza', contratan: 'Te contratan', indiferentes: 'Indiferentes',
};
const mood = (c: Campaign, f: FactionId): string =>
  attitudes(c, f).map((a) => `<b class="is-${a}">${ATTITUDE[a]}</b>`).join(' ');

type Tab = 'raid' | 'tavern' | 'memory';
const TABS: readonly [Tab, string][] = [['raid', 'Incursión'], ['tavern', 'Taberna'], ['memory', 'Memoria']];

const LOOT: Record<LevelId, string> = {
  callejon: 'y a elegir: hacha, jubón o más oro', caravana: 'y a elegir: lanza, capa o vino',
  mazmorras: 'y a elegir: daga, brazales o fama', torre: 'y el fin de la etapa de ladrón',
  aldea: 'y a elegir: maza, cota de malla o vino', puente: 'y a elegir: mandoble, escudo grande o más oro',
  foso: 'y a elegir: un aliado, piel de lobo o fama', fortaleza: 'y el fin de la etapa de mercenario',
};

/** El mapa: nodos sobre la pintura y un panel al lado. Solo pinta y avisa; las reglas están en `campaign`. */
export class MapScreen {
  private node: LevelId = 'callejon';
  private tab: Tab = 'raid';
  private c!: Campaign;
  /** Con quién se firma; `null` es ir por cuenta propia. */
  private realm: Realm | null = null;

  constructor(
    private readonly nodes: HTMLElement,
    private readonly panel: HTMLElement,
    private readonly on: { enter: (id: LevelId, realm: Realm | null) => void; grow: () => void; change: (c: Campaign) => void },
  ) {
    nodes.addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-node]')?.dataset.node as LevelId | undefined;
      if (!id) return;
      this.node = id;
      this.tab = 'raid';
      this.haggle();
      this.refresh();
      this.panel.scrollTop = 0;
    });
    panel.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
      if (!el) return;
      const { tab, good, enter, realm } = el.dataset;
      if (tab) { this.tab = tab as Tab; this.refresh(`[data-tab=${tab}]`); this.panel.scrollTop = 0; }
      else if (el.dataset.grow !== undefined) this.on.grow();
      else if (realm !== undefined && el.getAttribute('aria-disabled') !== 'true') { this.realm = (realm || null) as Realm | null; this.refresh(`[data-realm="${realm}"]`); }
      else if (good && el.getAttribute('aria-disabled') !== 'true') {
        this.c = buy(this.c, good as Good);
        this.on.change(this.c);
        this.refresh(`[data-good="${good}"]`);
      } else if (enter !== undefined) this.on.enter(this.node, this.realm);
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
    this.realm = bidsAt(this.c, this.node).filter((b) => !b.refused).sort((a, b) => b.pay - a.pay)[0]?.realm ?? null;
  }

  private refresh(focus?: string): void {
    const { c } = this;
    const held = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.node : undefined;
    this.nodes.innerHTML = nodesOf(c).map((n) => {
      const fate = c.done[n.id];
      const state = !isOpen(c, n.id) ? 'Cerrada' : fate ? (n.id === 'torre' || fate === 'killed' ? 'Hecho: remate' : 'Hecho: perdón') : `Riesgo ${RISK[n.risk]!.toLowerCase()}`;
      return `<button type="button" data-node="${n.id}" class="${fate ? 'done' : ''} ${isOpen(c, n.id) ? '' : 'shut'} ${n.at[0] > 0.45 ? 'edge' : ''}" aria-pressed="${n.id === this.node}"
        style="left:${n.at[0] * 100}%;top:${n.at[1] * 100}%"><i></i><span>${n.name}<small>${state}</small></span></button>`;
    }).join('');
    if (held) this.nodes.querySelector<HTMLElement>(`[data-node=${held}]`)?.focus({ preventScroll: true });
    const body = { raid: () => this.raid(), tavern: () => this.tavern(), memory: () => this.memory() }[this.tab]();
    this.panel.innerHTML = `${this.purse()}
      <nav>${TABS.map(([id, name]) => `<button type="button" data-tab="${id}" aria-pressed="${id === this.tab}">${name}</button>`).join('')}</nav>
      <div class="body">${body}</div>`;
    if (focus) this.panel.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }

  private purse(): string {
    const { c } = this;
    const uses = c.uses === null ? '' : ` (${c.uses})`;
    const gear = c.gear.map((g) => GEAR[g].name);
    return `<p class="purse"><span><b>${c.gold}</b> de oro</span><span><b>${c.wine}</b> de vino</span><span>${[WEAPONS[c.weapon].name + uses, ...gear].join(', ')}</span></p>`;
  }

  private raid(): string {
    const { c } = this;
    const n = nodeOf(this.node);
    const open = isOpen(c, n.id);
    const done = c.done[n.id] !== undefined;
    const changes = changesAt(c, n.id);
    return `<h2>${n.name}</h2><p>${n.what}</p>
      ${n.bids && open ? this.contracts() : ''}
      <dl>
        <div><dt>Riesgo</dt><dd><span class="pips" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= n.risk ? 'on' : ''}"></i>`).join('')}</span>${RISK[n.risk]}</dd></div>
        <div><dt>Botín</dt><dd>${done ? `${Math.round(n.gold / 2)} de oro, lo que queda` : `${n.gold} de oro ${LOOT[n.id]}`}</dd></div>
        ${n.bids ? '' : `<div><dt>Controla</dt><dd>${n.owner ? `${FACTIONS[n.owner].name} ${mood(c, n.owner)}` : n.holder ?? ''}</dd></div>`}
        ${c.companion ? `<div><dt>Contigo</dt><dd>${COMPANIONS[c.companion].name}</dd></div>` : ''}
      </dl>
      ${changes.length ? `<h3>${c.raids ? 'El mapa recuerda' : 'Antes de entrar'}</h3><ul>${changes.map((x) => `<li class="${x.good ? 'good' : 'bad'}">${x.text}</li>`).join('')}</ul>` : ''}
      ${c.stage === 'ladron' && stageCleared(c) ? '<button type="button" data-grow>Diez años después: ser mercenario</button>' : ''}
      <button type="button" class="go" data-enter ${open ? '' : 'disabled'}>${!open ? 'Cerrada' : done ? 'Volver a entrar' : 'Entrar'}</button>`;
  }

  private contracts(): string {
    const row = (realm: Realm | null, name: string, hint: string, no = false): string =>
      `<button type="button" data-realm="${realm ?? ''}" aria-pressed="${this.realm === realm}" aria-disabled="${no}"><b>${name}</b><small>${hint}</small></button>`;
    const troop = { corona: 'dos lanceros', clanes: 'dos guerreros' };
    return `<h3>¿Por quién luchas?</h3><div class="bids">
      ${bidsAt(this.c, this.node).map((b) => row(b.realm, FACTIONS[b.realm].name, b.refused ?? `${b.pay} de oro y ${troop[b.realm]}`, b.refused !== null)).join('')}
      ${row(null, 'Por mi cuenta', 'Sin paga y sin tropas')}</div>`;
  }

  private tavern(): string {
    const { c } = this;
    const row = (good: Good, name: string, hint: string): string => {
      const no = refusal(c, good);
      return `<li><div><b>${name}</b><small>${no ?? hint}</small></div>
        <button type="button" data-good="${good}" aria-disabled="${no !== null}">${price(c, good) ? `${price(c, good)} de oro` : 'Gratis'}</button></li>`;
    };
    const war = c.stage === 'mercenario';
    const [smith, cellar] = factionsOf(c).map((f) => FACTIONS[f].theirs);
    const crew = war ? COMPANION_IDS.filter((id) => COMPANIONS[id].when(c)) : [];
    return `<h2>Taberna</h2>
      ${war ? `<h3>Compañeros</h3><p>Uno por incursión. Si cae, se levanta al acabar la pelea.</p><ul class="shop">${crew.map((id) => row(`hire:${id}`, COMPANIONS[id].name, COMPANIONS[id].hint)).join('')}</ul><h3>Provisiones</h3>` : ''}
      <p>El vino lo venden ${cellar} y la forja es cosa de ${smith}. Cada uno cobra según te mire.</p>
      <ul class="shop">
        ${row('wine', 'Odre de vino', `Cura en la pelea. Llevas ${c.wine} de ${MAX_WINE}.`)}
        ${row('repair', 'Afilar el arma', 'La deja como nueva.')}
        ${factionsOf(c).map((f) => row(`bribe:${f}`, `Sobornar a ${FACTIONS[f].theirs}`, 'Olvidan parte de lo que hiciste.')).join('')}
      </ul>`;
  }

  private memory(): string {
    const { c } = this;
    return `<h2>Memoria</h2>
      <dl>${factionsOf(c).map((f) => `<div><dt>${FACTIONS[f].name}</dt><dd>${mood(c, f)}</dd></div>`).join('')}
      ${c.stage === 'ladron' ? '<div><dt>El culto</dt><dd><b class="is-precio">Te quiere muerto</b></dd></div>' : ''}</dl>
      ${c.log.length ? `<ul class="log">${c.log.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p>Zamora aún no sabe quién eres.</p>'}`;
  }
}

const TITLES: Record<LevelId, readonly [killed: string, spared: string]> = {
  callejon: ['El capitán ha muerto', 'El capitán te debe la vida'],
  caravana: ['El Tuerto ha muerto', 'El Tuerto te debe la vida'],
  mazmorras: ['Sales por encima de un sacerdote', 'Sales con lo que sabía el sacerdote'],
  torre: ['La Torre del Elefante es tuya', 'La Torre del Elefante es tuya'],
  aldea: ['La Loba ha muerto', 'La Loba te debe la vida'],
  puente: ['El puente es tuyo', 'El puente es tuyo, y su campeón vive'],
  foso: ['El simio gris ha muerto', 'El simio gris corre libre'],
  fortaleza: ['La fortaleza es tuya', 'La fortaleza y la Compañía son tuyas'],
};

/** Lo que te llevas y lo que ha cambiado, antes de volver al mapa. */
export function showSpoils(root: HTMLElement, c: Campaign, level: LevelId, report: Report | null, tally: readonly [string, string | number][], pick: (o: Offer | null, grow: boolean) => void): void {
  const offers = c.pending === level ? OFFERS[level] : [];
  const last = nodeOf(level).last && stageCleared(c) && (report?.first ?? false);
  const ending = level === 'torre'
    ? 'Aquí acaba la etapa de ladrón. Lo que dejas detrás decidirá quién quiera contratar tu espada.'
    : 'Aquí acaba la etapa de mercenario. Tienes un ejército sin dueño, y en Tarantia hay un rey, Numedides, al que ya no quiere nadie. El resto aún no está escrito.';
  root.innerHTML = `<div class="inner">
    <h2>${TITLES[level][c.done[level] === 'killed' ? 0 : 1]}</h2>
    ${last ? `<p>${ending}</p>` : ''}
    ${report ? `<ul class="news">${report.news.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${offers.length ? `<h3>Elige una cosa</h3><div class="offers">${offers.map((o, i) => `<button type="button" data-i="${i}"><small>${o.kind}</small><b>${o.name}</b><span>${o.hint}${
      o.weapon && c.weapon !== 'sword' ? ` Dejas: ${WEAPONS[c.weapon].name.toLowerCase()}.` : ''}</span></button>`).join('')}</div>` : ''}
    ${report ? `<dl class="tally">${report.pay.map((p) => `<div><dt>${p.label}</dt><dd>+${p.gold} de oro</dd></div>`).join('')}
      ${tally.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
    ${offers.length ? '' : `<div class="row">${level === 'torre' && last ? '<button type="button" class="go" data-i="-2">Diez años después</button>' : ''}<button type="button" class="${level === 'torre' && last ? '' : 'go'}" data-i="-1">Al mapa</button></div>`}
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
