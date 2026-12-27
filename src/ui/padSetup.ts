import { keyOf } from '../beta/profile';
import { isStandard, namesFor, PadLearner, PadPicker, padsAllowed, sanitizeMaps, sourceName, sourcesOf, translate, type PadLike, type PadMap, type RawPad, type Slot } from '../pad';

const KEY = keyOf('mando');
const WEB = 'juanmber.github.io/de-ladron-a-rey';

/** Lo que se pregunta, por orden de falta que hace: quien tenga pocos botones termina antes. */
const STEPS: readonly { slot: Slot; ask: string; name: string }[] = [
  { slot: 'up', ask: 'Mueve la palanca hacia arriba', name: 'Arriba' },
  { slot: 'down', ask: 'Muévela hacia abajo', name: 'Abajo' },
  { slot: 'left', ask: 'Muévela a la izquierda', name: 'Izquierda' },
  { slot: 'right', ask: 'Muévela a la derecha', name: 'Derecha' },
  ...([
    ['light', 'Golpe ligero'], ['heavy', 'Golpe pesado'], ['block', 'Bloquear'], ['dodge', 'Esquivar, y aceptar en los menús'], ['grab', 'Agarrar, y volver en los menús'],
    ['start', 'Pausa'], ['drink', 'Beber vino'], ['item', 'Usar lo de la bolsa'], ['order', 'Dar órdenes, de rey'], ['cry', 'Grito de guerra, de rey'],
  ] as const).map(([slot, name]) => ({ slot, name, ask: `Pulsa el botón para: ${name}` })),
];
const isWay = (s: Slot): boolean => s === 'up' || s === 'down' || s === 'left' || s === 'right';
/** El navegador le cuelga el fabricante entre paréntesis. */
const plain = (id: string): string => id.replace(/\s*\((standard gamepad|vendor|\w*\s*vendor).*$/i, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim() || 'Mando sin nombre';

/** El mando que se está usando: cuál es, qué hace cada botón y la configuración, que se guarda por modelo. */
export class Pads {
  private readonly picker = new PadPicker();
  private maps: Record<string, PadMap>;
  private pad: RawPad | null = null;
  private names: { of: RawPad['id']; map: PadMap | null; standard: boolean; names: ReturnType<typeof namesFor> } | null = null;
  private learning: { steps: typeof STEPS; at: number; map: PadMap; ear: PadLearner; note: string } | null = null;
  private shown = '';

  /** `ended`: se acaba de configurar, y lo que siga apretado no cuenta. */
  constructor(private readonly root: HTMLElement, private readonly line: HTMLElement, private readonly ended: () => void) {
    let raw: unknown = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* sin almacenamiento, cada vez de cero */ }
    this.maps = sanitizeMaps(raw);
    root.addEventListener('click', (e) => {
      const what = (e.target as HTMLElement).closest<HTMLElement>('[data-pad]')?.dataset.pad;
      if (what === 'learn') this.learn();
      else if (what === 'forget') { if (this.pad) { delete this.maps[this.pad.id]; this.save(); } this.paint(); this.focus(); }
      else if (what === 'skip') this.next();
      else if (what === 'done') this.finish();
      else if (what === 'cancel') this.cancel();
    });
    this.paint();
  }

  /** El mando que manda ahora, ya colocado como los estándar. Mientras se configura, ninguno. */
  read(): { pad: PadLike; names: ReturnType<typeof namesFor> } | null {
    let all: Gamepad[] = [];
    try { all = navigator.getGamepads?.().filter((p): p is Gamepad => !!p?.connected && p.buttons.length > 0) ?? []; } catch { /* un marco sin permiso para mandos */ }
    this.pad = this.picker.pick<RawPad>(all);
    if (this.learning) { this.listen(); return null; }
    this.paint();
    if (!this.pad) return null;
    const map = this.maps[this.pad.id] ?? null;
    const standard = isStandard(this.pad);
    if (!this.names || this.names.of !== this.pad.id || this.names.map !== map || this.names.standard !== standard) this.names = { of: this.pad.id, map, standard, names: namesFor(this.pad, map) };
    return { pad: translate(this.pad, map), names: this.names.names };
  }

  get busy(): boolean { return this.learning !== null; }

  cancel(): void { if (!this.learning) return; this.learning = null; this.paint(); this.focus(); this.ended(); }

  private learn(): void {
    if (!this.pad) return;
    // En los estándar, la palanca y la cruceta ya se sabe cuáles son.
    this.learning = { steps: isStandard(this.pad) ? STEPS.filter((s) => !isWay(s.slot)) : STEPS, at: 0, map: {}, ear: new PadLearner(), note: '' };
    this.paint();
    this.focus();
  }

  private listen(): void {
    const l = this.learning!;
    if (!this.pad) { this.cancel(); return; }
    const { slot } = l.steps[l.at]!;
    const heard = l.ear.read(this.pad, isWay(slot) ? 'way' : 'button');
    if (!heard) return;
    const twin = l.steps.find((s) => l.map[s.slot] === heard);
    if (twin) { l.note = `Eso ya es «${twin.name}». Prueba con otro.`; this.paint(); return; }
    l.map[slot] = heard;
    this.next();
  }

  private next(): void {
    const l = this.learning;
    if (!l) return;
    l.note = '';
    if (++l.at >= l.steps.length) this.finish(); else this.paint();
  }

  private finish(): void {
    const l = this.learning;
    if (!l) return;
    if (this.pad && Object.keys(l.map).length) { this.maps[this.pad.id] = l.map; this.save(); }
    this.cancel();
  }

  private save(): void { try { localStorage.setItem(KEY, JSON.stringify(this.maps)); } catch { /* vale para esta vez */ } }

  private focus(): void { this.root.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); this.root.scrollIntoView({ block: 'nearest' }); }

  private paint(): void {
    const l = this.learning;
    const p = this.pad;
    const key = l ? `l${l.at}${l.note}` : p ? `p${p.id}${isStandard(p)}${JSON.stringify(this.maps[p.id] ?? null)}` : 'nada';
    if (key === this.shown) return;
    this.shown = key;
    const button = (what: string, label: string): string => `<button type="button" data-pad="${what}">${label}</button>`;
    if (l) {
      this.root.innerHTML = `<div class="learn" aria-live="polite"><p><b>${l.steps[l.at]!.ask}</b><small>${l.note || `${l.at + 1} de ${l.steps.length}. Suéltalo todo entre uno y otro.`}</small></p></div><div class="row">${button('skip', 'Saltar este')}${button('done', 'Terminar aquí')}${button('cancel', 'Cancelar')}</div>`;
      return;
    }
    const map = p ? this.maps[p.id] ?? null : null;
    if (!p) {
      const text = padsAllowed() ? 'Conecta el mando o el joystick y pulsa cualquiera de sus botones: hasta entonces, el navegador no lo enseña.' : `Esta página no deja leer mandos. En la web sí: ${WEB}`;
      this.root.innerHTML = `<div class="option"><p><b>Ninguno todavía</b><small>${text}</small></p></div>`;
      this.line.textContent = padsAllowed() ? 'También se juega con mando o joystick: conéctalo y pulsa un botón.' : `Con mando o joystick, juega en ${WEB}`;
      return;
    }
    const known = isStandard(p) || map !== null;
    const from = sourcesOf(isStandard(p), map);
    this.root.innerHTML = `<div class="option"><p><b></b><small>${map ? 'Con los botones como los elegiste.' : known ? 'Listo para jugar.' : 'El navegador no sabe cómo tiene colocados los botones. Si no cuadran, dile cuál es cada uno.'}</small></p><div class="row">${button('learn', 'Configurar botones')}${map ? button('forget', 'Como venía') : ''}</div></div>
      <dl class="keys">${STEPS.filter((s) => !isWay(s.slot)).map((s) => `<div><dt>${s.name}</dt><dd><kbd>${sourceName(from[s.slot], p)}</kbd></dd></div>`).join('')}</dl>`;
    this.root.querySelector('b')!.textContent = plain(p.id);
    this.line.textContent = known ? 'Mando listo.' : 'Joystick detectado. Si los botones no cuadran, dile cuál es cada uno en Ajustes.';
  }
}
