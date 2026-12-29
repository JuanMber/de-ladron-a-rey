import { createFighter, isGone, kill, startAttack } from '../sim/fighter';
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
  foe?: { dx: number; strikes?: number; kind?: Kind; weak?: true; walks?: true; blow?: AttackId; /** Como está al empezar: escondida, en alto, en qué fase. */ as?: Partial<Pick<Fighter, 'stage' | 'lift' | 'hidden'>>; /** Cuándo muere. */ dies?: number };
  /** Con escudo, y con el grito cargado. */
  king?: true;
  /** El golpe que recibe el héroe lo tumba. */
  fells?: true;
  /** Está herido. */
  hurt?: true;
}

/** Lo último que entró en el juego: el reflejo en las hojas. */
export const LAB_SCENES: readonly LabScene[] = [
  { id: 'giro', name: 'Te vuelves', watch: 'Mira tu espada: la luz viene de la derecha, y la hoja no brilla igual hacia un lado que hacia el otro.', frames: 170, keys: [[20, 60, { x: 1 }], [75, 125, { x: -1 }]] },
  { id: 'ligeros', name: 'Tres tajos', watch: 'Mira tu espada: cómo corre la luz por la hoja entre un tajo y el siguiente.', frames: 230, foe: { dx: 105 }, keys: [[14, 16, { light: true }], [34, 36, { light: true }], [66, 68, { light: true }]] },
  { id: 'pesado', name: 'El tajo pesado', watch: 'Mira tu espada: al cargarla en alto y al recogerla.', frames: 150, foe: { dx: 105 }, keys: [[14, 16, { heavy: true }]] },
  { id: 'aviso', name: 'El guardia te ataca', watch: 'Mira al guardia: el destello que avisa del golpe tiene que verse igual de claro en los dos.', frames: 170, foe: { dx: 118, strikes: 20, blow: 'slash' }, keys: [[20, 110, { block: true }]] },
  { id: 'guardia', name: 'El guardia se acerca', watch: 'Mira al guardia: brilla menos que tú, para que se siga viendo quién va a golpear.', frames: 170, foe: { dx: 330, kind: 'guard', walks: true }, keys: [] },
  { id: 'hacha', name: 'El hacha', watch: 'Mira al cimmerio: brilla el acero, no el mango.', frames: 190, foe: { dx: 330, kind: 'clansman', walks: true }, keys: [] },
];

const HOME = LEVELS.callejon.encounters[0]!.x;

/** Un trozo de callejón con el héroe y, si hace falta, un guardia de prácticas que ni cae ni se cansa. */
export class LabStage {
  world!: World;
  frame = 0;
  private foe: Fighter | null = null;
  /** El de prácticas ya ha dado su golpe. */
  private struck = false;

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
    this.struck = false;
    const foe: LabScene['foe'] = this.scene ? this.scene.foe : { dx: 190 };
    if (foe) {
      const f = createFighter(w.nextId++, foe.kind ?? 'guard', HOME + foe.dx, w.hero.z, 0);
      f.aware = true;
      Object.assign(f, foe.as);
      if (!foe.weak) f.maxHp = 9999;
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
      const { strikes = Infinity, walks, blow } = scene?.foe ?? {};
      if (scene && !this.struck && this.frame >= strikes) {
        // Andando, se acerca él y ataca cuando llega; si no, en su fotograma.
        f.cooldown = 0;
        if (f.state === 'attack' || (blow && !walks)) {
          this.struck = true;
          f.hidden = false;
          if (blow && f.attack !== blow) startAttack(w, f, blow);
        }
      } else if (scene && f.state !== 'attack') f.cooldown = 999;
    }
    if (f && scene?.foe?.dies === this.frame) { f.hp = 0; kill(w, f, 'blade'); }
    const at = f && f.state !== 'stagger' && f.state !== 'down' && f.state !== 'held' && scene && !scene.foe?.walks ? f.x : null;
    if (w.setup.king) w.fury = 100;
    step(w, held);
    if (f && at !== null && f.state !== 'attack' && f.state !== 'stagger') {
      f.x = at;
      f.z = w.hero.z;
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
