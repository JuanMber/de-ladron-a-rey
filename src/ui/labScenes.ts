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

/** Lo que está por decidir: cómo se anda y se corre, y las criaturas. Los golpes de las rondas anteriores ya ganaron. */
export const LAB_SCENES: readonly LabScene[] = [
  { id: 'correr', name: 'Tú corres', watch: 'Mírate a ti: cómo pasa cada pie por debajo del cuerpo y cuándo pisa.', frames: 190, keys: [[10, 85, { x: 1 }], [95, 170, { x: -1 }]] },
  { id: 'guardia', name: 'El guardia avanza', watch: 'Mira al guardia: el largo del paso y cómo lleva el peso de un pie al otro.', frames: 170, foe: { dx: 400, kind: 'guard', walks: true }, keys: [] },
  { id: 'bandido', name: 'El bandido corre', watch: 'Mira al bandido: la carrera, el pie que empuja atrás y la rodilla que sube.', frames: 115, foe: { dx: 400, kind: 'bandit', walks: true }, keys: [] },
  { id: 'cultista', name: 'El cultista se acerca', watch: 'Mira al cultista: antes daba pasitos muy cortos y parecía deslizarse.', frames: 190, foe: { dx: 400, kind: 'cultist', walks: true }, keys: [] },
  { id: 'yara', name: 'El hechicero camina', watch: 'Mira al hechicero: camina despacio, pero camina.', frames: 110, foe: { dx: 590, kind: 'sorcerer', walks: true }, keys: [] },
  { id: 'simio', name: 'El simio se acerca', watch: 'Mira al simio: las zancadas y cómo se bambolea.', frames: 190, foe: { dx: 400, kind: 'ape', walks: true }, keys: [] },
  { id: 'lobo', name: 'El lobo corre', watch: 'Mira al lobo: cómo se encoge y se estira al galopar, y el mordisco.', frames: 190, foe: { dx: 380, kind: 'wolf', walks: true, strikes: 8, blow: 'bite' }, keys: [[20, 150, { block: true }]] },
  { id: 'salto', name: 'El lobo salta', watch: 'Mira al lobo: cómo se encoge antes, y cómo cae después.', frames: 170, foe: { dx: 240, kind: 'wolf', strikes: 14, blow: 'pounce' }, keys: [] },
  { id: 'tumbar', name: 'Tumbar a un lobo', watch: 'Mira al lobo: cómo encaja el tajo, cómo cae y cómo se levanta.', frames: 220, foe: { dx: 100, kind: 'wolf' }, keys: [[12, 14, { light: true }], [70, 72, { heavy: true }]] },
  { id: 'arana', name: 'La araña pica', watch: 'Mira a la araña: las patas al acercarse, cómo se yergue y cómo clava.', frames: 210, foe: { dx: 168, kind: 'spider', walks: true, strikes: 0, blow: 'sting', as: { stage: 2 } }, keys: [] },
  { id: 'hilo', name: 'La araña cae del techo', watch: 'Mira a la araña: cómo se descuelga, cómo cede al caer y cómo vuelve a subir.', frames: 230, foe: { dx: 90, kind: 'spider', strikes: 24, blow: 'drop', as: { stage: 1, lift: 350 } }, keys: [] },
  { id: 'serpiente', name: 'La serpiente muerde', watch: 'Mira a la serpiente: la cola al avanzar, el cuello hacia atrás y el mordisco.', frames: 240, foe: { dx: 260, kind: 'naga', walks: true, strikes: 8, blow: 'fang' }, keys: [] },
  { id: 'cola', name: 'La serpiente barre', watch: 'Mira a la serpiente: de dónde sale el coletazo y cómo se le va el cuerpo detrás.', frames: 170, foe: { dx: 110, kind: 'naga', strikes: 14, blow: 'tail' }, keys: [] },
  { id: 'demonio', name: 'El demonio del anillo', watch: 'Mira al demonio: cómo sale del suelo, cómo cae sobre ti y cómo vuelve a hundirse.', frames: 230, foe: { dx: 230, kind: 'fiend', strikes: 20, blow: 'pounce', as: { hidden: true } }, keys: [] },
  { id: 'hierro', name: 'El demonio de hierro', watch: 'Mira al de hierro: el peso de cada paso y el martillazo.', frames: 300, foe: { dx: 230, kind: 'iron', walks: true, strikes: 8, blow: 'hammer' }, keys: [] },
  { id: 'derrumbe', name: 'Cae el de hierro', watch: 'Mira al de hierro: cómo duda antes de caer y cómo da contra el suelo.', frames: 160, foe: { dx: 130, kind: 'iron', dies: 24 }, keys: [] },
  { id: 'cabeza', name: 'La cabeza cortada', watch: 'Mira a la cabeza: cómo baja, cómo se echa atrás y cómo se lanza.', frames: 210, foe: { dx: 250, kind: 'severed', strikes: 40, blow: 'swoop', as: { lift: 205 } }, keys: [] },
  { id: 'cuerpo', name: 'El cuerpo sin cabeza', watch: 'Mira al cuerpo: cómo va hacia donde te oye y cómo descarga el golpe.', frames: 200, foe: { dx: 200, kind: 'warlock', walks: true, strikes: 8, blow: 'chop', as: { stage: 4 } }, keys: [[8, 10, { light: true }]] },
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
