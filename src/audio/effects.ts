import { treadLong } from '../render/stance';
import type { AttackId, Fighter, Kind, SimEvent, World } from '../sim/types';
import type { Mixer, Take, Touch } from './mixer';

const HEAVY: readonly AttackId[] = ['heavy', 'smash', 'execute', 'chop', 'charge', 'leap', 'whirl'];
/** Llevan metal encima: el golpe también lo hace sonar. */
const ARMOURED: readonly Kind[] = ['guard', 'captain', 'soldier', 'knight', 'general', 'merc', 'lieutenant', 'hunter', 'outlaw', 'overlord', 'usurper'];
/** Van tan cargados de hierro que se les oye andar. */
const CLANKS: readonly Kind[] = ['captain', 'knight', 'general', 'overlord', 'usurper'];

/** Lo que suena al dolerse, morir, esforzarse y gritar. */
type Throat = readonly [pain: Take, death: Take, effort: Take, roar: Take];
const HERO: Throat = ['heroe-dolor', 'heroe-muerte', 'heroe-esfuerzo', 'heroe-grito'];
const MAN: Throat = ['hombre-dolor', 'hombre-muerte', 'hombre-esfuerzo', 'hombre-grito'];
const DEAD: Throat = ['muerto', 'muerto', 'muerto', 'muerto'];
const DEMON: Throat = ['demonio', 'demonio', 'demonio', 'demonio'];
const WOMAN: Throat = ['mujer', 'mujer', 'mujer', 'mujer'];
const APE: Throat = ['simio', 'simio', 'simio', 'simio'];
const SNAKE: Throat = ['sierpe', 'sierpe', 'sierpe', 'sierpe'];
const SPIDER: Throat = ['arana', 'arana', 'arana', 'arana'];
const WOLF: Throat = ['lobo-dolor', 'lobo-dolor', 'lobo', 'lobo'];
/** La garganta de cada uno, y cuánto más grave o más aguda. La puerta no tiene. */
const VOICES: Partial<Record<Kind, readonly [Throat, number]>> = {
  hero: [HERO, 1], guard: [MAN, 1.02], bandit: [MAN, 1.12], brute: [MAN, 0.78], captain: [MAN, 0.94], archer: [MAN, 1.14], cultist: [MAN, 1.06],
  undead: [DEAD, 1], hunter: [MAN, 0.96], chief: [MAN, 0.88], priest: [MAN, 1.08], sorcerer: [MAN, 0.98], soldier: [MAN, 1.04], clansman: [MAN, 0.86],
  merc: [MAN, 0.97], torcher: [MAN, 1.14], lieutenant: [WOMAN, 1], knight: [MAN, 0.92], warlord: [MAN, 0.8], ape: [APE, 0.9], general: [MAN, 0.82],
  outlaw: [MAN, 1], overlord: [MAN, 0.86], warlock: [MAN, 0.92], severed: [DEMON, 1.35], usurper: [MAN, 0.9],
  fiend: [DEMON, 1.1], iron: [DEMON, 0.62], naga: [SNAKE, 0.8], spider: [SPIDER, 0.85], wolf: [WOLF, 1],
};

const DIRT = ['caravana', 'aldea', 'foso', 'puente', 'shamar', 'shamu'];

/** Traduce lo que pasa en la pelea a sonido. */
export class Effects {
  private steps = new Map<number, number>();
  private beat = 0;
  private pant = 0;
  private groaned = new Map<number, number>();

  /** Lo que mide cada paso: el que se ve es el que suena. */
  pace: (f: Fighter) => number = treadLong;

  constructor(private readonly m: Mixer) {}

  private at(w: World, x: number, o: Touch = {}): Touch {
    const off = (x - w.camX - 480) / 480;
    const far = Math.max(0, Math.abs(off) - 1);
    return { ...o, pan: off * 0.6, vol: (o.vol ?? 1) * Math.max(0.15, 1 - far * 0.7) };
  }

  private who(w: World, id: number): Fighter | undefined {
    return id === w.hero.id ? w.hero : w.foes.find((f) => f.id === id) ?? w.allies.find((f) => f.id === id);
  }

  /** Quejidos y gritos. Uno por garganta cada poco, para que no se pisen. */
  private cry(w: World, f: Fighter | undefined, what: 'pain' | 'death' | 'effort' | 'roar'): void {
    if (!f || f.illusion) return;
    const now = this.m.now;
    if (what !== 'death' && now - (this.groaned.get(f.id) ?? -9) < (what === 'effort' ? 1.1 : 0.35)) return;
    this.groaned.set(f.id, now);
    const voice = VOICES[f.kind];
    if (!voice) return;
    const [i, vol] = ({ pain: [0, 0.42], death: [1, 0.55], effort: [2, 0.28], roar: [3, 0.7] } as const)[what];
    this.m.play(voice[0][i], this.at(w, f.x, { vol, rate: voice[1], wet: what === 'roar' ? 0.5 : 0.25 }));
  }

  private flesh(w: World, f: Fighter | undefined, x: number, heavy: boolean): void {
    const { m } = this;
    const v = heavy ? 1 : 0.8;
    const at = (o: Touch): Touch => this.at(w, x, o);
    m.play('puno', at({ vol: 1.15 * v, rate: heavy ? 0.78 : 1 }));
    if (f?.kind === 'hero') m.play('corte', at({ vol: 0.5 * v, rate: 0.85 }));
    else if (f?.kind === 'iron') { m.play('caida-hierro', at({ vol: 0.5, rate: 0.8, wet: 0.4 })); m.play('acero', at({ vol: 0.4, rate: 0.7 })); }
    else if (w.weapon === 'mace') m.play('mazazo', at({ vol: 0.9 * v, rate: 1.15 }));
    else if (heavy || w.weapon === 'axe' || w.weapon === 'greatsword') m.play('hachazo', at({ vol: 1.1 * v }));
    else m.play('corte', at({ vol: 1.1 * v, rate: w.weapon === 'dagger' ? 1.2 : 1 }));
    if (f && ['undead', 'spider', 'fiend'].includes(f.kind)) m.play('huesos', at({ vol: 0.5, rate: 1.3 }));
    else if (f && ARMOURED.includes(f.kind)) m.play('caida-hierro', at({ vol: 0.25, rate: 1.35 }));
    m.duck(heavy ? 0.4 : 0.65, heavy ? 0.5 : 0.25);
  }

  play(events: readonly SimEvent[], w: World): void {
    const { m } = this;
    const last = w.level.encounters.length - 1;
    for (const e of events) {
      if (e.type === 'encounter') {
        const boss = e.index === last;
        for (const d of boss ? [0, 0.45, 0.9] : [0]) m.play('tambor', { vol: 0.6, wet: 0.5, delay: d });
        m.play('desenvaina', { vol: 0.3, delay: 0.1, wet: 0.3 });
        if (boss) this.cry(w, w.foes.find((f) => f.kind === w.level.boss) ?? w.foes[0], 'roar');
        continue;
      }
      if (e.type === 'schooled' || e.type === 'learnt') continue;
      if (e.type === 'goal') {
        // Cumplido, tambor claro; perdido, campana ronca. El último se queda para la victoria.
        if (w.phase === 'choice' || w.phase === 'end' || w.ward?.hp === 0) continue;
        if (e.state === 'done') m.play('tambor', { vol: 0.5, rate: 1.25, wet: 0.5 }); else m.play('campana', { vol: 0.35, rate: 0.7, wet: 0.6 });
        continue;
      }
      if (e.type === 'clear') { m.play('tambor', { vol: 0.5, rate: 0.85, wet: 0.8 }); continue; }
      if (e.type === 'erupt') {
        if (e.kind === 'lotus') m.play('esfumo', this.at(w, e.x, { vol: 0.45, rate: 0.7, wet: 0.6 }));
        else if (e.kind === 'arrows') for (const d of [0, 0.06, 0.15]) m.play('flechas', this.at(w, e.x + d * 200, { vol: 0.5, delay: d }));
        else m.play('llamarada', this.at(w, e.x, { vol: 0.6, wet: 0.3 }));
        continue;
      }
      const f = this.who(w, e.id);
      const at = (o: Touch = {}): Touch => this.at(w, e.x, o);
      const some = (name: Take, vol: number, o: Touch = {}): void => m.play(name, at({ vol, ...o }));
      switch (e.type) {
        case 'swing': {
          if (e.attack === 'cry') break;
          if (e.attack === 'shoot') { some('arco', 0.45); break; }
          if (e.attack === 'fang') { some('sierpe', 0.6, { wet: 0.3 }); break; }
          if (e.attack === 'silk') { some('arana', 0.5, { rate: 1.15, wet: 0.3 }); break; }
          if (e.attack === 'drop' || e.attack === 'hammer') { some('mazazo', 0.95, { rate: 0.75, wet: 0.4 }); break; }
          if (e.attack === 'bite') { this.cry(w, f, 'effort'); break; }
          const big = HEAVY.includes(e.attack);
          const heft = f?.kind !== 'hero' ? 1 : w.weapon === 'dagger' ? 1.3 : w.weapon === 'sword' || w.weapon === 'spear' ? 1.05 : 0.85;
          some('aire', big ? 0.6 : 0.45, { rate: (big ? 0.78 : 1.15) * heft, wet: 0.12 });
          if (e.attack === 'whirl') for (const d of [0.16, 0.32]) some('aire', 0.42, { rate: 0.85 * heft, delay: d });
          if (big || Math.random() < 0.3) this.cry(w, f, 'effort');
          break;
        }
        case 'hit': this.flesh(w, f, e.x, e.heavy); if (e.heavy || Math.random() < 0.6) this.cry(w, f, 'pain'); break;
        case 'block':
          if (f?.kind === 'hero' && w.setup.veteran) { some('escudo', 1); some('acero', 0.35, { wet: 0.3 }); } else some('acero', 0.95, { wet: 0.3 });
          break;
        case 'clang': some('escudo', 0.9, { rate: 0.95 }); some('acero', 0.5, { wet: 0.3 }); break;
        case 'guardBreak': some('acero', 0.6, { rate: 0.85, wet: 0.4 }); some('caida-hierro', 0.5); this.cry(w, f, 'pain'); m.duck(); break;
        case 'shieldBreak': some('escudo-roto', 0.85, { wet: 0.3 }); m.duck(); break;
        case 'finisher': this.flesh(w, f, e.x, true); some('remate', 0.75, { wet: 0.4 }); m.duck(0.15, 1.4); break;
        case 'death': this.cry(w, f, 'death'); some('caida-cuerpo', 0.5, { delay: 0.3 }); break;
        case 'fallen': this.cry(w, f, 'death'); break;
        case 'fall': some('caida-cuerpo', 0.6, { delay: 0.24 }); if (f && ARMOURED.includes(f.kind)) some('caida-hierro', 0.3, { delay: 0.28 }); break;
        case 'collapse': some('huesos', 0.6); this.cry(w, f, 'death'); break;
        case 'rise': some('huesos', 0.45, { rate: 0.75, wet: 0.5 }); this.cry(w, f, 'roar'); break;
        // La cabeza cae, y el cuerpo sigue en pie.
        case 'behead': some('hachazo', 0.8, { rate: 0.85 }); some('remate', 0.7, { rate: 0.85, wet: 0.5 }); some('risa', 0.6, { delay: 0.9, wet: 1 }); m.duck(0.1, 2.6); break;
        case 'fiend': some('transforma', 0.8, { wet: 0.7 }); m.duck(0.15, 2.4); break;
        case 'lurk': some('esfumo', 0.45, { rate: 0.75, wet: 0.8 }); break;
        case 'emerge': some('esfumo', 0.4, { rate: 0.9, wet: 0.5 }); this.cry(w, f, 'roar'); break;
        case 'crack': some('caida-hierro', 0.55, { rate: 0.7, wet: 0.5 }); some('huesos', 0.5, { rate: 0.7 }); break;
        case 'molten': some('fundido', 0.8, { wet: 0.4 }); this.cry(w, f, 'roar'); m.duck(0.2, 1.4); break;
        case 'mend': if (f?.kind === 'priest') { some('conjuro', 0.6, { rate: 0.7, wet: 0.8 }); break; } some('llamarada', 0.4, { rate: 0.75, wet: 0.4 }); some('acero', 0.35, { rate: 0.6, delay: 0.5, wet: 0.6 }); break;
        case 'unmask': some('espada-cae', 0.4, { rate: 0.85, wet: 0.5 }); some('transforma', 0.8, { rate: 0.9, delay: 0.25, wet: 0.6 }); m.duck(0.1, 2.6); break;
        case 'climb': some('arana', 0.45, { rate: 1.1, wet: 0.5 }); break;
        case 'respite': some('jadeo', 0.35, { rate: 0.95, delay: 0.5 }); break;
        case 'cry': some('heroe-grito', 0.95, { wet: 0.6 }); m.duck(0.15, 1.6); if (w.allies.length) some('tropa', 0.5, { delay: 0.9, wet: 0.4 }); break;
        case 'furious': for (const d of [0, 0.26]) some('tambor', 0.5, { rate: 1.1, delay: d, wet: 0.4 }); break;
        case 'noItem': case 'refused': case 'snag': case 'notYet': case 'cantDrink': case 'noTarget': case 'full': case 'noWine': case 'sated': case 'spilt': some('tela', 0.25, { rate: 0.9 }); break;
        case 'swap': some('tela', 0.4, { rate: 1.1 }); break;
        case 'spill': some('monedas', 0.2, { rate: 1.2 }); break;
        case 'found': some('bolsa', 0.35); break;
        case 'use':
          if (e.item === 'xuthal') some('cura', 0.6, { wet: 0.5 });
          else if (e.item === 'veneno') some('frasco', 0.7);
          else if (e.item === 'loto') some('bolsa', 0.35, { rate: 1.2 });
          else { some('conjuro', 0.65, { wet: 0.8 }); m.duck(0.2, 1.4); }
          break;
        case 'asleep': some('caida-cuerpo', 0.45, { delay: 0.25 }); break;
        case 'dazed': case 'flee': this.cry(w, f, 'pain'); break;
        case 'fester': some('frasco', 0.14, { rate: 1.5 }); break;
        case 'webbed': some('tela', 0.6, { rate: 0.7 }); some('arana', 0.35); break;
        case 'mercy': some('tela', 0.5, { rate: 0.8 }); some('tambor', 0.35, { rate: 0.7, wet: 0.8, delay: 0.5 }); break;
        case 'kneel': some('caida-hierro', 0.6, { rate: 0.85, wet: 0.6 }); some('tambor', 0.7, { rate: 0.8, wet: 0.8 }); m.duck(0.1, 3); break;
        case 'dodge': some('voltereta', 0.5); break;
        case 'grab': some('tela', 0.5); some('puno', 0.2); break;
        case 'throw': case 'shove': some('tela', 0.45); some('puno', 0.8, { rate: 0.85 }); some('aire', 0.35, { rate: 0.8 }); this.cry(w, f, 'effort'); break;
        case 'exhausted': some('jadeo', 0.4); break;
        case 'surrender': some('espada-cae', 0.45, { wet: 0.4 }); break;
        case 'coins': some('monedas', 0.3); break;
        case 'took':
          if (e.kind === 'fire') { some('esfumo', 0.6, { rate: 0.8, wet: 0.5 }); some('llamarada', 0.25, { rate: 0.7 }); break; }
          if (e.kind === 'cell') { some('caida-hierro', 0.5, { rate: 0.8, wet: 0.6 }); some('espada-cae', 0.3, { rate: 0.7, delay: 0.12, wet: 0.5 }); break; }
          if (e.kind === 'engine') { some('puerta-rota', 0.35, { rate: 1.3 }); some('aire', 0.8, { rate: 0.55, delay: 0.05, wet: 0.4 }); break; }
          if (e.kind === 'stair') { m.play('cuerno', { vol: 0.5, wet: 0.7 }); some('tropa', 0.5, { delay: 0.3, wet: 0.6 }); break; }
          if (e.kind === 'bar') { some('escudo', 0.7, { rate: 0.6, wet: 0.4 }); some('ariete', 0.35, { rate: 1.3, delay: 0.05 }); break; }
          if (e.kind === 'armour') { some('escudo', 0.6, { wet: 0.4 }); some('desenvaina', 0.5, { delay: 0.18, wet: 0.4 }); break; }
          if (e.kind === 'grave') { some('derrumbe', 0.6, { wet: 0.4 }); some('caida-cuerpo', 0.8, { rate: 0.5 }); break; }
          if (e.kind === 'loyal') { some('puerta-rota', 0.45, { rate: 0.9, wet: 0.4 }); some('tropa', 0.5, { delay: 0.2, wet: 0.4 }); break; }
          if (e.kind === 'mirror') { some('tela', 0.7, { rate: 0.8 }); some('escudo', 0.6, { rate: 1.3, delay: 0.1, wet: 0.9 }); break; }
          if (e.kind === 'heart') { some('latido', 0.9, { wet: 0.5 }); some('invoca', 0.5, { rate: 0.8, wet: 0.9, delay: 0.15 }); m.duck(0.2, 1.6); break; }
          if (e.kind === 'gear') { some('desenvaina', 0.6, { delay: 0.1, wet: 0.4 }); some('bolsa', 0.5); break; }
          some('bolsa', 0.4); some('monedas', e.gold ? 0.35 : 0.6, { delay: 0.1 }); break;
        case 'keys': some('monedas', 0.5, { rate: 0.75, wet: 0.3 }); break;
        case 'raised': some('conjuro', 0.45, { rate: 0.8, wet: 0.7 }); this.cry(w, f, 'roar'); break;
        case 'crash': some('derrumbe', 0.55, { wet: 0.6 }); break;
        case 'turned': for (const d of [0, 0.07, 0.16]) some('arco', 0.35, { delay: d, wet: 0.5 }); break;
        case 'climbs': some('invoca', 0.35, { rate: 0.8, wet: 0.7 }); break;
        case 'sworn': this.cry(w, f, 'roar'); break;
        case 'riot': case 'guest': some('tropa', 0.7, { wet: 0.5 }); break;
        case 'doused': some('esfumo', 0.35, { rate: 1.2 }); break;
        case 'slipped': if (w.ward) some('llamarada', 0.4, { wet: 0.6 }); else some('campana', 0.4, { rate: 0.8, wet: 0.9 }); break;
        case 'warns': this.cry(w, f, 'roar'); break;
        // Un cuerpo contra el agua: la caída, más grave, y lo que salpica.
        case 'splash': this.cry(w, f, 'death'); some('caida-cuerpo', 0.7, { rate: 0.7, delay: 0.3, wet: 0.8 }); some('esfumo', 0.55, { rate: 0.75, delay: 0.32, wet: 0.6 }); break;
        case 'gift': m.play('publico', { vol: 0.9, wet: 0.4 }); some(e.gift === 3 ? 'monedas' : 'bolsa', 0.5, { delay: 0.3 }); break;
        case 'bored': some('risa', 0.35, { wet: 1 }); break;
        case 'freed': some('escudo', 0.5, { delay: 0.2 }); this.cry(w, f, 'roar'); break;
        case 'wall': for (const d of [0, 0.07, 0.16]) some('arco', 0.35, { delay: d, wet: 0.5 }); break;
        case 'robbed': some('bolsa', 0.4); some('monedas', 0.35, { delay: 0.12 }); break;
        case 'alarm':
          if (w.level.id === 'caravana') some('tropa', 0.7, { wet: 0.5 });
          else some('campana', 0.6, { wet: 0.5 });
          break;
        case 'drink': some('vino', 0.6); break;
        case 'weaponBreak': some('acero', 0.6, { wet: 0.4 }); some('hoja-rota', 0.75, { delay: 0.03, wet: 0.4 }); break;
        case 'cast': some('conjuro', 0.5, { wet: 0.7 }); break;
        case 'blink': case 'vanish': some('esfumo', 0.55, { wet: 0.8 }); break;
        case 'summon': some('invoca', 0.65, { wet: 0.7 }); break;
        case 'howl': some('aullido', 0.55, { wet: 0.7 }); break;
        case 'wheel': case 'caught': some('acero', 0.4, { rate: e.type === 'wheel' ? 1.3 : 0.9, wet: 0.4 }); break;
        case 'returned': some('acero', 0.8, { rate: 1.25, wet: 0.5 }); some('conjuro', 0.45, { rate: 1.4, wet: 0.6 }); break;
        case 'pattern': this.cry(w, f, 'roar'); break;
        case 'bare': some('acero', 0.5, { rate: 0.7, wet: 0.4 }); this.cry(w, f, 'effort'); break;
        // Tu voz manda, y ellos contestan.
        case 'order': this.cry(w, f, 'roar'); if (w.allies.length) some('tropa', 0.45, { delay: 0.5, wet: 0.4 }); break;
        case 'reinforced': m.play('cuerno', { vol: 0.5, wet: 0.7 }); break;
        case 'signal': if (f?.calls) m.play('cuerno', { vol: 0.55, wet: 0.7 }); else this.cry(w, f, 'roar'); break;
        case 'thud': some('ariete', 0.8, { wet: 0.4 }); break;
        case 'gateBreak': some('puerta-rota', 0.95, { wet: 0.5 }); m.duck(0.1, 2); break;
        case 'wardHit': some('llamarada', 0.45, { wet: 0.3 }); some('ariete', 0.35, { rate: 1.3 }); break;
        case 'wardLost': some('derrumbe', 0.8, { wet: 0.4 }); m.duck(0.2, 2); break;
        default: break;
      }
    }
  }

  /** Lo que suena sin que pase nada: pisadas, el corazón cuando te queda poco y el resuello. */
  tick(w: World): void {
    const { m } = this;
    const near = [w.hero, ...[...w.foes, ...w.allies].filter((f) => f.state === 'walk' && Math.abs(f.x - w.camX - 480) < 560).slice(0, 4)];
    const dirt = DIRT.includes(w.level.id);
    for (const f of near) {
      const n = Math.floor(f.walked / this.pace(f));
      const before = this.steps.get(f.id);
      this.steps.set(f.id, n);
      if (before === undefined || before === n) continue;
      if (f.kind === 'severed' || f.hidden || f.lift > 20) continue;
      const step = (name: Take, vol: number, rate = 1): void => m.play(name, this.at(w, f.x, { vol, rate, wet: 0.2 }));
      if (f.kind === 'spider') { step('huesos', 0.1, 1.9); continue; }
      if (f.kind === 'naga') { step('tela', 0.18, 0.6); continue; }
      if (f.kind === 'iron') { step('mazazo', 0.3, 0.9); step('paso-hierro', 0.3, 0.7); continue; }
      if (f.kind === 'wolf') { step('tierra', 0.07, 1.4); continue; }
      const soft = (f === w.hero ? 0.22 : 0.12) * (f.state === 'sneak' ? 0.3 : 1);
      if (CLANKS.includes(f.kind)) step('paso-hierro', soft);
      else step(dirt ? 'tierra' : 'paso', soft, f.kind === 'brute' || f.kind === 'ape' ? 0.7 : 1);
    }
    if (this.steps.size > 60) this.steps.clear();
    const h = w.hero;
    if (w.phase === 'fight' && h.hp > 0 && h.hp < h.maxHp * 0.28 && m.now > this.beat) { this.beat = m.now + 0.85; m.play('latido', { vol: 0.5, wet: 0 }); }
    if (h.exhausted && m.now > this.pant) { this.pant = m.now + 0.9; m.play('jadeo', this.at(w, h.x, { vol: 0.25 })); }
  }
}
