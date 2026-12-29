import { createFighter, isGone, startAttack } from '../sim/fighter';
import { LEVELS } from '../sim/levels';
import { DEFAULT_TUNING } from '../sim/tuning';
import type { AttackId, Fighter, Input, Kind, World } from '../sim/types';
import { createWorld, NO_INPUT, step } from '../sim/world';

/** Lo que se repite en la sala de movimiento: qué se pulsa, cuándo y contra quién. */
export interface LabScene {
  id: string; name: string;
  /** Qué mirar. */
  watch: string;
  frames: number;
  keys: readonly (readonly [from: number, to: number, keys: Partial<Input>])[];
  z?: number;
  /** Con quién se practica, a qué distancia, y en qué fotograma ataca. `weak`: le queda un golpe; `walks`: viene andando; `blow`: con qué, si no es lo que elija. */
  foe?: { dx: number; strikes?: number; kind?: Kind; weak?: true; walks?: true; blow?: AttackId };
  /** Con escudo, y con el grito cargado. */
  king?: true;
  /** El golpe que recibe el héroe lo tumba. */
  fells?: true;
  /** Está herido. */
  hurt?: true;
}

/** Lo que está por decidir: los demás enemigos de dos piernas. Lo de las rondas anteriores ya ganó. */
const GUARD = [[20, 150, { block: true }]] as const;
export const LAB_SCENES: readonly LabScene[] = [
  { id: 'bandido', name: 'El bandido', watch: 'Mira al bandido: cómo se acerca agachado, de dónde saca el puñal y cómo se retira.', frames: 180, foe: { dx: 230, kind: 'bandit', walks: true, strikes: 8 }, keys: GUARD },
  { id: 'cultista', name: 'El cultista', watch: 'Mira al cultista: la cuchillada de arriba abajo.', frames: 190, foe: { dx: 230, kind: 'cultist', walks: true, strikes: 8 }, keys: GUARD },
  { id: 'bruto', name: 'El bruto', watch: 'Mira al bruto: el peso al andar, la maza que sube y el golpe que se lo lleva detrás.', frames: 230, foe: { dx: 230, kind: 'brute', walks: true, strikes: 8 }, keys: [[20, 190, { block: true }]] },
  { id: 'clan', name: 'El guerrero del norte', watch: 'Mira al guerrero: el hacha con las dos manos y cómo la recoge.', frames: 200, foe: { dx: 230, kind: 'clansman', walks: true, strikes: 8 }, keys: GUARD },
  { id: 'muerto', name: 'El muerto viviente', watch: 'Mira al muerto: la pierna que arrastra y el zarpazo.', frames: 250, foe: { dx: 200, kind: 'undead', walks: true, strikes: 8 }, keys: [[20, 200, { block: true }]] },
  { id: 'arquero', name: 'El arquero', watch: 'Mira al arquero: cómo tensa, aguanta y suelta.', frames: 150, foe: { dx: 330, kind: 'archer', strikes: 14, blow: 'shoot' }, keys: [[20, 120, { block: true }]] },
  { id: 'conjuro', name: 'El conjuro', watch: 'Mira al hechicero: de dónde saca el conjuro y cómo lo lanza.', frames: 170, foe: { dx: 330, kind: 'sorcerer', strikes: 14, blow: 'bolt' }, keys: GUARD },
  { id: 'capitan', name: 'El capitán', watch: 'Mira al capitán: cómo arma el tajo y cómo vuelve a ponerse en guardia.', frames: 150, foe: { dx: 105, kind: 'captain', strikes: 14, blow: 'cut' }, keys: [[14, 110, { block: true }]] },
  { id: 'hachas', name: 'El golpe a dos manos', watch: 'Mira al del hacha: el cuerpo que se dobla hacia atrás y todo lo que baja con ella.', frames: 190, foe: { dx: 150, kind: 'chief', strikes: 14, blow: 'execute' }, keys: [] },
  { id: 'carga', name: 'La carga', watch: 'Mira al general: cómo se agacha, los pies mientras corre y cómo se frena.', frames: 200, foe: { dx: 330, kind: 'general', strikes: 14, blow: 'charge' }, keys: [] },
  { id: 'simio', name: 'El simio', watch: 'Mira al simio: los puños arriba y el golpe contra el suelo.', frames: 210, foe: { dx: 230, kind: 'ape', strikes: 14, blow: 'pound' }, keys: [] },
  { id: 'tumbar', name: 'Tumbar a un guerrero', watch: 'Mira al del norte: cómo encaja el tajo, cómo cae y cómo se levanta.', frames: 230, foe: { dx: 100, kind: 'clansman' }, keys: [[12, 14, { light: true }], [70, 72, { heavy: true }]] },
];

const HOME = LEVELS.callejon.encounters[0]!.x;

/** Un trozo de callejón con el héroe y, si hace falta, un guardia de prácticas que ni cae ni se cansa. */
export class LabStage {
  world!: World;
  frame = 0;
  private foe: Fighter | null = null;

  /** Sin escena, a mando: con un guardia que pelea de verdad. */
  constructor(readonly scene: LabScene | null) { this.reset(); }

  reset(): void {
    const w = createWorld(7, { ...DEFAULT_TUNING, ...(this.scene && { tricks: 0 }) });
    w.camX = w.lockX = w.arena = HOME - 400;
    w.hero.x = HOME;
    w.hero.z = this.scene?.z ?? 50;
    w.foes = [];
    // A mando se puede hacer de todo.
    if (!this.scene || this.scene.king) w.setup = { ...w.setup, veteran: true, king: true };
    this.foe = null;
    this.world = w;
    this.frame = 0;
    const foe: LabScene['foe'] = this.scene ? this.scene.foe : { dx: 190 };
    if (foe) {
      const f = createFighter(w.nextId++, foe.kind ?? 'guard', HOME + foe.dx, w.hero.z, 0);
      f.aware = true;
      w.foes.push(f);
      this.foe = f;
    }
    w.phase = foe ? 'fight' : 'walk';
  }

  /** Avanza un fotograma. Devuelve si la escena ha vuelto a empezar. */
  step(input: Input): boolean {
    const { scene } = this;
    let again = false;
    if (scene && this.frame >= scene.frames) { this.reset(); again = true; }
    const w = this.world;
    const f = this.foe;
    const held = scene ? { ...NO_INPUT, ...Object.assign({}, ...scene.keys.filter(([a, b]) => this.frame >= a && this.frame < b).map(([, , k]) => k)) as Partial<Input> } : input;
    if (f) {
      if (!isGone(f)) Object.assign(f, { hp: scene?.foe?.weak ? f.maxHp * 0.1 : f.maxHp, morale: 999 });
      if (scene?.fells && f.attack === 'slash') f.attack = 'execute';
      // El de prácticas solo ataca cuando le toca, y mientras tanto no se mueve del sitio.
      const strikes = scene?.foe?.strikes;
      if (scene && strikes === this.frame) { if (scene.foe!.blow) startAttack(w, f, scene.foe!.blow); else f.cooldown = 0; }
      else if (scene && f.state !== 'attack' && (strikes === undefined || this.frame < strikes || this.frame > strikes + 12)) f.cooldown = 999;
    }
    const at = f && f.state !== 'stagger' && f.state !== 'down' && f.state !== 'held' && scene && !scene.foe?.walks ? f.x : null;
    if (w.setup.king) w.fury = 100;
    step(w, held);
    if (f && at !== null && f.state !== 'attack' && f.state !== 'stagger') {
      f.x = at;
      // Sujeto en su sitio, no anda en el aire.
      if (f.state === 'walk') { f.state = 'idle'; f.walked = 0; }
    }
    // Entero no bebería.
    w.hero.hp = w.hero.maxHp * (scene?.hurt ? 0.6 : 1);
    // En la calle vacía no sale nadie: aquí se viene a mirar.
    if (!f) w.foes = [];
    this.frame++;
    return again;
  }
}

/** Las dos versiones, cada una en un lado al azar, para no saber cuál es cuál. */
export const shuffled = (rnd: () => number = Math.random): boolean[] => LAB_SCENES.map(() => rnd() < 0.5);

export type Vote = 'A' | 'B' | 'igual';
/** Cuántas veces ha gustado más la nueva, la de antes o ninguna. `swapped`: la nueva era la A. */
export function tally(votes: readonly (Vote | null)[], swapped: readonly boolean[]): { nuevo: number; antes: number; igual: number } {
  const out = { nuevo: 0, antes: 0, igual: 0 };
  votes.forEach((v, i) => { if (v === 'igual') out.igual++; else if (v) out[(v === 'A') === swapped[i] ? 'nuevo' : 'antes']++; });
  return out;
}
