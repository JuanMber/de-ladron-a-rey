import '@fontsource/grenze/latin-600.css';
import '@fontsource/grenze/latin-700.css';
import '@fontsource/grenze/latin-400.css';
import './style.css';
import { Sound } from './audio';
import { Controls } from './input';
import { FixedStep } from './loop';
import { View } from './render/view';
import type { World } from './sim/types';
import { createWorld, NO_INPUT, retry, sparedCount, step } from './sim/world';
import { buildPanel, loadTuning } from './ui/panel';
import { bindTouch } from './ui/touch';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

const HINTS: Record<'keys' | 'touch', readonly string[]> = {
  keys: [
    'Cuando el arma brille, bloquea con L o esquiva con Espacio',
    'A los heridos, agárralos con I y remátalos: los demás lo verán',
    'El acero ligero rebota en el escudo. Rómpelo con el golpe pesado, K',
    'Vigila tu aliento: quien se agota, cae',
    'Brillo rojo: no lo pares, esquívalo',
  ],
  touch: [
    'Cuando el arma brille, bloquea o esquiva',
    'A los heridos, agárralos y remátalos: los demás lo verán',
    'El acero ligero rebota en el escudo. Rómpelo con el golpe pesado',
    'Vigila tu aliento: quien se agota, cae',
    'Brillo rojo: no lo pares, esquívalo',
  ],
};

type Mode = 'title' | 'play' | 'paused';

const tuning = loadTuning();
const controls = new Controls();
const sound = new Sound();
const clock = new FixedStep();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const viewOpts = { calm, grabLabel: '[I]' };

let world: World = createWorld(1, tuning);
world.hero.x = 640; // En el título, el héroe posa a la derecha del texto.
let mode: Mode = 'title';
let touching = false;
let hintLeft = 0;
let view: View;

function useTouch(): void {
  if (touching) return;
  touching = true;
  viewOpts.grabLabel = '';
  document.body.classList.add('touching');
  $('touch').hidden = mode === 'title';
}

function setMode(next: Mode): void {
  mode = next;
  controls.releaseAll();
  clock.reset();
  $('title').hidden = next !== 'title';
  $('paused').hidden = next !== 'paused';
  $('hud').hidden = next === 'title';
  $('tools').hidden = next === 'title';
  $('touch').hidden = !touching || next === 'title';
  sound.pause(next === 'paused');
  if (next === 'paused') $('btn-resume').focus({ preventScroll: true });
  else (document.activeElement as HTMLElement | null)?.blur();
}

function begin(): void {
  world = createWorld((Math.random() * 1e9) | 0, tuning);
  view.reset();
  hintLeft = 0;
  sound.unlock();
  setMode('play');
}

function togglePanel(open = $('tune').hidden): void {
  $('tune').hidden = !open;
  if (!open) (document.activeElement as HTMLElement | null)?.blur();
}

function say(text: string, frames: number): void {
  $('hint').textContent = text;
  hintLeft = frames;
}

function advance(): void {
  step(world, mode === 'play' ? controls.sample() : NO_INPUT);
  if (mode === 'title') world.camX = 0;
  sound.play(world.events);
  for (const e of world.events) if (e.type === 'encounter') say(HINTS[touching ? 'touch' : 'keys'][e.index] ?? '', 330);
  view.step(world, world.events);
  if (hintLeft > 0) hintLeft--;
}

const setBar = (bar: Element, k: number): void => {
  const v = Math.max(0, Math.min(1, k));
  for (const el of bar.querySelectorAll<HTMLElement>('i, b')) el.style.transform = `scaleX(${v})`;
  bar.setAttribute('aria-valuenow', String(Math.round(v * 100)));
};

const heroLife = document.querySelector('.hero .life')!;
const heroBreath = document.querySelector('.hero .breath')!;
const boss = document.querySelector<HTMLElement>('.boss')!;

function refreshHud(): void {
  const h = world.hero;
  setBar(heroLife, h.hp / h.maxHp);
  setBar(heroBreath, h.stamina / 100);
  heroBreath.classList.toggle('out', h.exhausted);
  const captain = world.foes.find((f) => f.kind === 'captain');
  const showBoss = !!captain && world.phase === 'fight';
  boss.hidden = !showBoss;
  if (captain) setBar(boss.querySelector('.bar')!, captain.hp / captain.maxHp);
  $('hint').classList.toggle('on', hintLeft > 0 && world.phase === 'fight');

  const playing = mode === 'play';
  const fallen = playing && world.phase === 'dead' && world.phaseT > 75;
  if ($('fallen').hidden === fallen) {
    $('fallen').hidden = !fallen;
    if (fallen) $('btn-retry').focus({ preventScroll: true });
  }
  $('choice').hidden = !(playing && world.phase === 'choice' && !world.ending && world.phaseT > 40);
  const ended = playing && world.phase === 'end';
  if ($('end').hidden === ended) {
    $('end').hidden = !ended;
    if (ended) showEnd();
  }
}

function showEnd(): void {
  const killed = world.ending === 'killed';
  $('end-title').textContent = killed ? 'La guardia te teme' : 'La guardia te debe una vida';
  $('end-text').textContent = killed
    ? 'Mañana habrá precio por tu cabeza y menos valientes dispuestos a cobrarlo.'
    : 'El capitán contará lo ocurrido. Habrá quien te llame débil y quien te abra una puerta.';
  const s = world.stats;
  const secs = Math.round(s.frames / 60);
  const rows: [string, string | number][] = [
    ['Tiempo', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
    ['Remates', s.finished], ['Huyeron', s.fled], ['Perdonados', sparedCount(world)], ['Veces que caíste', s.deaths],
  ];
  document.querySelector('.tally')!.innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('btn-again').focus({ preventScroll: true });
}

let last = 0;
function frame(now: number): void {
  const ms = last ? now - last : 0;
  last = now;
  if (mode !== 'paused') for (let n = clock.advance(ms); n > 0; n--) advance();
  view.draw(world);
  refreshHud();
  requestAnimationFrame(frame);
}

function bind(): void {
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!$('tune').hidden && e.code === 'Escape') togglePanel(false);
      else if (mode === 'play' && world.phase !== 'end') setMode('paused');
      else if (mode === 'paused') setMode('play');
      return;
    }
    if (e.code === 'KeyT' && mode !== 'title') { togglePanel(); return; }
    const on = document.activeElement;
    // Con el foco en un botón o deslizador, las teclas son para él.
    if (on instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return;
    if (on instanceof HTMLInputElement && e.code.startsWith('Arrow')) return;
    if (mode === 'play' && controls.keyDown(e.code, e.repeat)) e.preventDefault();
  });
  addEventListener('keyup', (e) => controls.keyUp(e.code));
  addEventListener('touchstart', useTouch, { passive: true });
  const leave = (): void => { controls.releaseAll(); if (mode === 'play' && world.phase !== 'end') setMode('paused'); };
  addEventListener('blur', leave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });

  $('btn-start').addEventListener('click', begin);
  $('btn-again').addEventListener('click', begin);
  $('btn-restart').addEventListener('click', begin);
  $('btn-resume').addEventListener('click', () => { sound.unlock(); setMode('play'); });
  $('btn-retry').addEventListener('click', () => {
    retry(world);
    view.reset();
    controls.releaseAll();
    ($('btn-retry')).blur();
    say(HINTS[touching ? 'touch' : 'keys'][world.encounter] ?? '', 330);
  });
  $('btn-pause').addEventListener('click', () => { if (world.phase !== 'end') setMode(mode === 'paused' ? 'play' : 'paused'); });
  $('btn-tune').addEventListener('click', () => { togglePanel(); $('btn-tune').blur(); });
  $('btn-sound').addEventListener('click', () => {
    sound.setMuted(!sound.muted);
    $('btn-sound').setAttribute('aria-pressed', String(!sound.muted));
    $('btn-sound').blur();
  });
  $('btn-kill').addEventListener('click', () => { $('btn-kill').blur(); controls.touchDown('grab'); });
  $('btn-spare').addEventListener('click', () => {
    $('btn-spare').blur();
    controls.touchDown('block');
    setTimeout(() => controls.touchUp('block'), 120);
  });
  bindTouch($('touch'), controls);
  buildPanel($('tune'), tuning, () => togglePanel(false));
}

function boot(): void {
  view = new View($<HTMLCanvasElement>('screen'), viewOpts);
  view.onLightning = () => { if (mode === 'play') sound.thunder(); };
  const fit = (): void => view.resize($('stage').clientWidth);
  new ResizeObserver(fit).observe($('stage'));
  fit();
  bind();
  if (matchMedia('(pointer: coarse)').matches) useTouch();
  const start = $<HTMLButtonElement>('btn-start');
  start.disabled = false;
  start.textContent = 'Empezar';
  requestAnimationFrame(frame);
}

if (import.meta.env.DEV) Object.assign(window, { juego: { get world() { return world; }, get view() { return view; } } });

// Deja que se vea el título antes de pintar el escenario, que tarda un instante.
requestAnimationFrame(() => setTimeout(boot, 30));
