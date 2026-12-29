import { createFighter, isGone } from '../sim/fighter';
import { LEVELS } from '../sim/levels';
import { DEFAULT_TUNING } from '../sim/tuning';
import type { Fighter, Input, Kind, World } from '../sim/types';
import { createWorld, NO_INPUT, step } from '../sim/world';

/** Lo que se repite en la sala de movimiento: qué se pulsa, cuándo y contra quién. */
export interface LabScene {
  id: string; name: string;
  /** Qué mirar. */
  watch: string;
  frames: number;
  keys: readonly (readonly [from: number, to: number, keys: Partial<Input>])[];
  z?: number;
  /** Con quién se practica, a qué distancia, y en qué fotograma ataca. `weak`: le queda un golpe; `struck`: tumba de un golpe; `walks`: viene andando. */
  foe?: { dx: number; strikes?: number; kind?: Kind; weak?: true; walks?: true };
  /** Con escudo, y con el grito cargado. */
  king?: true;
  /** El golpe que recibe el héroe lo tumba. */
  fells?: true;
  /** Está herido. */
  hurt?: true;
}

/** Lo que está por decidir: el resto de golpes del héroe y los soldados. Lo de la ronda anterior ya ganó. */
export const LAB_SCENES: readonly LabScene[] = [
  { id: 'salto', name: 'Golpe en salto', watch: 'Cómo coge impulso, el cuerpo en el aire y la caída con todo el peso.', frames: 150, foe: { dx: 260 }, keys: [[10, 30, { x: 1 }], [20, 21, { x: 1, dodge: true }], [28, 34, { x: 1, heavy: true }]] },
  { id: 'escudo', name: 'Golpe de escudo', watch: 'El hombro que empuja detrás del escudo, y el paso.', frames: 120, king: true, foe: { dx: 92 }, keys: [[8, 26, { block: true }], [22, 24, { block: true, light: true }]] },
  { id: 'molinete', name: 'Molinete', watch: 'Cómo se enrosca, los pies durante la vuelta y cómo se frena.', frames: 140, king: true, foe: { dx: 100 }, keys: [[8, 26, { block: true }], [22, 24, { block: true, heavy: true }]] },
  { id: 'grito', name: 'Grito de guerra', watch: 'Cómo coge aire y cómo lo suelta.', frames: 140, king: true, foe: { dx: 240 }, keys: [[14, 16, { cry: true }]] },
  { id: 'remate', name: 'Agarrar y rematar', watch: 'La mano que lo busca, la estocada y cómo saca la hoja.', frames: 170, foe: { dx: 66, weak: true }, keys: [[12, 14, { grab: true }], [40, 42, { heavy: true }]] },
  { id: 'caer', name: 'Caer y levantarse', watch: 'La caída, el rebote en el suelo y cómo se pone en pie.', frames: 170, fells: true, foe: { dx: 92, strikes: 6 }, keys: [] },
  { id: 'beber', name: 'Beber', watch: 'La mano al odre, el trago y cómo vuelve a la guardia.', frames: 110, hurt: true, keys: [[14, 16, { drink: true }]] },
  { id: 'guardia', name: 'El guardia ataca', watch: 'Mira al guardia: cómo anda, cómo avisa del tajo y cómo lo da.', frames: 190, foe: { dx: 230, walks: true, strikes: 8 }, keys: [[20, 150, { block: true }]] },
  { id: 'lancero', name: 'El lancero ataca', watch: 'Mira al lancero: el paso, la lanza que recoge y la estocada.', frames: 190, foe: { dx: 260, kind: 'soldier', walks: true, strikes: 8 }, keys: [[20, 150, { block: true }]] },
  { id: 'mercenario', name: 'El mercenario ataca', watch: 'Mira al mercenario: que no parezca un guardia con otra ropa.', frames: 190, foe: { dx: 230, kind: 'merc', walks: true, strikes: 8 }, keys: [[20, 150, { block: true }]] },
  { id: 'tumbar', name: 'Tumbar a un guardia', watch: 'Mira al guardia: cómo encaja el tajo, cómo cae y cómo se levanta.', frames: 210, foe: { dx: 100 }, keys: [[12, 14, { light: true }], [70, 72, { heavy: true }]] },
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
      if (scene && strikes === this.frame) f.cooldown = 0;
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
