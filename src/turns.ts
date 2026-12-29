import { comingAt } from './render/crowd';
import type { Controls } from './input';
import { headOf } from './sim/severed';
import { isFighting, isGone, timing } from './sim/fighter';
import { ATTACKS, ITEMS, KINDS, RULES, WEAPONS } from './sim/tuning';
import type { Fighter, Hazard, SpotKind, World } from './sim/types';
import { canFinish, grabTarget, heldFoe } from './sim/world';
import { inShade, isLocked, isReady } from './sim/chores';
import { tips } from './sim/river';
import { choreWord, hitchWord } from './render/chores';
import { linesOf, wallWord } from './ui/goals';
import { hasKeys, marked } from './sim/goals';

/**
 * Modo por turnos: el juego espera a que le digan qué hacer. Sirve para que juegue quien no llega a tiempo, como una IA.
 * Se abre con `?turnos` y deja `window.turnos` a mano. Cuenta solo lo que se ve en pantalla. Ver docs/jugar-por-turnos.md.
 */

const KEYS: Record<string, string> = {
  izquierda: 'KeyA', derecha: 'KeyD', arriba: 'KeyW', abajo: 'KeyS', bloquear: 'KeyL',
  golpe: 'KeyJ', pesado: 'KeyK', esquivar: 'Space', agarrar: 'KeyI', beber: 'KeyQ', bolsa: 'KeyE', orden: 'KeyO', grito: 'KeyF',
};
/** Lo que tarda una persona en darse cuenta de algo, en fotogramas. */
const REFLEXES = 14;
/** El brillo del arma sale este rato antes del golpe: lo pinta `View`. */
const GLINT = RULES.glint;
const HAZARDS: Record<Hazard['kind'], string> = { serpent: 'serpientes en el suelo', fire: 'fuego en el suelo', arrows: 'círculo de flechas', quake: 'el suelo se agrieta', lotus: 'nube de loto', blaze: 'antorcha: el suelo arde ahí' };

export interface Warning {
  /** `amaga`: levanta el arma. `brilla`: el arma ya brilla. `vuela`: viene un proyectil. `suelo`: el suelo avisa. */
  kind: 'amaga' | 'brilla' | 'vuela' | 'suelo';
  id: number;
  /** Brillo rojo: tumba y no conviene pararlo. */
  red?: boolean;
  dx: number;
  dz: number;
}

/** Lo que devuelve un turno. */
export interface Turn { frames: number; why: string[]; warnings: Warning[]; state: string }

export interface TurnOptions {
  /** Fotogramas que se tarda en ver venir algo. */
  reflexes?: number;
  /** `false`: no se corta aunque haya avisos. */
  alert?: boolean;
}

const GLINTS: Record<SpotKind | 'loot', string> = { loot: 'brilla algo que registrar', cell: 'celda con alguien dentro', gear: 'puerta tras la que guardan tus cosas', fire: 'fuego verde encendido', heart: 'el Corazón del Elefante, en su mesa',
  engine: 'catapulta cargada', stair: 'escalera a la muralla', bar: 'puerta sin atrancar', armour: 'tu armadura', grave: 'fosa abierta: salen muertos', loyal: 'puerta con guardias tuyos encerrados', mirror: 'un escudo tapado con un paño' };

/** Traduce «derecha golpe» o «ir:3» a teclas pulsadas. */
export function keysFor(w: World, words: readonly string[]): string[] {
  const keys: string[] = [];
  for (const word of words) {
    const [verb, id] = word.split(':') as [string, string | undefined];
    if (verb !== 'ir' && verb !== 'huir') {
      const key = KEYS[verb];
      if (!key) throw new Error(`No entiendo «${word}». Valen: ${Object.keys(KEYS).join(', ')}, ir:N, huir:N, esperar`);
      keys.push(key);
      continue;
    }
    const f = w.foes.find((o) => o.id === Number(id));
    if (!f || f.hidden || isGone(f)) continue;
    const dx = f.x - w.hero.x;
    const dz = f.z - w.hero.z;
    const right = verb === 'ir' ? dx > 0 : dx <= 0;
    const near = verb === 'ir' && Math.abs(dx) < 78 * WEAPONS[w.weapon].reach;
    if (!near) keys.push(right ? 'KeyD' : 'KeyA');
    // Ya encima, basta con quedar mirándolo.
    else if (Math.sign(dx) !== w.hero.facing) keys.push(dx > 0 ? 'KeyD' : 'KeyA');
    if (verb === 'ir' && Math.abs(dz) > 8) keys.push(dz > 0 ? 'KeyS' : 'KeyW');
  }
  return keys;
}

const STATES: Partial<Record<Fighter['state'], string>> = {
  attack: 'ataca', block: 'en guardia', stagger: 'aturdido', down: 'en el suelo', surrender: 'se rinde', kneel: 'de rodillas', held: 'agarrado', dodge: 'rueda',
};

/** Lo que se ve en la pantalla, en palabras. Las copias y lo escondido no se delatan. */
export function describe(w: World): string {
  const h = w.hero;
  const lines = [`[${w.level.name}] tramo ${Math.min(w.encounter + 1, w.level.encounters.length)}/${w.level.encounters.length}, ${w.phase}`
    + ` | Vida ${Math.ceil(h.hp)}/${h.maxHp}, aliento ${Math.round(h.stamina)}${h.exhausted ? ' (agotado)' : ''}, vino ${w.wine}`
    + ` | ${WEAPONS[w.weapon].name}${Number.isFinite(w.uses) ? ` (${w.uses})` : ''}${w.bag.length ? ` | Bolsa: ${w.bag.map((i) => ITEMS[i].name).join(', ')}` : ''}`
    + ` | ${h.state}, miras a la ${h.facing > 0 ? 'derecha' : 'izquierda'}, profundidad ${Math.round(h.z)}/110`];
  for (const g of linesOf(w)) lines.push(`  objetivo${g.main ? '' : ' secundario'}: ${g.text}${g.state === 'open' ? '' : g.state === 'done' ? ' (cumplido)' : ' (perdido)'}`);
  if (wallWord(w)) lines.push(`  ${wallWord(w)}`);
  for (const [a, b] of w.level.gaps ?? []) if (b > w.camX && a < w.camX + 960) lines.push(`  boquete en el pretil: de dx ${Math.round(a - h.x)} a ${Math.round(b - h.x)}, al fondo (profundidad hasta ${RULES.gapDepth})`);
  for (const s of w.spots) if ((isReady(w, s) || isLocked(w, s) && !marked(w, s.id)) && s.x > w.camX && s.x < w.camX + 960) lines.push(`  ${GLINTS[s.kind ?? 'loot']}${isLocked(w, s) ? ' (cerrada, sin llaves no se abre)' : ''}: dx ${Math.round(s.x - h.x)}, dz ${Math.round(s.z - h.z)}`);
  for (const f of [...w.foes, ...w.allies]) {
    const off = f.x - w.camX;
    if (isGone(f) || f.hidden || off < -60 || off > 1020) continue;
    // La vida del jefe va en su barra; la de los demás, sobre su cabeza un rato después de cada golpe.
    const seen = !KINDS[f.kind].boss && f.sinceHit < 150;
    const notes = [
      f.ally ? 'de los tuyos' : '', f.bearer ? 'lleva el estandarte' : '', f.runs ? (w.ward ? 'corre con la antorcha' : f.aware ? 'corre a dar el aviso' : '') : '', f.calls ? 'lleva el cuerno' : '', f.captive ? 'pelea a la fuerza' : '', f.keys && !hasKeys(w) ? 'lleva las llaves' : '', tips(w, f) ? 'al borde del río' : '', f.dozes && !f.aware ? 'dormido' : '', f.aware ? '' : `no te ha visto (ojo ${Math.round(f.suspicion * 100)} %), mira a la ${f.facing > 0 ? 'derecha' : 'izquierda'}`,
      f.illusion ? 'sin sombra en el suelo' : '', f.bare > 0 ? 'vendido' : f.combo?.shout ? `grita «${f.combo.shout}»` : '', seen ? `vida ${Math.round(100 * f.hp / f.maxHp)} %` : '', f.shield > 0 ? 'con escudo' : '', STATES[f.state] ?? '',
      comingAt(f) && f.state !== 'attack' ? 'va a por ti' : '', f.mood === 'flee' ? 'huye' : f.mood === 'doubt' ? 'duda' : '', f.lift > RULES.overhead ? 'en lo alto' : '', !f.ally && f.sinceHit < 150 && isFighting(f) && canFinish(w, f) ? 'rematable' : '',
    ].filter(Boolean);
    lines.push(`  ${f.id} ${KINDS[f.kind].name}: dx ${Math.round(f.x - h.x)}, dz ${Math.round(f.z - h.z)}${notes.length ? ` (${notes.join(', ')})` : ''}`);
  }
  const chief = headOf(w) ?? w.foes.find((f) => KINDS[f.kind].boss && !f.illusion && isFighting(f));
  if (chief && w.phase === 'fight') lines.push(`  barra del jefe, ${KINDS[chief.kind].name}: ${Math.round(100 * chief.hp / chief.maxHp)} %`);
  for (const s of w.shots) if (!s.ally && !s.mine) lines.push(`  ${s.kind === 'axe' ? 'hacha' : s.owner !== undefined ? 'orbe de corazón dorado' : 'proyectil'}: dx ${Math.round(s.x - h.x)}, dz ${Math.round(s.z - h.z)}, va a la ${s.vx > 0 ? 'derecha' : 'izquierda'}`);
  for (const z of w.hazards) if (!z.mine && z.t > 0) lines.push(`  ${HAZARDS[z.kind]}: dx ${Math.round(z.x - h.x)}, dz ${Math.round(z.z - h.z)}`);
  for (const d of w.drops) lines.push(`  en el suelo: ${ITEMS[d.item].name}, dx ${Math.round(d.x - h.x)}, dz ${Math.round(d.z - h.z)}`);
  const held = heldFoe(w);
  const at = grabTarget(w);
  if (held) lines.push(`  tienes agarrado a ${held.id}: agarrar ${tips(w, held) ? 'lo tira al río' : canFinish(w, held) ? 'remata' : 'lanza'}`);
  else if (at && !choreWord(w)) lines.push(`  puedes agarrar a ${at.id}${at.aware ? '' : ' y robarle'}`);
  if (w.phase === 'prowl' && inShade(w)) lines.push('  estás en la sombra: agachado no te ven');
  if (choreWord(w)) lines.push(`  con agarrar: ${choreWord(w).toLowerCase()}`);
  else if (hitchWord(w)) lines.push(`  cerca: ${hitchWord(w).toLowerCase()}`);
  return lines.join('\n');
}

export class Turns {
  private readonly told = new Map<string, number>();

  constructor(private readonly world: () => World, private readonly controls: Controls, private readonly advance: () => void, private readonly hint: () => string) {}

  look(): string { return describe(this.world()) + (this.hint() ? `\n  consejo: ${this.hint()}` : ''); }

  /**
   * Juega una o varias órdenes seguidas: «ir:3 40, golpe 28, golpe 28, esquivar izquierda 24».
   * Cada una lleva lo que se pulsa y cuántos fotogramas dura (60 son un segundo). Se corta en cuanto pasa algo que pide decidir.
   */
  act(orders: string, { reflexes = REFLEXES, alert = true }: TurnOptions = {}): Turn {
    const why: string[] = [];
    const warnings: Warning[] = [];
    let frames = 0;
    for (const order of orders.split(',')) {
      const words = order.trim().split(/\s+/).filter(Boolean);
      const last = Number(words.at(-1));
      const length = Number.isFinite(last) && words.length ? Math.min(600, Math.max(1, Number(words.pop()))) : 30;
      const what = words.filter((q) => q !== 'esperar');
      let before: string[] = [];
      this.controls.releaseAll();
      for (let i = 0; i < length && !why.length; i++) {
        const w = this.world();
        const keys = keysFor(w, what);
        for (const k of before) if (!keys.includes(k)) this.controls.keyUp(k);
        for (const k of keys) this.controls.keyDown(k);
        before = keys;
        const [hp, phase, wave] = [w.hero.hp, w.phase, w.encounter];
        this.advance();
        frames++;
        if (alert) warnings.push(...this.watch(w, reflexes));
        if (w.hero.hp < hp - 0.5) why.push(`te quitan ${Math.round(hp - w.hero.hp)} de vida`);
        if (w.phase !== phase || w.encounter !== wave) why.push(`ahora: ${w.phase}`);
        for (const e of w.events) if (e.type === 'found' || e.type === 'full' || e.type === 'weaponBreak' || e.type === 'alarm' || e.type === 'robbed' || e.type === 'took') why.push(e.type);
        for (const q of warnings) why.push(`${q.kind} ${q.id}${q.red ? ' en rojo' : ''}`);
      }
      if (why.length) break;
    }
    this.controls.releaseAll();
    return { frames, why, warnings, state: this.look() };
  }

  /** Lo que haría reaccionar a quien mira la pantalla, con su retraso. Cada cosa avisa una vez. */
  private watch(w: World, reflexes: number): Warning[] {
    const h = w.hero;
    const out: Warning[] = [];
    const tell = (key: string, q: Warning): void => { if (!this.told.has(key)) { this.told.set(key, w.frame); out.push(q); } };
    const from = (o: { x: number; z: number }): { dx: number; dz: number } => ({ dx: Math.round(o.x - h.x), dz: Math.round(o.z - h.z) });
    for (const f of w.foes) {
      if (f.state !== 'attack' || !f.attack || f.hidden) { this.told.delete(`a${f.id}`); this.told.delete(`b${f.id}`); continue; }
      const { windup } = timing(w, f, f.attack);
      const a = ATTACKS[f.attack];
      if (Math.abs(f.x - h.x) > a.reach + 90 || f.t >= windup) continue;
      if (f.t >= reflexes) tell(`a${f.id}`, { kind: 'amaga', id: f.id, ...from(f) });
      if (windup - f.t <= GLINT - reflexes || (f.t >= reflexes && windup - f.t <= 1)) tell(`b${f.id}`, { kind: 'brilla', id: f.id, red: a.topples, ...from(f) });
    }
    for (const s of w.shots) if (!s.ally && Math.abs(s.z - h.z) < 40 && (h.x - s.x) * s.vx > 0 && Math.abs(s.x - h.x) < 260) tell(`s${s.id}`, { kind: 'vuela', id: s.id, red: s.kind === 'bolt', ...from(s) });
    for (const z of w.hazards) if (!z.mine && z.t >= reflexes && z.t < RULES.hazardWarn && Math.abs(z.x - h.x) < 75 && Math.abs(z.z - h.z) < 45) tell(`z${z.id}`, { kind: 'suelo', id: z.id, ...from(z) });
    return out;
  }
}
