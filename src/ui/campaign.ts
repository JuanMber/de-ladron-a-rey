import {
  bidsAt, buy, changesAt, COMPANION_IDS, COMPANIONS, FACTIONS, factionsOf, GEAR, isOpen, MAX_WINE, declines, menAt, nodeOf, nodesOf, OFFERS, price, ranksAt, refusal, RISK, SLOTS, stageCleared, startOf, TAX, TROOP_IDS, TROOPS, waresOf, worthOf, cheapRoad, keeperOf, legend, wornBy, wornIn,
  type Campaign, type CompanionId, type FactionId, type GearId, type Good, type Offer, type StageId, type Realm, type Report, type TroopId,
} from '../campaign/campaign';
import { isLived } from '../campaign/saga';
import { BET, BURY, FAME } from '../campaign/balance';
import { echoesAt, pendingEchoes } from '../campaign/echoes';
import { fitting, foresee, meaning, moodsOf, verdict } from '../campaign/foresee';
import { LEVELS, type LevelId } from '../sim/levels';
import { BAG, ITEMS, WEAPONS } from '../sim/tuning';
import { companionFace, faceOf, factionFace, gearThumb, heroFace, iconThumb, itemThumb, troopFace, weaponThumb } from '../render/thumbs';
import type { GoalState, ItemId } from '../sim/types';
import { card, cards, effects, pic, worn } from './cards';
import { planOf } from './goals';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const mood = (c: Campaign, f: FactionId): string => moodsOf(c, f).map((m) => `<b class="is-${m.id}">${m.text}</b>`).join(' ');

/** No es que falte oro: es que no serviría de nada. */
const useless = (c: Campaign, good: Good): boolean => (good === 'repair' || good.startsWith('bribe:')) && refusal(c, good) !== null && refusal(c, good) !== 'No te llega el oro';

/** La miniatura de lo que se vende o se decide. */
function goodThumb(good: Good): string {
  const [what, id] = good.split(':');
  if (what === 'item') return itemThumb(id as ItemId);
  if (what === 'hire') return companionFace(COMPANIONS[id as CompanionId].kind, id as CompanionId);
  // De rey no se soborna a nadie: se reparten tierras o grano.
  if (what === 'bribe') return id === 'nobles' ? iconThumb('tierras') : id === 'pueblo' ? iconThumb('granero') : factionFace(id as FactionId);
  if (what === 'wear') return gearThumb(id as GearId);
  if (what === 'recruit') return troopFace(id as TroopId);
  if (good === 'bury' || good === 'bet') return iconThumb('oro');
  return iconThumb(good === 'wine' ? 'vino' : good === 'repair' ? 'afilar' : 'impuestos');
}
const offerThumb = (c: Campaign, o: Offer): string =>
  o.weapon ? weaponThumb(o.weapon) : o.gear ? gearThumb(o.gear) : o.gold ? iconThumb('oro') : o.wine ? iconThumb('odres') : o.sworn ? companionFace(COMPANIONS[o.sworn].kind, o.sworn) : heroFace(c.stage);
const isFace = (o: Offer): boolean => !(o.weapon || o.gear || o.gold || o.wine);

/** Rombos llenos: cuánto te juegas. */
const pips = (n: number): string => `<span class="pips" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M4.5 10.5h15v10h-15z" fill="currentColor"/></svg>';

/** Los objetivos, en su cartela: los que hay que cumplir y los que son por gusto no se confunden. */
const aims = (all: readonly { text: string }[], title: string, cls: string): string =>
  (all.length ? `<section class="goals ${cls}"><h3>${title}</h3><ul class="aims">${all.map((g) => `<li class="${cls === 'must' ? 'main' : ''}">${g.text}</li>`).join('')}</ul></section>` : '');

/** Cuántas cosas juegan a favor y cuántas en contra, para saberlo sin desplegar. */
function weigh(all: readonly { good: boolean }[]): string {
  const good = all.filter((x) => x.good).length;
  const bad = all.length - good;
  return `<small>${good ? `<i class="good">${good} a favor</i>` : ''}${bad ? `<i class="bad">${bad} en contra</i>` : ''}</small>`;
}

const ASK = { troop: '¿Quién va contigo?', realm: '¿Por quién luchas?' } as const;
const SHORT: Record<TroopId, string> = { dragones: 'Dragones', bosonios: 'Bosonios', cimmerios: 'Cimmerios' };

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
  /** Los pliegues que se han abierto o cerrado a mano. */
  private readonly folds = new Map<string, boolean>();

  constructor(
    private readonly nodes: HTMLElement,
    private readonly panel: HTMLElement,
    private readonly on: { enter: (id: LevelId, realm: Realm | null, troop: TroopId) => void; grow: () => void; ending: () => void; change: (c: Campaign) => void },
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
    // `toggle` no sube por el árbol: se atrapa al bajar.
    panel.addEventListener('toggle', (e) => { const el = e.target as HTMLDetailsElement; if (el.dataset.fold) this.folds.set(el.dataset.fold, el.open); }, true);
    panel.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
      if (!el) return;
      const { tab, good, enter, realm, troop } = el.dataset;
      if (tab) { this.tab = tab as Tab; this.refresh(`[data-tab=${tab}]`); this.top(); }
      else if (el.dataset.grow !== undefined) this.on.grow();
      else if (el.dataset.ending !== undefined) this.on.ending();
      else if (realm !== undefined && el.getAttribute('aria-disabled') !== 'true') { this.realm = (realm || null) as Realm | null; this.refresh(`[data-realm="${realm}"]`); }
      else if (troop && el.getAttribute('aria-disabled') !== 'true') { this.troop = troop as TroopId; this.refresh(`[data-troop=${troop}]`); }
      else if (good && el.getAttribute('aria-disabled') !== 'true') {
        this.c = buy(this.c, good as Good);
        this.on.change(this.c);
        this.refresh(`[data-good="${good}"]`);
      } else if (enter !== undefined) this.on.enter(this.node, this.realm, this.troop);
    });
  }

  /** Algo que se puede plegar: recuerda cómo lo dejaste. */
  private fold(id: string, title: string, body: string, open = false): string {
    return `<details data-fold="${id}" ${this.folds.get(id) ?? open ? 'open' : ''}><summary>${title}</summary><div>${body}</div></details>`;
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
      const open = isOpen(c, n.id);
      const at = startOf(c, n.id);
      const state = !open ? '<span class="sr">Cerrada.</span> Termina otras dos' : fate ? (n.id === 'torre' || n.id === 'shamu' || fate === 'killed' ? 'Hecho: remate' : 'Hecho: perdón')
        : at ? `Por la pelea ${at + 1} de ${LEVELS[n.id].encounters.length}` : `${pips(n.risk)}<span class="sr">Riesgo ${RISK[n.risk]!.toLowerCase()}.</span> <span class="gold">${n.gold} de oro</span>`;
      return `<button type="button" data-node="${n.id}" class="${fate ? 'done' : ''} ${open ? '' : 'shut'} ${n.at[0] > 0.45 ? 'edge' : ''} ${{ alcoba: 'west', shamu: 'under' }[n.id as string] ?? ''}" aria-pressed="${n.id === this.node}"
        style="left:${n.at[0] * 100}%;top:${n.at[1] * 100}%"><i class="medal">${pic(faceOf(LEVELS[n.id].boss), 'face')}${!open ? LOCK : fate ? '<em>✓</em>' : ''}</i><span>${n.name}<small>${state}</small></span></button>`;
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
    return `<div class="foot">${this.company()}<div class="row">${GROW[c.stage] && stageCleared(c) ? `<button type="button" data-grow>${GROW[c.stage]}</button>` : ''}
      <button type="button" class="go" data-enter ${open ? '' : 'disabled'}>${!open ? 'Cerrada' : startOf(c, this.node) ? `Seguir por la pelea ${startOf(c, this.node) + 1} de ${LEVELS[this.node].encounters.length}` : c.done[this.node] !== undefined ? 'Volver a entrar' : 'Entrar'}</button></div></div>`;
  }

  /** Lo que llevas, en miniaturas: arma, prendas, bolsa y quien va contigo. */
  private purse(): string {
    const { c } = this;
    const tile = (art: string, name: string, badge = '', cls = ''): string => `<li class="tile ${cls}" role="img" aria-label="${name}" title="${name}">${art && pic(art, cls)}${badge && `<b>${badge}</b>`}</li>`;
    return `<div class="purse">
      <p class="coins">${pic(iconThumb('monedas'))}<span><b>${c.gold}</b> de oro</span></p><p class="coins">${pic(iconThumb('vino'))}<span><b>${c.wine}</b> de ${MAX_WINE} odres</span></p>
      <ul class="tiles">${tile(weaponThumb(c.weapon), WEAPONS[c.weapon].name + (c.uses === null ? '' : `, ${c.uses} golpes`), c.uses === null ? '' : String(c.uses))}
        ${wornBy(c).map((g) => tile(gearThumb(g), GEAR[g].name)).join('')}
        ${Array.from({ length: BAG }, (_, i) => c.bag[i]).map((i) => (i ? tile(itemThumb(i), ITEMS[i].name) : tile('', 'Hueco en la bolsa', '', 'empty'))).join('')}
        ${c.companion ? tile(companionFace(COMPANIONS[c.companion].kind, c.companion), `Contigo: ${COMPANIONS[c.companion].name}`, '', 'face') : ''}</ul></div>`;
  }

  private raid(): string {
    const { c } = this;
    const n = nodeOf(this.node);
    const open = isOpen(c, n.id);
    const done = c.done[n.id] !== undefined;
    // Lo que vuelve de otra etapa se lee justo después de lo que hay que hacer.
    const past = open ? echoesAt(c, n.id) : [];
    const changes = changesAt(c, n.id).slice(echoesAt(c, n.id).length);
    const plan = planOf(LEVELS[n.id]);
    return `<h2>${n.name}</h2><p>${n.what}</p>
      ${aims(plan.filter((g) => g.main), 'Lo que hay que hacer', 'must')}
      ${past.length ? `<ul class="past">${past.map((e) => `<li class="${e.good ? 'good' : 'bad'}">${e.text}</li>`).join('')}</ul>` : ''}
      ${aims(plan.filter((g) => !g.main), 'Si puedes, además', 'may')}
      ${changes.length ? this.fold('cambios', `${c.raids ? 'El mapa recuerda' : 'Antes de entrar'} ${weigh(changes)}`, `<ul>${changes.map((x) => `<li class="${x.good ? 'good' : 'bad'}">${x.text}</li>`).join('')}</ul>`, changes.length < 2) : ''}
      ${this.choosing() ? `<div class="chosen">${this.detail()}</div>` : ''}
      ${n.id === 'foso' && !done && open ? `<h3>Las apuestas</h3>${cards([this.good('bet', 'Apostar por ti', c.bet ? `Si no caes ni una vez, cobras ${BET.worth}.` : `Cobras ${BET.worth} si ganas sin caer ni una vez. Si caes o te vas, los pierdes.`)])}` : ''}
      <dl>
        <div><dt>Riesgo</dt><dd>${pips(n.risk)}${RISK[n.risk]}</dd></div>
        <div><dt>Botín</dt><dd>${done ? `${Math.round(n.gold * worthOf(c, n.id))} de oro, lo que queda. Cada vez hay menos` : `${n.gold} de oro ${LOOT[n.id]}`}${!done && OFFERS[n.id].length ? `<span class="tiles" aria-hidden="true">${OFFERS[n.id].map((o) => `<span class="tile ${isFace(o) ? 'face' : ''}" title="${o.name}">${pic(offerThumb(c, o), isFace(o) ? 'face' : '')}</span>`).join('')}</span>` : ''}</dd></div>
        ${n.bids ? '' : `<div><dt>Controla</dt><dd>${n.owner ? `${FACTIONS[n.owner].name} ${mood(c, n.owner)}` : n.holder ?? ''}</dd></div>`}
        ${c.companion ? `<div><dt>Contigo</dt><dd>${COMPANIONS[c.companion].name}</dd></div>` : ''}
      </dl>`;
  }

  /** Lo que se elige antes de entrar: por quién luchas o quién va contigo. */
  private choosing(): 'realm' | 'troop' | null {
    const n = nodeOf(this.node);
    return !isOpen(this.c, n.id) ? null : n.bids ? 'realm' : n.men ? 'troop' : null;
  }

  /** Va pegado al botón de entrar: siempre a la vista, por larga que sea la lista de arriba. */
  private company(): string {
    const what = this.choosing();
    if (!what) return '';
    const pick = (data: string, art: string, name: string, tag: string, on: boolean, no: string | null): string =>
      `<button type="button" class="pick ${no ? 'is-off' : on ? 'is-on' : ''}" ${data} aria-pressed="${on}" aria-disabled="${!!no}" ${no ? `title="${no}"` : ''}>${pic(art, 'face')}<span><b>${name}</b><small>${no ? 'No vienen' : tag}</small></span></button>`;
    const all = what === 'troop'
      ? TROOP_IDS.map((t) => pick(`data-troop="${t}"`, troopFace(t), SHORT[t], `${menAt(this.c, this.node, t)} hombres`, this.troop === t, declines(this.c, t)))
      : [...bidsAt(this.c, this.node).map((b) => pick(`data-realm="${b.realm}"`, factionFace(b.realm), FACTIONS[b.realm].name, `${b.pay} de oro`, this.realm === b.realm, b.refused)),
        pick('data-realm=""', heroFace(this.c.stage), 'Por libre', 'Sin paga', this.realm === null, null)];
    return `<div class="company" role="group" aria-label="${ASK[what]}"><h3>${ASK[what]}</h3><div class="picks">${all.join('')}</div>${this.detail()}</div>`;
  }

  /** Qué trae lo elegido, y por qué no se puede elegir lo demás. */
  private detail(): string {
    const { c, node } = this;
    const no = (name: string, why: string | null): string => (why ? `<p class="why">${name}: ${why.charAt(0).toLowerCase()}${why.slice(1)}.</p>` : '');
    if (this.choosing() === 'realm') {
      const with_ = { corona: 'Con dos lanceros de Aquilonia a tu lado. Cobras al ganar.', clanes: 'Con dos guerreros de los clanes a tu lado. Cobras al ganar.' };
      return `<p>${this.realm ? with_[this.realm] : 'Sin tropas y sin paga, y sin deberle nada a nadie.'}</p>${bidsAt(c, node).map((b) => no(FACTIONS[b.realm].name, b.refused)).join('')}`;
    }
    const t = this.troop;
    const { up, reserve, gone } = ranksAt(c, node, t);
    return `<p>${TROOPS[t].hint}.${ADVICE[node] ? ` <b>Aquí:</b> ${ADVICE[node]![t].charAt(0).toLowerCase()}${ADVICE[node]![t].slice(1)}` : ''}</p>
      <p class="men"><span><b>${up}</b> entran contigo</span><span><b>${reserve}</b> en reserva</span>${gone ? `<span class="gone"><b>${gone}</b> ${gone === 1 ? 'falta' : 'faltan'}</span>` : ''}</p>${TROOP_IDS.map((x) => no(TROOPS[x].name, declines(c, x))).join('')}`;
  }

  /** Algo que se compra, se contrata o se decide, con lo que cuesta y por qué no se puede. */
  private good(good: Good, name: string, hint: string, label?: string): string {
    const { c } = this;
    const no = refusal(c, good);
    const cost = price(c, good);
    const mine = good === `hire:${c.companion}`;
    const poor = no === 'No te llega el oro';
    const idle = useless(c, good);
    return card({
      data: `data-good="${good}"`, art: goodThumb(good), face: /^(hire|bribe|recruit)/.test(good) && !/:(nobles|pueblo)$/.test(good), name, held: mine,
      // Si no se puede, el porqué dice más que la ventaja. De lo del mercader interesa siempre qué hace.
      hint: no && !mine && !poor && !good.startsWith('item:') ? '' : hint,
      state: mine ? 'on' : poor ? 'poor' : no ? 'off' : undefined,
      fx: no && !poor ? [] : /^(tax|levy|bury|bribe)/.test(good) ? foresee(c, good) : [],
      tag: mine ? 'Va contigo' : idle ? 'No hace falta' : label ?? (cost ? `${cost} de oro` : 'Gratis'),
      ...(no && !mine && { why: poor ? `Te faltan ${cost - c.gold} de oro` : no }),
    });
  }

  private merchant(): string {
    return `<h3>El mercader de Estigia</h3><p>Lo que vende se usa una vez.${cheapRoad(this.c) ? ' Desde que el camino del sur está limpio, cobra menos.' : ''}${this.c.stage === 'ladron' ? ' El veneno ablanda a brutos y capitanes. El loto saca de la pelea a varios de golpe.' : ''} ${this.c.bag.length < BAG ? `En la bolsa caben ${BAG} y llevas ${this.c.bag.length}.` : 'Llevas la bolsa llena: gasta algo antes de comprar más.'}</p>
      ${cards(waresOf(this.c).map((i) => this.good(`item:${i}`, ITEMS[i].name, ITEMS[i].hint)))}${this.kit()}`;
  }

  /** Lo que ya llevas y para qué sirve. */
  private kit(): string {
    const { c } = this;
    const { name, hint } = WEAPONS[c.weapon];
    return `${this.fold('llevas', 'Lo que llevas', `<ul class="cards">${worn(weaponThumb(c.weapon), name, hint, c.uses === null ? 'En la mano' : `${c.uses} golpes`)}${c.bag.map((i) => worn(itemThumb(i), ITEMS[i].name, ITEMS[i].hint, 'En la bolsa')).join('')}</ul>`)}
      ${c.gear.length ? this.fold('ropa', 'Tu ropa', `<p>Una prenda para el cuerpo, una para los hombros y una para el brazo. Pulsa para ponértela o quitártela.</p>${cards(SLOTS.flatMap((s) => c.gear.filter((g) => GEAR[g].slot === s)).map((g) => {
        const on = wornIn(c, GEAR[g].slot) === g;
        return card({ data: `data-good="wear:${g}"`, art: gearThumb(g), name: GEAR[g].name, hint: on ? GEAR[g].hint : '', fx: on ? [] : fitting(c, g), pressed: on, state: on ? 'on' : undefined, tag: on ? 'Puesta' : 'Ponerte' });
      }))}`, true) : ''}`;
  }

  private crew(): string {
    return cards(COMPANION_IDS.filter((id) => COMPANIONS[id].when(this.c)).map((id) => this.good(`hire:${id}`, COMPANIONS[id].name, COMPANIONS[id].hint)));
  }

  private stores(): string[] {
    return [
      this.good('wine', 'Odre de vino', `Cura en la pelea. Llevas ${this.c.wine} de ${MAX_WINE}.`),
      this.good('repair', 'Afilar el arma', 'La deja como nueva.'),
    ];
  }

  /** Guardar para después: no hay más ahorro que este. */
  private hoard(): string {
    const { c } = this;
    return this.good('bury', 'Enterrar una bolsa', c.buried ? '' : `Guardas ${BURY.cost} y en la próxima etapa sacas ${BURY.worth}. La dejas donde mandan ${FACTIONS[keeperOf(c)].theirs}.`);
  }

  /** Los que faltan, y lo que cuesta que lleguen otros. */
  private recruits(): string {
    const { c } = this;
    const short = TROOP_IDS.filter((t) => c.fallen[t]);
    return short.length ? `<h3>Los que faltan</h3>${cards(short.map((t) => this.good(`recruit:${t}`, TROOPS[t].name, `Faltan ${c.fallen[t]}. Vuelven dos por incursión; pagando, todos ya.`)))}` : '';
  }

  private council(): string {
    return `<h2>Consejo</h2>
      <h3>A tu lado</h3><p>Uno por incursión, además de la tropa. Si cae, se levanta al acabar la pelea.</p>${this.crew()}${this.recruits()}
      <h3>El reino</h3><p>Una vez por incursión, puedes hacer pagar a unos o a otros.</p>${cards([
        this.good('tax', 'Subir los impuestos', 'Lo paga el pueblo.', `+${TAX} de oro`),
        this.good('levy', 'Cobrar a los nobles', 'Lo pagan sus arcas.', `+${TAX} de oro`),
        this.good('bribe:nobles', 'Repartir tierras a los nobles', ''),
        this.good('bribe:pueblo', 'Abrir los graneros al pueblo', ''),
        ...this.stores(),
      ])}${this.merchant()}`;
  }

  private tavern(): string {
    const { c } = this;
    if (c.stage === 'rey') return this.council();
    const [smith, cellar] = factionsOf(c).map((f) => FACTIONS[f].theirs);
    return `<h2>Taberna</h2>
      ${c.stage === 'mercenario' ? `<h3>Compañeros</h3><p>Uno por incursión. Si cae, se levanta al acabar la pelea.</p>${this.crew()}<h3>Provisiones</h3>` : ''}
      <p>El vino lo venden ${cellar} y la forja es cosa de ${smith}. Cada uno cobra según te mire.</p>
      ${cards([...this.stores(), ...factionsOf(c).map((f) => this.good(`bribe:${f}`, `Sobornar a ${FACTIONS[f].theirs}`, 'Olvidan parte de lo que hiciste.')), this.hoard()])}${this.merchant()}`;
  }

  /** El favor, de -6 a 6: dónde estás y a partir de dónde se nota. */
  private scale(f: FactionId): string {
    const { favor } = this.c.standing[f];
    const cells = Array.from({ length: FAME.most * 2 + 1 }, (_, i) => i - FAME.most);
    return `<span class="scale" role="img" aria-label="Favor ${favor}, de ${-FAME.most} a ${FAME.most}">${cells.map((n) => `<i class="${n <= -FAME.mark ? 'low' : n >= FAME.mark ? 'high' : ''} ${n === favor ? 'at' : ''}"></i>`).join('')}</span>`;
  }

  private memory(): string {
    const { c } = this;
    const cult = c.done.mazmorras === 'killed' ? ['precio', 'Te busca', 'Mataste a su sacerdote.'] : c.done.mazmorras ? ['indiferentes', 'Dividido', 'Uno de los suyos te debe la vida.'] : ['precio', 'Guarda la torre', 'No le importas. Todavía.'];
    const debts = pendingEchoes(c);
    const stages = (['rey', 'mercenario', 'ladron'] as const).filter((s) => c.chronicle.some((e) => e.stage === s));
    return `<h2>Memoria</h2><p class="legend">Te llaman «${legend(c)}».</p>
      <h3>Cómo te miran</h3>
      <div class="sides">${factionsOf(c).map((f) => `<div class="faction">${pic(factionFace(f), 'face')}<div><p><b class="who">${FACTIONS[f].name}</b> ${mood(c, f)}</p>${this.scale(f)}<small>${meaning(c, f)}</small></div></div>`).join('')}
      ${c.stage === 'ladron' ? `<div class="faction">${pic(faceOf('cultist'), 'face')}<div><p><b class="who">El culto</b> <b class="is-${cult[0]}">${cult[1]}</b></p><small>${cult[2]}</small></div></div>` : ''}</div>
      ${debts.length || c.buried ? `<h3>Cuentas pendientes</h3><ul>${debts.map((e) => `<li class="${e.good ? 'good' : 'bad'}">${e.owed}</li>`).join('')}${c.buried ? `<li class="good">Tienes ${BURY.worth} de oro enterrados para la próxima etapa.</li>` : ''}</ul>` : ''}
      ${c.log.length ? `<h3>Lo último</h3><ul class="log">${c.log.slice(0, 3).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      <h3>Tu crónica</h3>${stages.length ? stages.map((s) => this.fold(`cronica-${s}`, STAGE_NAMES[s], `${isLived(c, s) ? '' : '<p class="given">Es el pasado con el que empezaste. No lo has jugado.</p>'}<ul class="chronicle">${c.chronicle.filter((e) => e.stage === s).map((e) => `<li class="k-${e.kind}">${esc(e.text)}${e.times ? ` <small>(${e.times} veces)</small>` : ''}</li>`).join('')}</ul>`, s === c.stage)).join('') : '<p>Zamora aún no sabe quién eres.</p>'}
      ${c.stage === 'rey' && stageCleared(c) ? '<div class="row"><button type="button" data-ending>Cómo acaba tu historia</button></div>' : ''}`;
  }
}

const STAGE_NAMES: Record<StageId, string> = { ladron: 'De ladrón, en Zamora', mercenario: 'De mercenario, en la frontera', rey: 'De rey, en Aquilonia' };
/** Qué cambia llevar a unos o a otros en cada sitio. Lo dice el combate, no el gusto. */
const ADVICE: Partial<Record<LevelId, Record<TroopId, string>>> = {
  shamar: { dragones: 'Plantados en la puerta casi no caen.', bosonios: 'Plantados junto a la puerta, la despejan antes que nadie.', cimmerios: 'Mándalos cargar contra quien traiga fuego.' },
  shamu: { dragones: 'Aguantan la magia, pero llegar al hechicero os costará más.', bosonios: 'En campo abierto los alcanzan. Tendrás que cubrirlos.', cimmerios: 'Cargando, llegan antes que nadie hasta Tsotha-lanti.' },
  trono: { dragones: 'Bajo techo, son los que menos caen.', bosonios: 'Hay poco sitio para tirar. Contarás bajas.', cimmerios: 'Cargando limpian la sala deprisa, y lo pagan en sangre.' },
};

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
    ladron: 'Aquí acaba la etapa de ladrón. Lo que dejas detrás decidirá quién quiera contratar tu espada.',
    mercenario: 'Aquí acaba la etapa de mercenario. Tienes un ejército sin dueño, y en Tarantia hay un rey, Numedides, al que ya no quiere nadie.',
    rey: 'Aquí acaba el camino que empezó con una espada vieja. Falta contar cómo se recordará.',
  }[stage];
  const next = last ? { ladron: 'Diez años después', mercenario: 'Años después', rey: 'Cómo acaba tu historia' }[stage] : '';
  const total = report?.pay.reduce((sum, p) => sum + p.gold, 0) ?? 0;
  const list = (title: string, of: string, items: readonly string[]): string => (items.length ? `<section><h3>${title}</h3><ul class="${of}">${items.join('')}</ul></section>` : '');
  root.innerHTML = `<div class="inner">
    <h2>${TITLES[level][c.done[level] === 'killed' ? 0 : 1]}</h2>
    ${last ? `<p>${ending}</p>` : ''}
    <div class="sums"><div>
    ${list(`Lo que lograste${goals.length ? ` <small>${goals.filter((g) => g.state === 'done').length} de ${goals.length}</small>` : ''}`, 'aims', goals.map((g) => `<li class="${g.state}">${g.text}</li>`))}
    ${report ? `<section><h3>Lo que ganas <small>${total} de oro</small></h3><dl class="tally">${report.pay.map((p) => `<div><dt>${p.label}</dt><dd>+${p.gold}</dd></div>`).join('')}${tally.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>` : ''}
    </div><div>
    ${report ? list('Lo que decidiste', 'chosen', report.chosen.map((t) => `<li>${esc(t)}</li>`)) : ''}
    ${report ? list('Lo que ha cambiado', 'news', report.news.map((t) => `<li>${esc(t)}</li>`)) : ''}
    ${report ? list('Lo que volverá', 'owed', report.owed.map((t) => `<li class="${t.good ? 'good' : 'bad'}">${esc(t.text)}</li>`)) : ''}
    </div></div>
    ${offers.length ? `<h3 data-offers>Elige una cosa</h3><div class="offers">${offers.map((o, i) => `<button type="button" data-i="${i}">${pic(offerThumb(c, o), isFace(o) ? 'face' : '')}<small>${o.kind}</small><b>${o.name}</b><span>${o.hint}${
      o.weapon && c.weapon !== 'sword' ? ` Dejas: ${WEAPONS[c.weapon].name.toLowerCase()}.` : ''}</span>${effects(verdict(c, o))}</button>`).join('')}</div><div class="row more"><button type="button" class="go" data-more>Elegir el botín</button></div>` : ''}
    ${offers.length ? '' : `<div class="row">${next ? `<button type="button" class="go" data-i="-2">${next}</button>` : ''}<button type="button" class="${next ? '' : 'go'}" data-i="-1">Al mapa</button></div>`}
  </div>`;
  root.hidden = false;
  root.scrollTop = 0;
  // Si el botín queda más abajo, un botón lo dice y lleva hasta él.
  const more = root.querySelector<HTMLElement>('.more');
  const goods = root.querySelector<HTMLElement>('.offers');
  const look = (): void => { if (more && goods) more.hidden = goods.getBoundingClientRect().top < root.getBoundingClientRect().bottom - 90; };
  root.onscroll = look;
  look();
  root.onclick = (e) => {
    if ((e.target as HTMLElement).closest('[data-more]')) { root.querySelector('[data-offers]')!.scrollIntoView({ block: 'start' }); look(); goods!.querySelector('button')!.focus({ preventScroll: true }); return; }
    const i = (e.target as HTMLElement).closest<HTMLElement>('[data-i]')?.dataset.i;
    if (i === undefined) return;
    root.hidden = true;
    root.onclick = null;
    pick(offers[Number(i)] ?? null, i === '-2');
  };
  root.querySelector<HTMLElement>('h2')!.tabIndex = -1;
  root.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
}
