import { createFighter } from '../sim/fighter';
import { LEVELS } from '../sim/levels';
import { DEFAULT_TUNING } from '../sim/tuning';
import type { Fighter, Input, World } from '../sim/types';
import { createWorld, NO_INPUT, step } from '../sim/world';

/** Lo que se repite en la sala de movimiento: qué se pulsa, cuándo y contra quién. */
export interface LabScene {
  id: string; name: string;
  /** Qué mirar. */
  watch: string;
  frames: number;
  keys: readonly (readonly [from: number, to: number, keys: Partial<Input>])[];
  z?: number;
  /** Con quién se practica, a qué distancia, y en qué fotograma ataca. */
  foe?: { dx: number; strikes?: number };
}

export const LAB_SCENES: readonly LabScene[] = [
  { id: 'andar', name: 'Andar y frenar', watch: 'Los pies en el suelo, el arranque y la frenada.', frames: 150, keys: [[12, 78, { x: 1 }], [100, 124, { x: 1 }]] },
  { id: 'giro', name: 'Darse la vuelta', watch: 'Qué se vuelve antes, y por dónde pasa la espada.', frames: 150, keys: [[10, 44, { x: 1 }], [44, 88, { x: -1 }], [104, 106, { x: 1 }]] },
  { id: 'fondo', name: 'Ir al fondo', watch: 'Si los pies patinan al subir y bajar por la calle.', frames: 170, z: 88, keys: [[10, 52, { z: -1 }], [70, 112, { z: 1 }], [126, 150, { x: 1, z: -1 }]] },
  { id: 'tajos', name: 'Tres tajos', watch: 'Cómo pasa de un golpe al siguiente.', frames: 150, foe: { dx: 100 }, keys: [[12, 14, { light: true }], [32, 40, { light: true }], [56, 72, { light: true }]] },
  { id: 'pesado', name: 'Golpe pesado', watch: 'La carga, de dónde sale la fuerza y la recuperación.', frames: 130, foe: { dx: 112 }, keys: [[14, 16, { heavy: true }]] },
  { id: 'parar', name: 'Parar y contraatacar', watch: 'El paso de la guardia al tajo.', frames: 150, foe: { dx: 92, strikes: 6 }, keys: [[14, 62, { block: true }], [63, 65, { light: true }]] },
  { id: 'rodar', name: 'Voltereta y tajo', watch: 'La entrada en el ovillo, la salida y el brazo al levantarse.', frames: 140, keys: [[10, 26, { x: 1 }], [26, 28, { x: 1, dodge: true }], [42, 44, { light: true }], [92, 94, { x: -1, dodge: true }]] },
  { id: 'encajar', name: 'Encajar un golpe', watch: 'Cómo se dobla y cómo recupera el pie.', frames: 140, foe: { dx: 92, strikes: 6 }, keys: [] },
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
    const w = createWorld(7, { ...DEFAULT_TUNING });
    w.camX = w.lockX = w.arena = HOME - 400;
    w.hero.x = HOME;
    w.hero.z = this.scene?.z ?? 50;
    w.foes = [];
    this.foe = null;
    this.world = w;
    this.frame = 0;
    const foe = this.scene ? this.scene.foe : { dx: 190 };
    if (foe) {
      const f = createFighter(w.nextId++, 'guard', HOME + foe.dx, w.hero.z, 0);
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
      Object.assign(f, { hp: f.maxHp, morale: 999 });
      // El de prácticas solo ataca cuando le toca, y mientras tanto no se mueve del sitio.
      const strikes = scene?.foe?.strikes;
      if (scene && strikes === this.frame) f.cooldown = 0;
      else if (scene && f.state !== 'attack' && (strikes === undefined || this.frame < strikes || this.frame > strikes + 12)) f.cooldown = 999;
    }
    const at = f && f.state !== 'stagger' && f.state !== 'down' && scene ? f.x : null;
    step(w, held);
    if (f && at !== null && f.state !== 'attack' && f.state !== 'stagger') f.x = at;
    w.hero.hp = w.hero.maxHp;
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
