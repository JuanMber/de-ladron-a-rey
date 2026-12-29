import '@fontsource/grenze/latin-600.css';
import '@fontsource/grenze/latin-700.css';
import '@fontsource/grenze/latin-400.css';
import './style.css';
import { Sound } from './audio';
import { Desk } from './beta/desk';
import { TRIAL } from './beta/profile';
import { changesOf, variantsFrom } from './beta/variants';
import { flee, kingCampaign, newCampaign, nextStage, nodeOf, outcomeOf, settle, setupRaid, skipTo, stakes, startOf, take, veteranCampaign, type Campaign, type Realm, type Report, type StageId, type TroopId } from './campaign/campaign';
import { ending, opening, type Painting, type Slide } from './campaign/saga';
import { loadCampaign, saveCampaign } from './campaign/save';
import { Controls } from './input';
import { forPad, PadReader, type namesOf, type Nav } from './pad';
import { loadArt } from './render/art';
import { FixedStep } from './loop';
import { paceOf, treadLong } from './render/stance';
import { View, type ViewOptions } from './render/view';
import { bossOnly, LEVELS, type LevelId } from './sim/levels';
import { ITEMS, KINDS, RULES, WEAPONS } from './sim/tuning';
import type { GoalId, Hurt, LessonId, Order, World } from './sim/types';
import { practising, showing, skipLessons } from './sim/lessons';
import { forces } from './sim/allies';
import { isFighting } from './sim/fighter';
import { canFinish, canSpare, CLAN, createWorld, grabTarget, isDrunk, NEXT_ORDER, NO_INPUT, retry, step, VIEW_W } from './sim/world';
import { faceOf, heroFace, iconThumb, itemThumb, weaponThumb } from './render/thumbs';
import { MapScreen, showSpoils } from './ui/campaign';
import { pic } from './ui/cards';
import { tan } from './ui/leather';
import { headOf } from './sim/severed';
import { CAPTIVE, PARTING, RIOT, DOZING, fireHint, FIEND, HURTS, REDTIP, SKIPPED, lessonText, praise, tipList, tipText, type TipId, furyHint, HEADLESS, QUIET, TURNED, BATTERED, CLEMENT, UNMASKED, hasDream, hintFor, itemHint, kneeling, lessonFor, moveList, shieldHint, wineHint, spiltHint, DRUNK, RINGS, stance } from './ui/hints';
import { goalNews, linesOf, resultsOf, startNotice, wallWord } from './ui/goals';
import { isAsleep } from './sim/goals';
import { Turns } from './turns';
import { KILL, SPARE, TurnPanel } from './ui/turnPanel';
import { buildPanel, loadTuning } from './ui/panel';
import { buildScreen, buildVolume, loadScreen, saveScreen } from './ui/screen';
import { moveFocus, seen } from './ui/padNav';
import { Pads } from './ui/padSetup';
import { Film, hasSeenIntro } from './ui/film';
import { tellStory, type Story } from './ui/story';
import { bringReel } from './audio/reel';
import { clock as clockWord } from './beta/diary';
import { BAND, skips } from './campaign/intro';
import { Cinema } from './render/cinema';
import { bindTouch } from './ui/touch';
import { guardZoom, viewportFor } from './ui/zoom';
import { applyRigor, loadRigor, RIGORS, saveRigor } from './campaign/rigor';
import { buildRigor } from './ui/rigor';
import { tipOf } from './sim/patterns';
import { knackBrief, knackTip } from './sim/knacks';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

/** `spoils`: la incursión ha acabado y se reparte el botín. */
type Mode = 'title' | 'intro' | 'story' | 'map' | 'loading' | 'play' | 'paused' | 'spoils';

const controls = new Controls();
const sound = new Sound();
const clock = new FixedStep();
const query = new URLSearchParams(location.search);
/** Con `?ajustes` en la dirección, el panel para afinar el combate. No es para quien solo juega. */
const tinkering = import.meta.env.DEV || query.has('ajustes');
/** Lo que está por decidir y se prueba en esta partida (`?beta&prueba=…`). Jugando normal, nada. */
const variants = variantsFrom(query);
const plain = Object.assign(loadTuning(tinkering), changesOf(variants));
let rigor = loadRigor();
const tuning = { ...plain };
applyRigor(tuning, plain, rigor);
/** Con `?turnos` en la dirección, el combate espera a que le digan qué hacer. */
const byTurns = query.has('turnos');
let turnPanel: TurnPanel | null = null;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const viewOpts: ViewOptions = { calm, grabLabel: 'I', screen: loadScreen(calm), covers: [], crop: 0, pads: 0, motion: 'ahora' };

/** La estampa que se está contando, y si detrás va un mapa o un decorado. */
let story: Story | null = null;
/** La intro, mientras se ve. */
let film: Film | null = null;
let cinema: Cinema;
let storyMap: StageId | null = null;
let painting: Painting | null = null;

let campaign: Campaign | null = loadCampaign();
/** Con `?pelea=4`, quien prueba el juego en otro navegador sigue por donde iba. */
const from = Number(new URLSearchParams(location.search).get('pelea'));
if (from > 1) campaign = skipTo(campaign ?? newCampaign(), from);
let world: World = createWorld(1, tuning);
world.hero.x = 640; // En el título, el héroe posa a la derecha del texto.
let mode: Mode = 'title';
let touching = false;
/** Con el mando en las manos, los consejos nombran sus botones. */
let padNames: ReturnType<typeof namesOf> | null = null;
const padReader = new PadReader();
const pads = new Pads($('look-pad'), $('pad-note'), () => padReader.hush());
/** Cuándo se tocó el mando por última vez: quien cae machacando un botón no se levanta sin querer. */
let padTouched = -Infinity;
let hintLeft = 0;
/** El consejo ha cambiado de texto o de sitio desde que se midió. */
let hintMoved = true;
let hintOn = false;
/** Ya se ha dado el consejo del tramo de sigilo. */
let sneakTold = true;
let wineTold = false;
let furyTold = false;
let turnedTold = false;
let drunkTold = false;
/** Cuándo cayó, según el reloj. */
let fellAt = Infinity;
let bagShown = '';
/** Golpes ligeros rebotados en un escudo sin romperlo. */
let clangs = 0;
/** Quién dio el último golpe, cómo entró y si tumbaba: se lee al caer. */
let lastBlow: { who: string; how: Hurt; red: boolean; lesson: string } | null = null;
/** En esta incursión ya se ha dado la clase entera. */
let schooled = false;
/** Golpes que han entrado por la espalda. */
let backs = 0;
/** Cuándo cambió cada objetivo: lo secundario ya resuelto se queda un rato a la vista y se retira. */
let settled: Partial<Record<GoalId, number>> = {};
let goalsShown = '';
/** Avisos de objetivos en cola, para que no se pisen. */
let firstFire = true;
/** Cuándo habló el último invitado. */
let guestAt = -999;
let dozeTold = false;
let view: View;
let map: MapScreen;
/** Solo en una partida de prueba (`?beta`). */
let desk: Desk | null = null;

type Device = 'keys' | 'touch' | 'pad';
const KEY_NAMES = { grab: 'I', block: 'L', order: 'O', item: 'E', start: 'Intro' } as const;
const keyName = (k: keyof typeof KEY_NAMES): string => (padNames ?? KEY_NAMES)[k];
/** Un consejo dicho para lo que se tiene en las manos. */
const named = (text: string): string => (padNames ? forPad(text, padNames) : text);

/** Cambia de manos en cuanto se toca otra cosa: rótulos, consejos y botones de la pantalla. */
function hold(device: Device, names: typeof padNames = null): void {
  if (touching === (device === 'touch') && padNames === names) return;
  touching = device === 'touch';
  desk?.note('manos', { keys: 'teclado', touch: 'táctil', pad: 'mando' }[device]);
  padNames = names;
  viewOpts.grabLabel = touching ? 'Agarrar' : keyName('grab');
  document.body.classList.toggle('touching', touching);
  document.body.classList.toggle('padding', names !== null);
  for (const k of document.querySelectorAll<HTMLElement>('kbd[data-key]')) k.textContent = keyName(k.dataset.key as keyof typeof KEY_NAMES);
  $('keys').hidden = names !== null;
  $('touch').hidden = !touching || !inRaid() || byTurns;
  if (mode === 'paused') fillPause();
  hintMoved = true;
}
const useTouch = (): void => hold('touch');

/** El mando: en la pelea, sus botones; fuera, el foco de un botón a otro. */
function readPad(): void {
  const now = pads.read();
  if (!now || !document.hasFocus()) { if (!pads.busy) padReader.reset(); controls.setPad(0, 0, false, []); return; }
  const s = padReader.read(now.pad);
  const calmFor = performance.now() - padTouched;
  if (s.busy) { padTouched = performance.now(); hold('pad', now.names); }
  if (byTurns && mode === 'play') return;
  if (film) {
    controls.setPad(0, 0, false, []);
    if (s.pressed.length || s.block || s.nav.some((n) => n === 'accept' || n === 'back' || n === 'start')) film.skip();
    return;
  }
  const layer = !$('look').hidden ? $('look') : !$('diary').hidden ? $('diary') : mode === 'paused' ? $('paused') : inRaid() && !$('fallen').hidden ? $('fallen') : mode === 'title' ? $('title') : mode === 'play' ? null : $('game');
  if (!layer) {
    if (s.nav.includes('start')) { if (practising(world)) skipSchool(); else setMode('paused'); return; }
    controls.setPad(s.x, s.z, s.block, s.pressed);
    return;
  }
  controls.setPad(0, 0, false, []);
  if (s.scroll) (layer === $('game') ? layer.querySelector<HTMLElement>('#spoils:not([hidden]), #panel .scroll') : layer)?.scrollBy(0, s.scroll * 14);
  for (const n of s.nav) steer(layer, n, calmFor);
}

/** Una orden del mando en un menú. */
function steer(layer: HTMLElement, n: Nav, calmFor: number): void {
  if (n === 'up' || n === 'down' || n === 'left' || n === 'right') { moveFocus(layer, n); return; }
  if (n === 'prev' || n === 'next') {
    const tabs = mode === 'map' ? [...document.querySelectorAll<HTMLElement>('#panel [data-tab]')] : [];
    const at = tabs.findIndex((t) => t.getAttribute('aria-pressed') === 'true');
    tabs[(at + (n === 'next' ? 1 : tabs.length - 1)) % tabs.length]?.click();
    return;
  }
  if (n === 'back' || (n === 'start' && mode === 'paused')) { if (story) story.skip(); else if (layer.id === 'look') showLook(false); else if (layer.id === 'diary') showDiary(false); else if (mode === 'paused') setMode('play'); return; }
  const on = document.activeElement as HTMLElement | null;
  const go = [...layer.querySelectorAll<HTMLElement>('button.go:not(:disabled)')].find(seen);
  if (n === 'start') { if (layer.id !== 'look') go?.click(); return; }
  if (layer.id === 'fallen' && calmFor < 900) return;
  if (on?.matches('button, summary, input') && layer.contains(on)) on.click(); else moveFocus(layer, 'down');
}

/** Pone o quita la escena de lado a lado. El trabajo lo hace la hoja de estilo, y solo si la pantalla es más ancha que la escena. */
function fillScreen(): void {
  const { fill } = viewOpts.screen;
  document.body.classList.toggle('filled', fill && !byTurns);
  // Sin esto, los móviles con muesca dejan una franja vacía a cada lado.
  $<HTMLMetaElement>('viewport').content = viewportFor(fill);
  $('btn-full').setAttribute('aria-pressed', String(document.fullscreenEnabled ? document.fullscreenElement !== null : fill));
}

/** Pantalla completa de verdad, sin barras; en el móvil, además, tumbada. */
async function goFull(): Promise<void> {
  await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  // Bloquear el giro solo existe en algunos móviles.
  const turn = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  if (touching) await turn.lock?.('landscape').catch(() => { /* se gira a mano */ });
}

const inRaid = (): boolean => mode === 'play' || mode === 'paused';

const PLACES: Record<Mode, string> = { title: 'el título', intro: 'la intro', story: 'la historia', map: 'el mapa', loading: 'la carga', play: 'la pelea', paused: 'la pausa', spoils: 'el botín' };
/** Cómo se llama en el diario la pelea en marcha. */
const fightName = (): string => { const n = world.level.encounters.length; return `Pelea ${Math.min(world.encounter + 1, n)} de ${n}`; };
const place = (): string => (inRaid() ? `${nodeOf(world.level.id).name}, ${fightName().toLowerCase()}${{ walk: ', de camino', dead: ', caído', prowl: ', a escondidas' }[world.phase as string] ?? ''}${mode === 'paused' ? ', en pausa' : ''}` : PLACES[mode]);

function setMode(next: Mode): void {
  hintMoved = true;
  if (next === 'paused') desk?.note('pausa');
  else if (next === 'title' || next === 'story' || next === 'map') desk?.note('mira', PLACES[next]);
  mode = next;
  document.body.dataset.mode = next;
  viewOpts.quiet = next === 'story';
  controls.releaseAll();
  clock.reset();
  $('title').hidden = next !== 'title';
  if (next !== 'story') { story = null; storyMap = null; painting = null; $('story').hidden = true; }
  if (next !== 'intro') { film = null; $('intro').hidden = true; }
  $('paused').hidden = next !== 'paused';
  $('loading').hidden = next !== 'loading';
  $('nodes').hidden = next !== 'map';
  $('panel').hidden = next !== 'map';
  $('look').hidden = $('diary').hidden = true;
  $('beta').hidden = !desk || next !== 'title';
  $('game').inert = false;
  $('hud').hidden = !inRaid();
  $('tools').hidden = next === 'title' || next === 'loading' || next === 'spoils' || next === 'story' || next === 'intro';
  $('btn-pause').hidden = !inRaid();
  $('btn-tune').hidden = !inRaid() || !tinkering;
  $('touch').hidden = !touching || !inRaid() || byTurns;
  if (!inRaid()) { $('fallen').hidden = true; $('choice').hidden = true; $('tune').hidden = true; }
  sound.pause(next === 'paused');
  if (next === 'paused') { fillPause(); showTips(false); $('btn-skip2').hidden = !world.lesson; }
  if (next === 'paused') $('btn-resume').focus({ preventScroll: true });
  else if (next === 'play') (document.activeElement as HTMLElement | null)?.blur();
  if (turnPanel) {
    turnPanel.hidden = next !== 'play';
    if (next === 'play') { turnPanel.refresh(); turnPanel.focus(); }
  }
}

/** Lo que se lee en pausa, dicho para lo que se tiene en las manos. */
function fillPause(): void {
  $('aims').innerHTML = named(goalList(true));
  $('moves').innerHTML = named(moveList(world, touching));
  $('rings').textContent = `${RINGS}.`;
  $('tips').innerHTML = named(tipList(world, touching));
}

function store(c: Campaign): void {
  campaign = c;
  $('nosave').hidden = saveCampaign(c);
}

function toMap(): void {
  const c = campaign ?? newCampaign();
  store(c);
  setMode('map');
  // Se cerró la página con botín por elegir: se elige ahora.
  if (c.pending) spoils(c, c.pending, null);
  else map.show(c);
}

/** Cuenta unas estampas y sigue. La partida se guarda antes: cerrar a medias no pierde nada. */
function tell(slides: readonly Slide[], close: string, then: () => void, other?: { label: string; act: () => void }): void {
  setMode('story');
  story = tellStory($('story'), slides, close, (s) => {
    storyMap = s.at.startsWith('mapa-') ? s.at.slice(5) as StageId : null;
    painting = s.at.startsWith('cuadro-') ? s.at as Painting : null;
    if (storyMap || painting) return;
    const id = s.at as LevelId;
    world = createWorld(1, tuning, LEVELS[id], setupRaid(campaign!, id));
    world.hero.x = s.x ?? 420;
    view.load(id);
  }, then, other);
}
/** Qué parte de la imagen no se ve por arriba: la tapa la banda negra de la intro o la recorta un móvil tumbado. */
function hiddenAbove(): number {
  const { top, height } = $('screen').getBoundingClientRect();
  const cut = Math.max(0, $('stage').getBoundingClientRect().top - top) / height;
  return Math.max(cut, getComputedStyle($('intro'), '::before').display === 'none' ? 0 : BAND);
}

/** La intro. Se salta con cualquier tecla, clic, toque o botón del mando, y después sigue lo que toque. */
function roll(then: () => void): void {
  setMode('intro');
  film = new Film($('intro'), cinema, sound, () => ({ still: calm, intense: viewOpts.screen.intense, coarse: !view.pace.fine(viewOpts.screen), hidden: hiddenAbove }), (left) => {
    desk?.note('intro', left === null ? 'entera' : `se la salta en ${clockWord(left)}`);
    then();
  });
}
/** Los cuadros y el sonido de la intro se piden con el título delante, para que al pulsar ya estén. */
function readyFilm(): void {
  if (byTurns || hasSeenIntro()) return;
  void cinema.gather(calm);
  bringReel();
}
/** Quien empieza de ladrón ve la intro la primera vez. La partida se guarda después: cerrar a medias no pierde nada. */
function birth(): void {
  if (byTurns || hasSeenIntro()) begin(newCampaign()); else roll(() => begin(newCampaign()));
}
/** Una vida nueva: se guarda, se cuenta de dónde viene y al mapa. */
function begin(c: Campaign): void {
  store(c);
  tell(opening(c), 'Al mapa', toMap);
}
/** El final. Después se puede seguir en el mapa, o volver al título a empezar de otra manera. */
function finale(): void {
  tell(ending(campaign!), 'Volver al mapa', toMap, { label: 'Empezar otra vida', act: toTitle });
}
/** De vuelta al título. La partida sigue guardada: borrarla se pide allí, y dos veces. */
function toTitle(): void {
  world = createWorld(1, tuning);
  world.hero.x = 640;
  view.load('callejon');
  dressTitle();
  setMode('title');
  $('btn-new').focus({ preventScroll: true });
}
/** Los botones del título dicen lo que hay guardado. */
function dressTitle(): void {
  $('btn-start').textContent = campaign ? 'Seguir' : 'Empezar';
  $('btn-new').hidden = !campaign;
  $('btn-intro').hidden = byTurns || (!campaign && !hasSeenIntro());
  // En una prueba todo el mundo empieza por el principio, salvo que se pida con `&etapas`.
  const fromStart = TRIAL !== null && !query.has('etapas');
  $('btn-war').hidden = fromStart || campaign?.stage === 'mercenario';
  $('btn-king').hidden = fromStart || campaign?.stage === 'rey';
  // Las teclas de otra etapa, cuando lleguen.
  const stage = campaign?.stage ?? 'ladron';
  for (const row of $('keys').querySelectorAll<HTMLElement>('[data-from]')) row.hidden = stage === 'ladron' || (stage === 'mercenario' && row.dataset.from === 'rey');
}

/** Se cierra una etapa y empieza la siguiente. */
function grow(): void {
  begin(nextStage(campaign!));
}

function enter(id: LevelId, realm: Realm | null = null, troop: TroopId = 'dragones'): void {
  const c = campaign!;
  $('loading-text').textContent = nodeOf(id).name;
  setMode('loading');
  // Un respiro para que el aviso se vea antes de pintar el decorado.
  requestAnimationFrame(() => setTimeout(() => {
    world = createWorld((Math.random() * 1e9) | 0, tuning, LEVELS[id], setupRaid(c, id, realm, troop), startOf(c, id));
    clangs = 0;
    lastBlow = null;
    schooled = false;
    backs = 0;
    settled = {};
    firstFire = true;
    guestAt = -999;
    dozeTold = false;
    $('pads').classList.toggle('king', world.setup.king);
    view.load(id);
    hintLeft = 0;
    sneakTold = true;
    wineTold = false;
    furyTold = turnedTold = false;
    drunkTold = false;
    $('btn-spare').hidden = !canSpare(world);
    const kneel = kneeling(world);
    $('choice-title').textContent = kneel.title;
    $('choice-text').textContent = kneel.text;
    const why = stakes(c, id);
    $('kill-word').textContent = kneel.kill;
    $('kill-why').textContent = why.killed;
    $('spare-word').textContent = kneel.spare;
    $('spare-why').textContent = why.spared;
    setMode('play');
    desk?.note('entra', nodeOf(id).name);
    say(startNotice(world, touching), 420);
    coach();
  }, 40));
}

/** Guarda lo hecho hasta aquí sin salir: si se cierra la página, es como haber huido. */
function keep(): void {
  if (inRaid() && campaign && !world.ending && world.phase !== 'end') saveCampaign(flee(campaign, world));
}

function leaveRaid(): void {
  desk?.note('huye', fightName());
  store(flee(campaign!, world));
  toMap();
}

function finishRaid(): void {
  const report = settle(campaign!, outcomeOf(world));
  desk?.note('acaba', `${world.ending === 'spared' ? 'perdona' : 'mata'}; ${resultsOf(world).map((g) => `${g.text} (${g.state === 'done' ? 'sí' : 'no'})`).join(', ')}`);
  store(report.campaign);
  sound.announce(nodeOf(world.level.id).last ? 'ascenso' : 'victoria', campaign!.stage);
  sound.coins();
  spoils(report.campaign, world.level.id, report);
}

function spoils(c: Campaign, level: LevelId, report: Report | null): void {
  const s = world.stats;
  const secs = Math.round(s.frames / 60);
  const tally: [string, string | number][] = [
    ['Tiempo', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
    ['Veces que caíste', s.deaths],
  ];
  setMode('spoils');
  showSpoils($('spoils'), c, level, report, tally, report ? resultsOf(world) : [], (offer, older) => {
    if (offer) { desk?.note('elige', offer.name); store(take(campaign!, offer)); }
    if (!older) toMap(); else if (campaign!.stage === 'rey') finale(); else grow();
  });
}

function togglePanel(open = $('tune').hidden): void {
  $('tune').hidden = !open;
  if (!open) (document.activeElement as HTMLElement | null)?.blur();
}

/** En pausa, los movimientos o los consejos: los dos a la vez no caben. */
function showTips(on = $('tips').hidden): void {
  $('tips').hidden = !on;
  $('moves').hidden = on;
  $('rings').hidden = on;
  $('btn-tips').textContent = on ? 'Movimientos' : 'Consejos';
}

/** Un consejo que se da una sola vez en la partida, cuando hace falta. */
function tip(id: TipId): void { remind(id, tipText(id, touching)); }
/** Lo mismo, con cualquier texto: el truco de un enemigo se cuenta la primera vez que te alcanza. */
function remind(id: string, text: string): void {
  if (!campaign || world.lesson || campaign.told.includes(id)) return;
  // Lo que pasa con el objetivo se lee primero; el consejo ya volverá a venir a cuento.
  if (Object.values(settled).some((at) => world.frame >= at && world.frame - at < 260)) return;
  campaign.told = [...campaign.told, id];
  say(text, 420);
}

/** Los ajustes de pantalla, desde el título o desde la pausa. */
function showLook(on: boolean): void {
  if (!on) pads.cancel();
  $('look').hidden = !on;
  // Lo de debajo ni se toca ni se recorre con el tabulador.
  $('game').inert = on;
  if (on) $('look').scrollTop = 0;
  // En pausa no suena nada, pero para elegir un volumen hay que oírlo.
  if (mode === 'paused') sound.pause(!on);
  $(on ? 'btn-look-ok' : mode === 'paused' ? 'btn-look2' : 'btn-look').focus({ preventScroll: true });
}

/** Lo anotado durante la prueba, para leerlo o copiarlo. */
function showDiary(on: boolean): void {
  $('diary').hidden = !on;
  $('game').inert = $('beta').inert = on;
}

function graduated(): void { schooled = true; if (campaign && !campaign.taught) { campaign.taught = true; keep(); } }

function skipSchool(): void {
  if (!world.lesson) return;
  skipLessons(world);
  desk?.note('clase', 'se la salta');
  graduated();
  say(SKIPPED, 200);
}

/** La clase de la primera pelea: el consejo está a la vista hasta que sale, y entonces se retira. */
function coach(): void {
  const l = world.lesson;
  $('btn-skip').hidden = !(l && l.step !== 'two' && mode === 'play');
  if (!l || l.done || !showing(world) || (l.step === 'two' && l.t > 480)) return;
  say(lessonText(l, touching), 12);
}

function say(words: string, frames = 330, good = false): void {
  if (!words) return;
  const text = named(words);
  $('hint').classList.toggle('good', good);
  if ($('hint').textContent !== text) { $('hint').textContent = text; hintMoved = true; }
  hintLeft = frames;
}

/** Dónde caen el consejo y los objetivos, para que ningún rótulo de la escena quede debajo. Solo se mide cuando han podido moverse. */
function measureHint(): void {
  const on = hintLeft > 0 && ['fight', 'prowl', 'walk'].includes(world.phase);
  $('hint').classList.toggle('on', on);
  if (!hintMoved && on === hintOn) return;
  hintOn = on;
  hintMoved = false;
  const stage = $('screen').getBoundingClientRect();
  const k = VIEW_W / stage.width;
  const pads = $('pads').getBoundingClientRect();
  viewOpts.pads = pads.width && pads.top < stage.bottom ? Math.max(0, stage.right - pads.left) * k : 0;
  viewOpts.covers = [...(on ? ['hint'] : []), 'goals'].map((id) => $(id).getBoundingClientRect()).filter((r) => r.width > 0 && r.top < stage.bottom)
    .map((r) => ({ left: (r.left - stage.left) * k, right: (r.right - stage.left) * k, bottom: (r.bottom - stage.top) * k }));
}

function advance(): void {
  step(world, mode === 'play' ? controls.sample() : NO_INPUT);
  if (mode === 'title') world.camX = 0;
  sound.play(world.events, world);
  for (const e of world.events) {
    // Sin nadie a la vista, el consejo de sigilo no dice nada: espera a que asome el primero.
    if (e.type === 'encounter' && world.phase === 'prowl') sneakTold = false;
    else if (e.type === 'encounter' && !world.lesson && !world.events.some((o) => o.type === 'guest')) say(world.events.some((o) => o.type === 'riot') ? RIOT : hintFor(world.level.id, e.index, touching));
    if (e.type === 'encounter') desk?.note('pelea', fightName());
    if (e.type === 'clear') desk?.note('gana', e.unseen ? 'sin que le vieran' : '');
    if (e.type === 'clear' || (e.type === 'shieldBreak' && e.id !== 0)) keep();
    if (e.type === 'clear' && !(schooled && e.index === 0)) say(lessonFor(world.level.id, e.index, touching), 420);
    if (e.type === 'clear' && world.level.riot && world.allies.some((f) => f.leaves === world.level.riot!.out)) say(PARTING, 420);
    if (e.type === 'guest') { guestAt = world.frame; say(e.line, 420, e.ally); }
    if (e.type === 'learnt') { desk?.note('clase', LESSONS[e.step]); say(praise(e.step), 48, true); if (e.step === 'roll') graduated(); }
    if (e.type === 'schooled') graduated();
    if (e.type === 'exhausted' && e.id === 0) tip('aliento');
    if (e.type === 'clang' && e.id !== 0 && world.hero.state === 'stagger' && ++clangs % 4 === 0) say(shieldHint(touching), 360);
    if (e.type === 'shieldBreak' && e.id !== 0) clangs = 0;
    if (e.type === 'hit' && e.id === 0) {
      lastBlow = { who: e.by ? KINDS[e.by].name : '', how: e.how ?? 'front', red: e.heavy, lesson: e.by && e.combo ? tipOf(e.by, e.combo) || knackTip(e.by, e.combo) : '' };
      const trick = e.by && e.combo ? knackBrief(e.by, e.combo) : '';
      if (trick) remind(`truco-${e.combo}`, trick);
      else if (e.how === 'back' && ++backs === 2) tip('espalda');
      else if (e.heavy && e.how !== 'back') tip('rojo');
    }
    if (e.type === 'goal') {
      settled[e.goal] = world.frame;
      if (e.state !== 'open') desk?.note('objetivo', `${linesOf(world).find((g) => g.id === e.goal)?.text ?? e.goal} (${{ done: 'sí', lost: 'no', late: 'se escapa' }[e.state]})`);
      // Quien vuelve de tu pasado habla una vez; lo del objetivo queda escrito a la izquierda.
      if (!world.events.some((o) => o.type === 'guest') && world.frame - guestAt > 240) say(goalNews(world, e.goal, e.state, touching), 440, e.state === 'done');
    }
    if (e.type === 'wardHit' && firstFire) { firstFire = false; say(fireHint(world.level.id === 'shamar', touching), 360); }
    if (e.type === 'found') say(itemHint(e.item, touching), 360);
    // Lo que pasa con el vino se dice con todas las letras: en el barullo, el rótulo se pierde.
    if (e.type === 'spilt') say(spiltHint(touching), 200);
    if (e.type === 'drunk' && !drunkTold) { drunkTold = true; say(DRUNK, 360); }
    if (e.type === 'furious' && !furyTold) { furyTold = true; say(furyHint(touching), 360); }
    if (e.type === 'surrender' && world.foes.some((f) => f.id === e.id && f.captive)) say(CAPTIVE, 480);
    if (e.type === 'quiet' && world.level.id === 'shamu') say(QUIET, 200);
    if (e.type === 'crash') say(BATTERED, 330);
    if (e.type === 'turned' && !turnedTold) { turnedTold = true; say(TURNED, 360); }
    if (e.type === 'sworn' && e.x < world.lockX && world.phase === 'fight') say(CLEMENT, 440);
    if (e.type === 'behead') say(HEADLESS, 420);
    if (e.type === 'fiend') say(FIEND, 420);
    if (e.type === 'unmask') say(UNMASKED, 420);
  }
  if (!sneakTold && world.foes.some((f) => !f.aware && f.x < world.camX + 900)) {
    sneakTold = true;
    say(hintFor(world.level.id, world.encounter, touching, isAsleep(world)), 540);
  }
  if (!dozeTold && world.phase === 'prowl' && world.foes.some((f) => f.dozes && f.state === 'idle' && f.x < world.camX + 900)) { dozeTold = true; if (!hasDream(world.level.id, world.encounter)) say(DOZING[touching ? 1 : 0], 420); }
  const weak = world.phase === 'fight' && world.hero.t % 12 === 0 ? grabTarget(world) : null;
  if (weak && !weak.captive && !world.level.goals?.some((g) => g.id === 'clemencia') && canFinish(world, weak)) tip('rematar');
  if (!wineTold && !world.lesson && world.wine > 0 && world.phase === 'fight' && world.hero.hp < world.hero.maxHp * 0.45) {
    wineTold = true;
    say(wineHint(touching), 260);
  }
  if (world.phase !== 'dead') fellAt = Infinity;
  else if (fellAt === Infinity) { fellAt = performance.now(); desk?.note('cae', fallWord()); keep(); setTimeout(refreshHud, FALL_WAIT + 20); }
  coach();
  view.step(world, world.events);
  if (hintLeft > 0) hintLeft--;
}

/** Con el navegador a tirones, los pasos de juego tardan mucho más que el reloj: la pantalla de caída sale con lo primero que llegue. */
const FALL_WAIT = 400;
const fallShown = (): boolean => world.phaseT > 22 || performance.now() - fellAt > FALL_WAIT;

/** Caído o con la incursión acabada no hay nada que pausar: la pausa taparía lo que toca leer. */
const over = (): boolean => world.hero.hp <= 0 || world.phase === 'dead' || world.phase === 'end';

const fallWord = (): string => (world.ward?.hp === 0 ? 'ardió lo que defendía' : lastBlow ? `${lastBlow.who || 'algo del suelo o del aire'}, ${HURTS[lastBlow.how].fell}${lastBlow.red ? ', golpe rojo' : ''}` : '');

function fallenTip(): string {
  const boss = world.foes.some((f) => KINDS[f.kind].boss && isFighting(f));
  const why = lastBlow ? lastBlow.lesson || (lastBlow.red && lastBlow.how === 'front' ? REDTIP : HURTS[lastBlow.how].tip)[touching ? 1 : 0] : '';
  return [
    why && world.ward?.hp !== 0 ? `${why}.` : '',
    world.foes.some((f) => f.encounter === world.encounter && KINDS[f.kind].shield > 0 && f.shield <= 0) ? 'El escudo que has roto seguirá roto, también si huyes.' : '',
    world.foes.some((f) => f.encounter === world.encounter && f.kind === 'gate') ? `Lo que ya le has quitado a la puerta no lo recupera. Con la catapulta (${touching ? 'Agarrar' : keyName('grab')}) cae mucho antes.` : '',
    world.falls + 1 >= world.tuning.mercyAt && world.tuning.maxAttackers > 1 && !boss ? 'Ya te conocen: vendrán de uno en uno.' : '',
    world.falls >= 3 && rigor !== 'facil' ? 'Si se te atraganta, en la pausa, en Ajustes, puedes bajar la dificultad.' : '',
    world.encounter > 0 ? `Si huyes, al volver sigues por esta pelea${purse() >= 15 && !world.setup.king ? `, y con ${purse()} de oro algo te venderán en la taberna` : ''}.` : '',
  ].filter(Boolean).join(' ');
}

const purse = (): number => campaign!.gold + world.stats.purse;

const setBar = (bar: Element, k: number): void => {
  const v = Math.max(0, Math.min(1, k));
  for (const el of bar.querySelectorAll<HTMLElement>('i, b')) el.style.transform = `scaleX(${v})`;
  bar.setAttribute('aria-valuenow', String(Math.round(v * 100)));
};

const shown = new Map<string, string>();
/** Cambia un hueco del marcador solo cuando cambia lo que enseña. */
const setSlot = (id: string, key: string, html: () => string): void => { if (shown.get(id) !== key) { shown.set(id, key); $(id).innerHTML = html(); } };

const setText = (id: string, text: string): void => { const el = $(id); if (el.textContent !== text) el.textContent = text; };

const ORDERS: Record<Order, string> = { follow: 'Conmigo', charge: 'Cargad', hold: 'Aguantad' };

/** Jefes con rostro en su lámina. */
const FACED = new Set(Object.values(LEVELS).flatMap((l) => [l.boss, CLAN[l.boss]]));
const heroLife = document.querySelector('.hero .life')!;
const heroBreath = document.querySelector('.hero .breath')!;
const boss = document.querySelector<HTMLElement>('.boss')!;
const heroFury = document.querySelector<HTMLElement>('.hero .fury')!;
const itemPad = document.querySelector<HTMLElement>('#pads [data-b=item]')!;
const cryPad = document.querySelector<HTMLElement>('#pads [data-b=cry]')!;

/** Lo que llevas en la bolsa: delante, lo que sale con el botón. */
function refreshBag(): void {
  const now = `${world.bag.join()}/${world.venom}`;
  if (now === bagShown) return;
  bagShown = now;
  const [first, second] = world.bag;
  $('bag').hidden = !first && !world.venom;
  $('bag').innerHTML = (first ? `<span class="slot">${pic(itemThumb(first))}<span>${ITEMS[first].short}</span><kbd data-key="item">${keyName('item')}</kbd></span>` : '')
    + (second ? `<span class="slot next">${pic(itemThumb(second))}<span class="sr">${ITEMS[second].short}</span></span>` : '')
    + (world.venom ? `<span class="slot venom"><span>Hoja envenenada: ${world.venom}</span></span>` : '');
  itemPad.hidden = !first;
  if (first) itemPad.innerHTML = `${pic(itemThumb(first))}<span>${ITEMS[first].short}</span>`;
}

/** De rey hay mucho que contar a la izquierda. Ya metidos en la pelea, sobre la escena queda solo lo que manda; lo demás, en pausa. */
const upright = matchMedia('(max-aspect-ratio: 1/1)');
const crowded = (): boolean => world.setup.king && world.phase === 'fight' && world.phaseT > 300 && !upright.matches;

/** Los objetivos en marcha y, durante un rato, los que acaban de cambiar. En pausa, todos. */
function goalList(all = false): string {
  const calm = !all && crowded();
  const rows = linesOf(world).filter((g) => all || ((!(calm && !g.main && !g.hot && g.state === 'open')) && (g.state === 'open' || (settled[g.id] !== undefined && world.frame - settled[g.id]! < 360)))).map((g) =>
    `<li class="${g.state}${g.main ? ' main' : ''}${g.hot ? ' hot' : ''}">${g.text}${g.bar === undefined ? '' : `<i class="gauge"><b style="width:${Math.ceil(g.bar * 100)}%"></b></i>`}</li>`);
  const wall = all ? '' : wallWord(world);
  return rows.join('') + (wall ? `<li>${wall}</li>` : '');
}

function refreshHud(): void {
  if (!inRaid()) return;
  const h = world.hero;
  setBar(heroLife, h.hp / h.maxHp);
  setBar(heroBreath, h.stamina / 100);
  heroBreath.classList.toggle('out', h.exhausted);
  setText('life-n', String(Math.max(0, Math.ceil(h.hp))));
  heroLife.classList.toggle('low', h.hp > 0 && h.hp < h.maxHp * 0.3);
  setSlot('face', nodeOf(world.level.id).stage, () => pic(heroFace(nodeOf(world.level.id).stage), 'face'));
  const uses = Number.isFinite(world.uses) ? world.uses : null;
  setSlot('arm', `${world.weapon}/${uses}`, () => `${pic(weaponThumb(world.weapon))}<span>${WEAPONS[world.weapon].name}</span>${uses === null ? '' : `<b class="${uses <= 12 ? 'few' : ''}">${uses}</b>`}`);
  const tipsy = isDrunk(world) ? Math.ceil((world.drunk - RULES.drunkAt) / 60) : 0;
  setSlot('wine', `${world.wine}/${tipsy}`, () => `${pic(iconThumb('vino'))}<span class="sr">Vino</span><b class="${world.wine ? '' : 'few'}">${world.wine}</b>${tipsy ? `<span>Borracho, ${tipsy} s</span>` : ''}`);
  $('wine').classList.toggle('drunk', isDrunk(world));
  setText('stance', stance(world));
  $('gold').hidden = world.setup.king || !campaign;
  if (campaign) setSlot('gold', String(purse()), () => `${pic(iconThumb('monedas'))}<span class="sr">Oro</span><b>${purse()}</b>`);
  const [at, all] = [Math.min(world.encounter + 1, world.level.encounters.length), world.level.encounters.length];
  // Con el móvil de pie, al lado van las órdenes: no cabe nada más.
  setText('way', at === all && !(world.setup.king && upright.matches) ? `Pelea ${at} de ${all}: la última` : `Pelea ${at} de ${all}`);
  $('way').hidden = crowded();
  const { king } = world.setup;
  refreshBag();
  heroFury.hidden = !king;
  cryPad.hidden = !king || world.fury < 100;
  if (king) { setBar(heroFury, world.fury / 100); heroFury.classList.toggle('full', world.fury >= 100); }
  $('order').hidden = !king;
  if (king) {
    const { up, reserve, lost, late } = forces(world);
    const next = ORDERS[NEXT_ORDER[world.order]];
    const some = up + reserve > 0;
    const count = (n: number, one: string, many: string): string => `<span><b>${n}</b> ${n === 1 ? one : many}</span>`;
    setSlot('order', [world.order, up, reserve, lost, late, world.phase === 'fight'].join('/'), () => (late ? '<span>Tu guardia aún no ha llegado</span>'
      : `${some ? `<span class="now"><span class="sr">Orden: </span>${ORDERS[world.order]}</span><span class="next"><kbd data-key="order">${keyName('order')}</kbd><span class="sr">Siguiente orden: </span>${next}</span>` : '<span>No te quedan hombres</span>'}
      <span class="men">${!some ? '' : up || world.phase === 'fight' ? count(up, 'en pie', 'en pie') + count(reserve, 'en reserva', 'en reserva') : count(reserve, 'de camino', 'de camino')}${lost ? count(lost, 'caído', 'caídos') : ''}</span>`));
    setText('order-pad', late || !some ? 'Orden' : next);
  }
  const list = named(goalList());
  if (list !== goalsShown) { goalsShown = list; $('goals').innerHTML = list; hintMoved = true; }
  // Decapitado, lo que hay que vencer es la cabeza.
  const chief = headOf(world) ?? world.foes.find((f) => KINDS[f.kind].boss && !f.illusion && isFighting(f));
  boss.hidden = !chief || world.phase !== 'fight';
  if (chief) {
    setSlot('boss-face', chief.kind, () => (FACED.has(chief.kind) ? pic(faceOf(chief.kind), 'face') : ''));
    setText('boss-name', KINDS[chief.kind].name);
    setBar(boss.querySelector('.bar')!, chief.hp / chief.maxHp);
  }
  measureHint();

  const playing = mode === 'play';
  const fallen = playing && world.phase === 'dead' && fallShown();
  if ($('fallen').hidden === fallen) {
    $('fallen').hidden = !fallen;
    if (fallen) {
      const burnt = world.ward?.hp === 0;
      const gates = world.level.id === 'shamar';
      setText('fallen-title', burnt ? (gates ? 'La puerta ha ardido' : 'El granero ha ardido') : 'Has caído');
      setText('fallen-text', burnt ? (gates ? 'Koth entra en Shamar antes que tú.' : 'Sin grano no hay invierno que aguante. Ni paga.') : lastBlow ? `Crom no ayuda a nadie. El último golpe: ${lastBlow.who ? `${lastBlow.who}, ` : ''}${HURTS[lastBlow.how].fell}.` : 'Crom no ayuda a nadie.');
      setText('fallen-tip', named(fallenTip()));
      setText('retry-word', burnt ? 'Intentarlo otra vez' : 'Levantarse');
      $('btn-retry').focus({ preventScroll: true });
    }
  }
  $('choice').hidden = !(playing && world.phase === 'choice' && !world.ending && world.phaseT > 40);
  if (playing && world.phase === 'end') finishRaid();
}

const LESSONS: Record<LessonId, string> = { move: 'moverse', light: 'ligero', heavy: 'pesado', block: 'bloquear', counter: 'contestar', dodge: 'esquivar', roll: 'voltereta', two: 'dos a la vez' };

let last = 0;
function frame(now: number): void {
  if (mode !== 'loading') readPad();
  const ms = last ? now - last : 0;
  last = now;
  desk?.tick(ms, place);
  if (mode !== 'loading' && mode !== 'intro') sound.update({ stage: campaign?.stage ?? 'ladron', world: inRaid() ? world : null });
  if (mode === 'map') view.drawMap(campaign!.stage);
  else if (mode === 'story') {
    for (let n = clock.advance(ms); n > 0; n--) step(world, NO_INPUT);
    if (storyMap) view.drawMap(storyMap); else if (painting) view.drawPicture(painting); else view.draw(world);
  }
  else if (mode === 'intro') film?.tick(ms);
  else if (mode !== 'loading') {
    if (mode !== 'paused' && !(byTurns && mode === 'play')) for (let n = clock.advance(ms); n > 0; n--) advance();
    // Quien vuelve con botín pendiente no viene de ninguna incursión: se queda el mapa detrás.
    if (mode === 'spoils' && world.phase !== 'end') view.drawMap(campaign!.stage);
    else { if (mode === 'play') view.pace.tick(ms); if (mode === 'title') view.drawPicture('portada'); else view.draw(world); }
    refreshHud();
    if (mode === 'play') turnPanel?.refresh();
  }
  requestAnimationFrame(frame);
}

/** Pide confirmar en el propio botón antes de borrar o abandonar algo. */
function confirmFirst(id: string, ask: string, act: () => void): void {
  const b = $(id);
  const label = b.textContent!;
  let armed = 0;
  b.addEventListener('click', () => {
    if (!campaign) { act(); return; }
    if (armed) { clearTimeout(armed); armed = 0; b.textContent = label; act(); return; }
    b.textContent = ask;
    armed = window.setTimeout(() => { armed = 0; b.textContent = label; }, 4000);
  });
}

function bind(): void {
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.isTrusted && !e.repeat) hold('keys');
    // Escribiendo una orden, las teclas son letras.
    if (e.target instanceof HTMLInputElement && e.target.type === 'text') return;
    if (film) {
      if (skips(e.code)) { e.preventDefault(); if (!e.repeat) film.skip(); }
      return;
    }
    // La tecla que saltó la intro sigue apretada: que no pase también la estampa.
    if (mode === 'story' && e.repeat && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); return; }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (story) story.skip();
      else if (pads.busy) pads.cancel();
      else if (!$('look').hidden) showLook(false);
      else if (!$('diary').hidden) showDiary(false);
      else if (!$('tune').hidden && e.code === 'Escape') togglePanel(false);
      else if (mode === 'play' && !over()) setMode('paused');
      else if (mode === 'paused') setMode('play');
      return;
    }
    // Quien ya sabe pelear se salta la clase.
    if (e.code === 'Enter' && !e.repeat && mode === 'play' && practising(world) && !byTurns && !(document.activeElement instanceof HTMLButtonElement)) { skipSchool(); return; }
    if (e.code === 'KeyT' && inRaid() && tinkering) { togglePanel(); return; }
    const on = document.activeElement;
    // Quien cae suele seguir machacando la esquiva: Espacio no levanta a nadie sin querer. Se levanta uno con Intro o pulsando el botón.
    if (world.phase === 'dead' && inRaid() && (e.code === 'Space' || (e.code === 'Enter' && e.repeat))) { e.preventDefault(); return; }
    // Con el foco en un botón o deslizador, las teclas son para él.
    if (on instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return;
    if (on instanceof HTMLInputElement && e.code.startsWith('Arrow')) return;
    if (mode === 'play' && controls.keyDown(e.code, e.repeat)) e.preventDefault();
  });
  addEventListener('keyup', (e) => {
    // Algunos navegadores pulsan el botón al soltar la tecla, no al apretarla.
    if (e.code === 'Space' && world.phase === 'dead' && inRaid()) e.preventDefault();
    controls.keyUp(e.code);
  });
  addEventListener('touchstart', useTouch, { passive: true });
  // Por turnos no hay prisa: el juego ya espera.
  const leave = (): void => { controls.releaseAll(); if (byTurns) return; if (mode === 'play' && !over()) setMode('paused'); };
  addEventListener('blur', leave);
  addEventListener('pagehide', keep);
  addEventListener('gamepaddisconnected', () => { if (padNames) { hold('keys'); leave(); } });
  // Un clic en cualquier botón suena, y despierta el sonido si el navegador lo había dormido.
  document.addEventListener('click', (e) => {
    if (!(e.target as HTMLElement).closest?.('button')) return;
    sound.unlock();
    if (!inRaid()) sound.click();
  }, true);
  document.addEventListener('click', () => film?.skip());
  document.addEventListener('visibilitychange', () => {
    // Con otra pestaña delante, la intro espera, y su música también.
    if (film) { film.held = document.hidden; sound.pause(document.hidden); }
    if (document.hidden) { leave(); keep(); }
  });

  $('btn-start').addEventListener('click', () => { sound.unlock(); if (campaign) toMap(); else birth(); });
  $('btn-intro').addEventListener('click', () => { sound.unlock(); roll(() => { toTitle(); $('btn-intro').focus({ preventScroll: true }); }); });
  confirmFirst('btn-new', 'Se borrará la partida. ¿Seguro?', () => { sound.unlock(); birth(); });
  for (const [id, start] of [['btn-war', veteranCampaign], ['btn-king', kingCampaign]] as const) {
    const skip = (): void => { sound.unlock(); begin(start()); };
    confirmFirst(id, 'Se borrará la partida. ¿Seguro?', skip);
  }
  if (import.meta.env.VITE_PRUEBA) {
    // Versión de prueba: del título, directo a cada jefe, o a los enemigos comunes de cada etapa.
    const whole = { ...LEVELS };
    const row = $('btn-start').parentElement!;
    const strip = (): HTMLElement => { const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;flex:0 0 100%'; return d; };
    const list = strip();
    const trials: readonly [string, LevelId, () => Campaign, Realm?][] = [
      ['El Capitán', 'callejon', newCampaign], ['El Tuerto', 'caravana', newCampaign], ['Sacerdote de Set', 'mazmorras', newCampaign], ['Yara', 'torre', newCampaign],
      ['Brenna', 'aldea', veteranCampaign], ['Caballero de bronce', 'puente', veteranCampaign, 'corona'], ['Murtagh', 'puente', veteranCampaign, 'clanes'],
      ['El simio', 'foso', veteranCampaign], ['Ulmar', 'fortaleza', veteranCampaign],
      ['Ascalante', 'alcoba', kingCampaign], ['Strabonus', 'shamar', kingCampaign], ['Tsotha-lanti', 'shamu', kingCampaign], ['Arpello', 'trono', kingCampaign],
    ];
    for (const [name, id, make, foe] of trials) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
      b.addEventListener('click', () => {
        sound.unlock();
        campaign = { ...make(), halfway: { id, at: LEVELS[id].encounters.length - 1 } };
        Object.assign(LEVELS, whole, { [id]: bossOnly(whole[id]) });
        // En el puente espera quien peor te quiera.
        if (foe) campaign.standing[foe].favor = -9;
        enter(id);
      });
      list.append(b);
    }
    const raids = strip();
    // Donde hay `at`, desde esa pelea: en la primera del callejón se aprende y nadie saca trucos.
    const commons: readonly [string, LevelId, () => Campaign, number?, Realm?][] = [
      ['Callejón', 'callejon', newCampaign, 1], ['Caravana', 'caravana', newCampaign], ['Mazmorras', 'mazmorras', newCampaign], ['Torre', 'torre', newCampaign],
      ['Aldea', 'aldea', veteranCampaign], ['Puente, cimmerios', 'puente', veteranCampaign, 0, 'clanes'], ['Puente, Aquilonia', 'puente', veteranCampaign, 0, 'corona'], ['Foso', 'foso', veteranCampaign],
      ['Alcoba', 'alcoba', kingCampaign], ['Shamar', 'shamar', kingCampaign], ['Shamu', 'shamu', kingCampaign], ['Trono', 'trono', kingCampaign],
    ];
    for (const [name, id, make, at, foe] of commons) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
      b.addEventListener('click', () => {
        sound.unlock();
        campaign = { ...make(), halfway: at ? { id, at } : null };
        if (foe) campaign.standing[foe].favor = -9;
        Object.assign(LEVELS, whole);
        enter(id);
      });
      raids.append(b);
    }
    // El reflejo de las hojas, a prueba: comparado con el juego en la sala, o puesto en estas peleas. El movimiento viejo sigue para comparar.
    viewOpts.gleam = true;
    const moves = strip();
    const room = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Sala de movimiento' });
    room.addEventListener('click', () => { void import('./ui/lab').then(({ openLab }) => { document.activeElement instanceof HTMLElement && document.activeElement.blur(); openLab(document.body, viewOpts, () => room.focus({ preventScroll: true })); }); });
    const style = Object.assign(document.createElement('button'), { type: 'button' });
    const say = (): void => { style.textContent = `En las peleas, el movimiento: ${viewOpts.motion === 'antes' ? 'el viejo' : 'el del juego'}`; sound.paced(viewOpts.motion === 'antes' ? paceOf : treadLong); };
    style.addEventListener('click', () => { view.setMotion(viewOpts.motion === 'antes' ? 'ahora' : 'antes'); say(); });
    say();
    const shine = Object.assign(document.createElement('button'), { type: 'button' });
    const tell = (): void => { shine.textContent = `En las peleas, las hojas: ${viewOpts.gleam ? 'con reflejo' : 'sin reflejo'}`; };
    shine.addEventListener('click', () => { view.setGleam(!viewOpts.gleam); tell(); });
    tell();
    moves.append(room, shine, style);
    row.prepend(moves, raids, list);
  }
  $('btn-resume').addEventListener('click', () => { sound.unlock(); setMode('play'); });
  $('btn-tips').addEventListener('click', () => showTips());
  $('btn-look').addEventListener('click', () => showLook(true));
  $('btn-look2').addEventListener('click', () => showLook(true));
  $('btn-look-ok').addEventListener('click', () => showLook(false));
  const mute = (m: boolean): void => { sound.unlock(); sound.setMuted(m); $('btn-sound').setAttribute('aria-pressed', String(!m)); paintSound(); };
  const paintSound = buildVolume($('look-sound'), sound.volume, { mute, level: (c, k) => { sound.unlock(); sound.setLevel(c, k); }, done: (c) => sound.sample(c) });
  $('btn-sound').setAttribute('aria-pressed', String(!sound.muted));
  buildRigor([$('title-rigor'), $('look-rigor')], () => rigor, (id) => {
    if (id === rigor) return;
    rigor = id;
    saveRigor(id);
    applyRigor(tuning, plain, id);
    desk?.note('dificultad', RIGORS[id].name);
  });
  const paint = buildScreen($('look-options'), viewOpts.screen, fillScreen);
  fillScreen();
  guardZoom($<HTMLMetaElement>('viewport'), $<HTMLButtonElement>('btn-unzoom'));
  const full = $('btn-full');
  full.addEventListener('click', () => {
    full.blur();
    if (document.fullscreenEnabled) { void (document.fullscreenElement ? document.exitFullscreen() : goFull()).catch(() => { /* el navegador no quiso: se sigue igual */ }); return; }
    // Donde no se pueden quitar las barras del navegador, al menos se llena lo que hay.
    viewOpts.screen.fill = !viewOpts.screen.fill;
    saveScreen(viewOpts.screen);
    fillScreen();
    paint();
  });
  document.addEventListener('fullscreenchange', fillScreen);
  $('btn-skip').addEventListener('click', () => { $('btn-skip').blur(); skipSchool(); turnPanel?.refresh(); });
  $('btn-skip2').addEventListener('click', () => { setMode('play'); skipSchool(); });
  confirmFirst('btn-flee', 'Pierdes el botín. ¿Huir?', leaveRaid);
  $('btn-giveup').addEventListener('click', leaveRaid);
  $('btn-retry').addEventListener('click', () => {
    retry(world);
    desk?.note('sigue', fightName());
    view.reset();
    controls.releaseAll();
    $('btn-retry').blur();
    turnPanel?.focus();
    if (world.phase === 'prowl') sneakTold = false; else if (!world.lesson) say(hintFor(world.level.id, world.encounter, touching));
  });
  $('btn-pause').addEventListener('click', () => { if (!over()) setMode(mode === 'paused' ? 'play' : 'paused'); });
  $('btn-tune').addEventListener('click', () => { togglePanel(); $('btn-tune').blur(); });
  $('btn-sound').addEventListener('click', () => {
    mute(!sound.muted);
    $('btn-sound').blur();
  });
  $('btn-kill').addEventListener('click', () => { $('btn-kill').blur(); if (turnPanel) turnPanel.play(KILL); else controls.touchDown('grab'); });
  $('btn-spare').addEventListener('click', () => {
    $('btn-spare').blur();
    if (turnPanel) { turnPanel.play(SPARE); return; }
    controls.touchDown('block');
    setTimeout(() => controls.touchUp('block'), 120);
  });
  bindTouch($('touch'), controls);
  buildPanel($('tune'), tuning, () => togglePanel(false));
  map = new MapScreen($('nodes'), $('panel'), { enter, grow, ending: finale, change: (c) => { if (c.gold !== campaign!.gold) desk?.note('compra', `el oro pasa de ${campaign!.gold} a ${c.gold}`); store(c); sound.coins(); } });
}

function boot(): void {
  tan(document.documentElement);
  view = new View($<HTMLCanvasElement>('screen'), viewOpts);
  cinema = new Cinema($<HTMLCanvasElement>('screen'));
  view.load('callejon');
  view.onLightning = () => { if (inRaid()) sound.thunder(); };
  const fit = (): void => {
    view.resize($('stage').clientWidth);
    const canvas = $('screen').getBoundingClientRect();
    viewOpts.crop = Math.max(0, $('stage').getBoundingClientRect().top - canvas.top) * VIEW_W / canvas.width;
    hintMoved = true;
  };
  new ResizeObserver(fit).observe($('stage'));
  fit();
  bind();
  if (matchMedia('(pointer: coarse)').matches) useTouch();
  const start = $<HTMLButtonElement>('btn-start');
  start.disabled = false;
  if (TRIAL !== null) desk = new Desk($('beta'), $('diary'), showDiary, () => [touching ? 'táctil' : 'teclado', `dificultad: ${RIGORS[rigor].name}`, ...variants.length ? [`con cambios: ${variants.join(', ')}`] : []].join('; '));
  dressTitle();
  readyFilm();
  requestAnimationFrame(frame);
}

if (byTurns) {
  const turns = new Turns(() => world, controls, advance, () => (hintLeft > 0 ? $('hint').textContent! : ''));
  const play = (orders: string, options?: object): ReturnType<Turns['act']> => {
    if (mode !== 'play') throw new Error(`Solo se juega por turnos dentro de una incursión. Estás en: ${mode}`);
    const turn = turns.act(orders, options);
    // Con el jefe de rodillas, un respiro para que salga la pregunta.
    while (world.phase === 'choice' && !world.ending && world.phaseT <= 45) advance();
    // Decidido el destino del jefe, no queda nada que mandar: la escena termina sola.
    for (let i = 0; i < 400 && world.ending && world.phase === 'choice'; i++) advance();
    return turn;
  };
  document.body.classList.add('by-turns');
  turnPanel = new TurnPanel($('turns'), { world: () => world, look: () => turns.look(), play });
  Object.assign(window, { turnos: { mirar: () => (mode === 'play' ? turns.look() : `Estás en: ${mode}`), jugar: play } });
}

if (import.meta.env.DEV) {
  Object.assign(window, { juego: { get world() { return world; }, get view() { return view; }, get film() { return film; }, get campaign() { return campaign; }, set campaign(c) { campaign = c; toMap(); }, enter } });
}

// Deja que se vea el título antes de pintar el escenario, que tarda un instante.
requestAnimationFrame(() => setTimeout(() => void loadArt().then(boot), 30));
