import { Controls, type Button } from '../input';
import { FixedStep } from '../loop';
import type { Motion } from '../render/motion';
import { View, type ViewOptions } from '../render/view';
import { NO_INPUT } from '../sim/world';
import { bindTouch } from './touch';
import { LAB_SCENES, LabStage, shuffled, tally, type Vote } from './labScenes';

const SPEEDS = [['Normal', 1], ['A la mitad', 0.5], ['A la cuarta parte', 0.25]] as const;
/** Lo que se acerca la cámara: aquí se viene a mirar al héroe. */
const NEAR = 1.45;
const CLOSER = 1.62;
const SIDES = ['A', 'B'] as const;

const CSS = `
.lab { position: fixed; inset: 0; z-index: 50; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 8px; padding: max(8px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left)); background: var(--night); overflow: hidden; }
.lab header { display: flex; align-items: center; gap: 6px 14px; }
.lab h2 { font-size: clamp(20px, 3.4vh, 30px); flex: none; }
.lab header p { color: var(--dim); font-size: 16px; flex: 1; min-width: 0; line-height: 1.15; }
.lab-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; min-height: 0; }
.lab-pane { position: relative; overflow: hidden; border: 1px solid var(--seam); border-radius: 3px; min-height: 0; background: #0c080a; }
.lab-pane canvas { position: absolute; top: 0; left: 0; transform-origin: 0 0; }
.lab-pane b { position: absolute; left: 10px; top: 6px; font-size: 24px; text-shadow: 0 0 8px #0c080a, 0 1px 3px #0c080a; }
.lab footer { display: grid; gap: 7px; }
.lab-row { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
.lab-row > span { color: var(--dim); font-size: 16px; }
.lab button { min-height: 38px; padding: 0 12px; font-size: 16px; }
.lab button[aria-pressed=true] { border-color: var(--brass); background: linear-gradient(#5b3a24, #432818); color: #fff3dc; }
.lab-hands { display: none; gap: 7px; touch-action: none; }
.lab.free .lab-hands { display: flex; flex-wrap: wrap; }
.lab.free .lab-vote { display: none; }
.lab-stick { width: 96px; height: 96px; border-radius: 50%; border: 1px solid var(--brass); background: rgba(43, 27, 22, .7); display: grid; place-items: center; }
.lab-stick i { width: 40px; height: 40px; border-radius: 50%; background: var(--bronze); pointer-events: none; }
.lab-hands button { min-height: 46px; touch-action: none; user-select: none; -webkit-user-select: none; }
.lab-hands button.on { border-color: var(--brass-lit); }
@media (orientation: portrait) { .lab-pair { grid-template-columns: 1fr; grid-template-rows: 1fr 1fr; } .lab header { flex-wrap: wrap; } .lab header p { order: 3; flex-basis: 100%; } .lab header button { margin-left: auto; } }
@media (orientation: portrait) and (max-width: 520px) { .lab.free footer > :nth-child(2) { display: none; } .lab-stick { width: 84px; height: 84px; } .lab-hands { flex-wrap: nowrap !important; } .lab-hands button { padding: 0 8px; font-size: 15px; } }
@media (max-height: 480px) { .lab { gap: 5px; } .lab header p { font-size: 14px; } .lab footer { gap: 5px; } .lab footer { grid-template-columns: auto minmax(0, 1fr); } .lab footer > :first-child, .lab-hands { grid-column: 1 / -1; } .lab-row { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; } .lab-row > * { flex: none; } .lab button { min-height: 34px; font-size: 14px; padding: 0 9px; } .lab-stick { width: 70px; height: 70px; } .lab.free footer > :nth-child(2) { display: none; } }
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** La sala de movimiento: el movimiento del juego y el que tenía al principio, haciendo lo mismo a la vez. Devuelve cómo cerrarla. */
export function openLab(root: HTMLElement, opts: ViewOptions, onClose: () => void): () => void {
  const box = el('section', 'lab');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Sala de movimiento');
  box.append(el('style', '', CSS));

  const controls = new Controls();
  const clock = new FixedStep();
  const swapped = shuffled();
  const votes: (Vote | null)[] = LAB_SCENES.map(() => null);
  /** Hasta que se pide, no se dice cuál es cuál: con saberlo ya se mira de otra manera. */
  let shown = false;
  let at = 0;
  let speed = 1;
  let running = true;
  let owed = 0;
  let stage = new LabStage(LAB_SCENES[0]!);

  const button = (row: HTMLElement, text: string, act: () => void): HTMLButtonElement => {
    const b = el('button', '', text);
    b.type = 'button';
    b.addEventListener('click', act);
    row.append(b);
    return b;
  };

  const head = el('header');
  const note = el('p');
  head.append(el('h2', '', 'Sala de movimiento'), note);
  const out = button(head, 'Salir', () => close());

  const pair = el('div', 'lab-pair');
  const panes = SIDES.map((name) => {
    const pane = el('div', 'lab-pane');
    const canvas = el('canvas');
    const label = el('b', '', name);
    pane.append(canvas, label);
    pair.append(pane);
    const view = new View(canvas, { ...opts, covers: [], crop: 0, pads: 0, quiet: true });
    view.load('callejon');
    return { pane, canvas, label, view, x: 400 };
  });

  const foot = el('footer');
  const picks = el('div', 'lab-row');
  const scenes = LAB_SCENES.map((s, i) => button(picks, s.name, () => pick(i)));
  scenes.push(button(picks, 'A mando', () => pick(LAB_SCENES.length)));
  const pace = el('div', 'lab-row');
  const speeds = SPEEDS.map(([name, v]) => button(pace, name, () => { speed = v; running = true; refresh(); }));
  const stop = button(pace, 'Parar', () => { running = !running; refresh(); });
  button(pace, 'Un fotograma', () => { running = false; owed = 1; refresh(); });
  const ask = el('div', 'lab-row lab-vote');
  ask.append(el('span', '', '¿Cuál se mueve mejor?'));
  const says = (['A', 'B', 'igual'] as const).map((v) => ({ v, b: button(ask, v === 'igual' ? 'Iguales' : `La ${v}`, () => { votes[at] = v; refresh(); }) }));
  const reveal = button(ask, 'Decir cuál es cuál', () => { shown = !shown; refresh(); });
  const score = el('span');
  ask.append(score);
  const hands = el('div', 'lab-hands');
  const stick = el('div', 'lab-stick');
  stick.dataset.stick = '';
  stick.append(el('i'));
  hands.append(stick);
  for (const [b, text] of [['light', 'Ligero'], ['heavy', 'Pesado'], ['block', 'Bloquear'], ['dodge', 'Esquivar']] as const satisfies readonly (readonly [Button, string])[]) {
    const pad = el('button', '', text);
    pad.type = 'button';
    pad.dataset.b = b;
    hands.append(pad);
  }
  foot.append(picks, pace, ask, hands);
  box.append(head, pair, foot);
  bindTouch(hands, controls);

  const motionOf = (side: number): Motion => ((side === 0) === (swapped[at] ?? false) ? 'ahora' : 'antes');

  function pick(i: number): void {
    at = i;
    // Con el foco en el botón, Espacio e Intro serían para él.
    if (i >= LAB_SCENES.length && document.activeElement instanceof HTMLElement) document.activeElement.blur();
    // Donde falta sitio, a mando no se ven las velocidades: se empieza siempre a la normal.
    if (i >= LAB_SCENES.length) speed = 1;
    stage = new LabStage(LAB_SCENES[i] ?? null);
    controls.releaseAll();
    running = true;
    restart();
    refresh();
  }
  function restart(): void {
    panes.forEach((p, side) => { p.view.setMotion(motionOf(side)); p.view.reset(); p.x = stage.world.hero.x - stage.world.camX; });
  }
  function refresh(): void {
    const free = at >= LAB_SCENES.length;
    box.classList.toggle('free', free);
    scenes.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === at)); if (i < votes.length) b.textContent = `${LAB_SCENES[i]!.name}${votes[i] ? ' ✓' : ''}`; });
    speeds.forEach((b, i) => b.setAttribute('aria-pressed', String(running && SPEEDS[i]![1] === speed)));
    stop.textContent = running ? 'Parar' : 'Seguir';
    says.forEach(({ v, b }) => b.setAttribute('aria-pressed', String(votes[at] === v)));
    reveal.textContent = shown ? 'Esconder cuál es cuál' : 'Decir cuál es cuál';
    panes.forEach((p, side) => { p.label.textContent = shown || free ? `${SIDES[side]}: ${motionOf(side) === 'ahora' ? 'lo nuevo, el del juego' : 'el movimiento viejo'}` : SIDES[side]!; });
    note.textContent = free ? 'Los dos hacen lo que pulses: W A S D, J ligero, K pesado, L bloquear, Espacio esquivar, I agarrar, F gritar. Bloquear y golpear a la vez: escudo y molinete.' : LAB_SCENES[at]!.watch;
    const n = votes.filter(Boolean).length;
    const { nuevo, antes, igual } = tally(votes, swapped);
    score.textContent = n < votes.length ? `${n} de ${votes.length} contestadas` : `Lo nuevo gana en ${nuevo}, lo viejo en ${antes}, iguales ${igual}`;
  }

  /** Un fotograma del mundo, y los dos héroes lo cuentan cada uno a su manera. */
  function advance(): void {
    if (stage.step(stage.scene ? NO_INPUT : controls.sample())) restart();
    for (const { view } of panes) view.step(stage.world, stage.world.events);
  }
  function draw(): void {
    const w = stage.world;
    for (const p of panes) {
      const [width, height] = [p.pane.clientWidth, p.pane.clientHeight];
      if (!width || !height) continue;
      const k = Math.max((height / 540) * (height < 300 ? CLOSER : NEAR), width / 960);
      p.view.resize(960 * k);
      p.canvas.style.width = `${960 * k}px`;
      p.canvas.style.height = `${540 * k}px`;
      p.view.draw(w);
      // Entre los dos, si hay con quién.
      const other = w.foes[0];
      const mid = other ? Math.max(-90, Math.min(90, (other.x - w.hero.x) * 0.5)) : 0;
      p.x += (w.hero.x + mid - w.camX - p.x) * 0.12;
      const left = Math.max(width - 960 * k, Math.min(0, width / 2 - p.x * k));
      // Se recorta por arriba: el suelo y los pies se ven siempre.
      p.canvas.style.transform = `translate(${left}px, ${Math.min(0, height - 540 * k * 0.985)}px)`;
    }
  }

  let last = 0;
  let live = true;
  function frame(now: number): void {
    if (!live) return;
    const n = clock.advance(running && last ? (now - last) * speed : 0) + owed;
    last = now;
    owed = 0;
    for (let i = 0; i < n; i++) advance();
    draw();
    requestAnimationFrame(frame);
  }

  // Lo que se pulsa aquí no llega al juego que hay debajo.
  const down = (e: KeyboardEvent): void => {
    e.stopPropagation();
    if (e.code === 'Escape') { close(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = document.activeElement instanceof HTMLButtonElement;
    if (stage.scene) { if (e.code === 'Period') { running = false; owed = 1; refresh(); } return; }
    if (onButton && e.code === 'Enter') return;
    if (controls.keyDown(e.code, e.repeat)) e.preventDefault();
  };
  const up = (e: KeyboardEvent): void => { e.stopPropagation(); if (!stage.scene && e.code === 'Space') e.preventDefault(); controls.keyUp(e.code); };
  const blur = (): void => controls.releaseAll();
  addEventListener('keydown', down, true);
  addEventListener('keyup', up, true);
  addEventListener('blur', blur);

  function close(): void {
    if (!live) return;
    live = false;
    removeEventListener('keydown', down, true);
    removeEventListener('keyup', up, true);
    removeEventListener('blur', blur);
    box.remove();
    onClose();
  }

  root.append(box);
  restart();
  refresh();
  requestAnimationFrame(frame);
  out.focus({ preventScroll: true });
  return close;
}
