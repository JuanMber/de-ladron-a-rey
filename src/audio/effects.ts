import { WEAPONS } from '../sim/tuning';
import type { AttackId, Fighter, Kind, SimEvent, World } from '../sim/types';
import type { Mixer, Touch } from './mixer';

const HEAVY: readonly AttackId[] = ['heavy', 'smash', 'execute', 'chop', 'charge', 'leap', 'whirl'];
/** Llevan metal encima: el golpe también lo hace sonar. */
const ARMOURED: readonly Kind[] = ['guard', 'captain', 'soldier', 'knight', 'general', 'merc', 'lieutenant', 'hunter', 'outlaw', 'overlord', 'usurper'];
/** Tono de voz y aspereza. Los que no están, no tienen garganta. */
const VOICES: Partial<Record<Kind, readonly [pitch: number, rough: number]>> = {
  hero: [104, 0.35], guard: [122, 0.3], bandit: [148, 0.4], brute: [78, 0.7], captain: [108, 0.35], archer: [150, 0.3], cultist: [130, 0.5],
  undead: [66, 1], hunter: [112, 0.4], chief: [98, 0.6], priest: [138, 0.4], sorcerer: [120, 0.5], soldier: [126, 0.3], clansman: [94, 0.6],
  merc: [112, 0.4], torcher: [152, 0.4], lieutenant: [212, 0.35], knight: [104, 0.3], warlord: [82, 0.7], ape: [52, 1], general: [86, 0.55],
  outlaw: [118, 0.4], overlord: [92, 0.45], warlock: [110, 0.55], severed: [168, 0.7], usurper: [100, 0.4],
  fiend: [190, 1], iron: [46, 0.9], naga: [84, 0.9],
};

/** Distancia entre pisadas, en píxeles de mundo. */
const STRIDE = 50.7;
const DIRT = ['caravana', 'aldea', 'foso', 'puente', 'shamar', 'shamu'];

/** Traduce lo que pasa en la pelea a sonido. */
export class Effects {
  private steps = new Map<number, number>();
  private beat = 0;
  private pant = 0;
  private groaned = new Map<number, number>();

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
    const o = this.at(w, f.x, { wet: 0.25 });
    if (f.kind === 'spider') { this.rasp(what === 'death' ? 0.7 : 0.25, o); return; }
    if (f.kind === 'wolf') { this.m.voice(what === 'effort' ? 120 : 420, what === 'death' ? 0.55 : 0.22, 0.3 * o.vol!, 0.5, what === 'effort' ? 1 : 0.2, o, 0.55); return; }
    const v = VOICES[f.kind];
    if (!v) return;
    const [pitch, rough] = v;
    const [len, vol, mouth, bend] = { pain: [0.2, 0.34, 0.6, 0.75], death: [0.75, 0.42, 0.8, 0.45], effort: [0.17, 0.2, 0.35, 0.85], roar: [1.15, 0.6, 1, 0.6] }[what] as [number, number, number, number];
    this.m.voice(pitch * (what === 'pain' ? 1.25 : 1), len, vol * o.vol!, mouth, what === 'roar' ? 1 : rough, o, bend);
  }

  /** Quitina que se frota: ni voz ni garganta. */
  private rasp(len: number, o: Touch): void {
    this.m.hiss(5200, 2400, len, 0.4, 5, 0.15, o);
    for (let i = 0; i < 4; i++) this.m.play('astilla', { ...o, vol: 0.28 * (o.vol ?? 1), rate: 2 + i * 0.2, delay: (o.delay ?? 0) + i * 0.045 });
  }

  private flesh(w: World, f: Fighter | undefined, x: number, heavy: boolean): void {
    const { m } = this;
    const mine = f?.kind === 'hero';
    const v = heavy ? 1 : 0.8;
    m.play(heavy ? 'mazazo' : 'puno', this.at(w, x, { vol: 0.95 * v }));
    if (mine) m.play('seco', this.at(w, x, { vol: 0.7 }));
    else if (f?.kind === 'iron') { m.play('olla', this.at(w, x, { vol: 0.5, rate: 0.6, wet: 0.4 })); m.play('metal', this.at(w, x, { vol: 0.6, rate: 0.7 })); }
    else if (f?.kind === 'undead' || f?.kind === 'fiend' || f?.kind === 'spider') m.play('astilla', this.at(w, x, { vol: 0.9 }));
    else if (w.weapon !== 'mace') { m.play('tajo', this.at(w, x, { vol: 0.55 * v, rate: heavy ? 0.8 : 1.05 })); m.play('filo', this.at(w, x, { vol: 0.34 * v, rate: heavy ? 0.75 : 1 })); }
    if (f && ARMOURED.includes(f.kind)) m.play('chapa', this.at(w, x, { vol: 0.3 }));
    // Un chasquido en medios: es lo que se oye en el altavoz de un móvil.
    m.hiss(heavy ? 1500 : 2100, 420, heavy ? 0.13 : 0.08, heavy ? 0.9 : 0.6, 0.7, 0.01, this.at(w, x));
    m.tone(heavy ? 150 : 180, 48, heavy ? 0.26 : 0.13, heavy ? 0.7 : 0.4, 'sine', this.at(w, x, { wet: 0 }));
    m.duck(heavy ? 0.35 : 0.6, heavy ? 0.5 : 0.25);
  }

  private steel(w: World, x: number, v: number, bright = 1): void {
    this.m.play('metal', this.at(w, x, { vol: 0.75 * v, wet: 0.3 }));
    this.m.play('tintineo', this.at(w, x, { vol: 0.6 * v * bright, wet: 0.35 }));
    this.m.play('olla', this.at(w, x, { vol: 0.16 * v * bright, rate: 1.5, wet: 0.4 }));
  }

  play(events: readonly SimEvent[], w: World): void {
    const { m } = this;
    const last = w.level.encounters.length - 1;
    for (const e of events) {
      if (e.type === 'encounter') {
        const boss = e.index === last;
        for (const d of boss ? [0, 0.32, 0.64] : [0]) m.play('mazazo', { vol: 0.8, rate: 0.6, wet: 0.7, delay: d });
        m.play('desenvaina', { vol: 0.5, delay: 0.1, wet: 0.3 });
        if (boss) this.cry(w, w.foes.find((f) => f.kind === w.level.boss) ?? w.foes[0], 'roar');
        continue;
      }
      if (e.type === 'clear') { m.play('mazazo', { vol: 0.6, rate: 0.55, wet: 0.8 }); continue; }
      if (e.type === 'erupt') {
        m.play(e.kind === 'arrows' ? 'astilla' : 'mazazo', this.at(w, e.x, { vol: 0.8, rate: 0.7, wet: 0.5 }));
        if (e.kind === 'lotus') m.hiss(1200, 260, 1.4, 0.6, 1, 0.1, this.at(w, e.x, { wet: 0.6 }));
        else if (e.kind === 'arrows') for (let i = 0; i < 4; i++) m.play('seco', this.at(w, e.x + i * 12, { vol: 0.5, rate: 1.4, delay: i * 0.035 }));
        else m.hiss(900, 130, 0.5, 0.7, 0.7, 0.05, this.at(w, e.x, { wet: 0.5 }));
        continue;
      }
      const f = this.who(w, e.id);
      const at = (o: Touch = {}): Touch => this.at(w, e.x, o);
      switch (e.type) {
        case 'swing': {
          if (e.attack === 'cry') break;
          if (e.attack === 'whirl') m.hiss(900, 2400, 0.34, 0.5, 1.6, 0.6, at({ delay: 0.12 }));
          if (e.attack === 'shoot') { m.play('correa', at({ vol: 0.5, rate: 1.3 })); m.tone(300, 120, 0.12, 0.3, 'triangle', at()); m.hiss(2600, 900, 0.22, 0.25, 1.2, 0.1, at()); break; }
          if (e.attack === 'fang' || e.attack === 'silk') { m.hiss(4200, 1500, 0.4, 0.6, 3, 0.12, at({ wet: 0.3 })); if (e.attack === 'fang') this.cry(w, f, 'roar'); break; }
          if (e.attack === 'drop' || e.attack === 'hammer') { m.play('mazazo', at({ vol: 1, rate: 0.6, wet: 0.4 })); m.tone(90, 34, 0.5, 0.8, 'sine', at({ wet: 0.2 })); break; }
          if (e.attack === 'bite') { this.cry(w, f, 'effort'); m.play('astilla', at({ vol: 0.35, rate: 1.5 })); break; }
          const big = HEAVY.includes(e.attack);
          const heft = f?.kind === 'hero' && WEAPONS[w.weapon].damage > 1.1 ? 0.78 : f?.kind === 'hero' && w.weapon === 'dagger' ? 1.35 : 1;
          m.hiss((big ? 380 : 700) * heft, (big ? 1500 : 2600) * heft, big ? 0.3 : 0.17, big ? 0.85 : 0.5, 1.6, 0.55, at({ wet: 0.12 }));
          if (big) m.play('ropa', at({ vol: 0.4 }));
          if (big || Math.random() < 0.3) this.cry(w, f, 'effort');
          break;
        }
        case 'hit': this.flesh(w, f, e.x, e.heavy); if (e.heavy || Math.random() < 0.6) this.cry(w, f, 'pain'); break;
        case 'block':
          if (f?.kind === 'hero' && w.setup.veteran) { m.play('madera', at({ vol: 0.9, rate: 1.25 })); m.play('astilla', at({ vol: 0.6 })); this.steel(w, e.x, 0.45, 0.6); } else this.steel(w, e.x, 0.9);
          break;
        case 'clang': m.play('astilla', at({ vol: 0.8, rate: 0.8 })); this.steel(w, e.x, 0.8); break;
        case 'guardBreak': this.steel(w, e.x, 1); m.play('placa', at({ vol: 0.9, wet: 0.4 })); this.cry(w, f, 'pain'); m.duck(); break;
        case 'shieldBreak': for (const d of [0, 0.05, 0.13]) m.play('tabla', at({ vol: 0.9, rate: 1.3, delay: d })); m.play('astilla', at({ delay: 0.03 })); m.play('madera', at({ wet: 0.4 })); m.duck(); break;
        case 'finisher':
          this.flesh(w, f, e.x, true); m.play('filo', at({ vol: 0.8, rate: 0.62, wet: 0.5 })); m.play('blando', at({ delay: 0.08 }));
          m.tone(110, 30, 0.7, 0.8, 'sine', at({ wet: 0.4 })); m.duck(0.12, 1.4); break;
        case 'death': this.cry(w, f, 'death'); m.play('blando', at({ vol: 0.8, delay: 0.28 })); m.play('cuero', at({ vol: 0.5, delay: 0.3 })); break;
        case 'fallen': this.cry(w, f, 'death'); break;
        case 'fall': m.play('blando', at()); m.play('cuero', at({ vol: 0.7 })); if (f && ARMOURED.includes(f.kind)) m.play('chapa', at({ vol: 0.45, delay: 0.04 })); break;
        case 'collapse': m.play('astilla', at({ vol: 0.8 })); m.play('madera', at({ vol: 0.6, rate: 1.4, delay: 0.06 })); this.cry(w, f, 'death'); break;
        case 'rise': m.play('crujido', at({ vol: 0.7, rate: 0.6, wet: 0.6 })); this.cry(w, f, 'roar'); break;
        case 'behead':
          m.play('filo', at({ vol: 0.9, rate: 0.55, wet: 0.6 })); m.play('tajo', at({ vol: 0.8, rate: 0.7 }));
          m.voice(150, 1.6, 0.6, 0.8, 0.9, at({ wet: 1, delay: 0.35 }), 1.7); m.hiss(3000, 240, 1.2, 0.6, 4, 0.1, at({ wet: 1, delay: 0.2 })); m.duck(0.1, 2); break;
        case 'fiend': m.voice(120, 1.8, 0.7, 0.9, 1, at({ wet: 1 }), 1.9); m.hiss(200, 2600, 1.6, 0.6, 3, 0.5, at({ wet: 1 })); m.tone(60, 28, 2, 0.6, 'sawtooth', at({ wet: 1, low: 400 })); m.duck(0.15, 2.2); break;
        case 'lurk': m.hiss(1600, 180, 0.5, 0.4, 3, 0.1, at({ wet: 0.8 })); break;
        case 'emerge': m.hiss(160, 1400, 0.45, 0.5, 2, 0.6, at({ wet: 0.6 })); this.cry(w, f, 'roar'); break;
        case 'crack': m.play('olla', at({ vol: 0.8, rate: 0.5, wet: 0.6 })); m.play('crujido', at({ vol: 0.9, rate: 0.7 })); break;
        case 'molten': m.play('olla', at({ vol: 1, rate: 0.4, wet: 0.8 })); for (const d of [0, 0.08, 0.2]) m.play('astilla', at({ rate: 0.6, delay: d })); m.hiss(700, 3000, 1.2, 0.7, 0.8, 0.2, at({ wet: 0.5 })); this.cry(w, f, 'roar'); m.duck(0.2, 1.4); break;
        case 'mend': m.hiss(3200, 500, 1, 0.5, 1, 0.1, at({ wet: 0.4 })); m.play('metal', at({ vol: 0.5, rate: 0.5, delay: 0.5, wet: 0.6 })); break;
        case 'unmask': m.play('chapa', at({ vol: 0.8, rate: 0.7, wet: 0.5 })); m.hiss(5200, 900, 1.8, 0.8, 3, 0.3, at({ wet: 0.8, delay: 0.25 })); m.voice(70, 1.7, 0.6, 0.6, 1, at({ wet: 1, delay: 0.3 }), 0.6); m.duck(0.1, 2.4); break;
        case 'climb': this.rasp(0.5, at({ vol: 0.8, wet: 0.5 })); break;
        case 'respite': m.voice(150, 0.9, 0.3, 0.7, 0.3, at({ delay: 0.5 }), 0.6); break;
        case 'cry': m.voice(92, 1.5, 0.8, 1, 1, at({ wet: 0.7 }), 0.62); m.voice(139, 1.3, 0.4, 0.9, 1, at({ wet: 0.9, delay: 0.04 }), 0.6); m.tone(70, 32, 1.1, 0.7, 'sine', at({ wet: 0.5 })); m.duck(0.15, 1.6); if (w.allies.length) for (const d of [0.7, 0.9, 1.1]) m.play('madera', at({ vol: 0.6, rate: 1.1, delay: d, wet: 0.4 })); break;
        case 'furious': m.play('mazazo', at({ vol: 0.6, rate: 0.8, wet: 0.5 })); m.play('mazazo', at({ vol: 0.6, rate: 0.8, wet: 0.5, delay: 0.22 })); break;
        case 'noItem': case 'notYet': case 'noTarget': case 'full': m.play('cuero', at({ vol: 0.5, rate: 1.3 })); break;
        case 'swap': m.play('ropa', at({ vol: 0.6, rate: 1.3 })); break;
        case 'spill': m.play('monedas', at({ vol: 0.35, rate: 1.3 })); break;
        case 'found': m.play('ropa', at({ vol: 0.7 })); m.play('tintineo', at({ vol: 0.5, rate: 1.4, delay: 0.06 })); break;
        case 'use':
          if (e.item === 'xuthal') { for (const [i, hz] of [392, 494, 587, 784].entries()) m.tone(hz, hz, 0.7, 0.2, 'triangle', at({ delay: i * 0.09, wet: 0.8 })); } else if (e.item === 'veneno') m.hiss(2600, 1200, 0.4, 0.35, 3, 0.2, at());
          else if (e.item === 'loto') m.play('ropa', at({ vol: 0.9, rate: 1.2 }));
          else { m.hiss(300, 3600, 0.9, 0.6, 4, 0.7, at({ wet: 1 })); m.voice(66, 1.2, 0.5, 0.4, 1, at({ wet: 1 }), 1.2); m.duck(0.2, 1.4); }
          break;
        case 'asleep': m.play('blando', at({ vol: 0.7, delay: 0.25 })); m.play('cuero', at({ vol: 0.4, delay: 0.28 })); break;
        case 'dazed': this.cry(w, f, 'pain'); break;
        case 'fester': m.hiss(1700, 900, 0.12, 0.16, 2, 0.1, at()); break;
        case 'webbed': m.play('ropa', at({ vol: 0.9, rate: 0.7 })); m.hiss(2600, 1200, 0.35, 0.4, 2, 0.1, at()); break;
        case 'kneel': m.play('placa', at({ vol: 0.8, wet: 0.7 })); m.play('blando', at()); m.tone(92, 40, 1.8, 0.5, 'triangle', at({ wet: 0.8 })); m.duck(0.1, 3); break;
        case 'dodge': m.play('ropa', at({ vol: 0.6, rate: 1.2 })); m.hiss(500, 1200, 0.2, 0.25, 1, 0.4, at()); break;
        case 'grab': m.play('ropa', at({ vol: 0.9 })); m.play('puno', at({ vol: 0.4 })); break;
        case 'throw': case 'shove': m.play('ropa', at()); m.play('puno', at({ vol: 0.7, rate: 0.85 })); m.hiss(400, 1100, 0.26, 0.5, 1.2, 0.4, at()); this.cry(w, f, 'effort'); break;
        case 'exhausted': m.hiss(1100, 600, 0.55, 0.4, 2.5, 0.3, at()); break;
        case 'surrender': m.play('metal', at({ vol: 0.5, rate: 1.2, wet: 0.4 })); m.play('tintineo', at({ vol: 0.35, delay: 0.12 })); break;
        case 'flee': this.cry(w, f, 'pain'); break;
        case 'robbed': m.play('ropa', at({ vol: 0.6 })); m.play('monedas', at({ vol: 0.6, delay: 0.08 })); break;
        case 'alarm':
          if (w.level.id === 'caravana') m.voice(190, 0.7, 0.5, 1, 0.5, at({ wet: 0.5 }), 1.05);
          else for (const d of [0, 0.42, 0.84]) m.play('campana', at({ vol: 0.55, rate: 1.1, delay: d, wet: 0.6 }));
          break;
        case 'drink': for (const [i, hz] of [520, 430, 560].entries()) m.tone(hz * 0.6, hz, 0.09, 0.4, 'sine', at({ delay: i * 0.13 })); m.play('cuero', at({ vol: 0.4 })); break;
        case 'noWine': m.play('cuero', at({ vol: 0.5, rate: 1.3 })); break;
        case 'weaponBreak': this.steel(w, e.x, 1); m.play('tintineo', at({ delay: 0.09, rate: 0.7 })); m.play('tintineo', at({ delay: 0.2, rate: 0.9, vol: 0.6 })); break;
        case 'cast': m.hiss(500, 3200, 0.55, 0.45, 5, 0.7, at({ wet: 0.9 })); m.tone(140, 420, 0.5, 0.2, 'sawtooth', at({ wet: 0.9, low: 1400 }), 0.2); break;
        case 'blink': case 'vanish': m.hiss(3400, 260, 0.45, 0.6, 4, 0.05, at({ wet: 1 })); m.tone(880, 110, 0.4, 0.2, 'triangle', at({ wet: 1 })); break;
        case 'summon': m.voice(74, 1.4, 0.5, 0.3, 0.9, at({ wet: 1 }), 1.3); m.play('crujido', at({ vol: 0.6, rate: 0.5, wet: 1 })); break;
        case 'howl': for (const [i, p] of [340, 390, 300].entries()) this.howl(p, i * 0.35, at({ wet: 0.9 })); break;
        // Tu voz manda, y ellos contestan golpeando el escudo.
        case 'order': this.cry(w, f, 'roar'); if (w.allies.length) for (const d of [0.32, 0.5]) m.play('madera', at({ vol: 0.6, rate: 1.1, delay: d, wet: 0.4 })); break;
        case 'reinforced': m.play('mazazo', { vol: 0.45, rate: 0.9, wet: 0.7 }); this.cry(w, f, 'effort'); break;
        case 'signal': this.cry(w, f, 'roar'); break;
        case 'thud': m.play('madera', at({ rate: 0.75, wet: 0.4 })); m.play('tabla', at({ vol: 0.9 })); m.play('astilla', at({ vol: 0.5, rate: 0.7 })); break;
        case 'gateBreak': for (let i = 0; i < 6; i++) { m.play('tabla', at({ rate: 0.6 + i * 0.12, delay: i * 0.07, wet: 0.5 })); m.play('madera', at({ rate: 0.6, delay: i * 0.09, wet: 0.5 })); } m.play('crujido', at({ rate: 0.5, wet: 0.6 })); m.duck(0.1, 2); break;
        case 'wardHit': m.hiss(500, 2200, 0.6, 0.6, 0.7, 0.2, at({ wet: 0.3 })); m.play('astilla', at({ vol: 0.6 })); break;
        case 'wardLost': m.hiss(260, 1200, 2.2, 0.9, 0.5, 0.3, at({ wet: 0.5 })); for (let i = 0; i < 5; i++) m.play('tabla', at({ rate: 0.7, delay: 0.2 + i * 0.22 })); break;
        default: break;
      }
    }
  }

  private howl(pitch: number, delay: number, o: Touch): void {
    this.m.tone(pitch * 0.7, pitch * 1.5, 0.5, 0.2, 'triangle', { ...o, delay }, 0.2);
    this.m.tone(pitch * 1.5, pitch * 1.1, 1, 0.22, 'triangle', { ...o, delay: delay + 0.35 }, 0.12);
  }

  /** Lo que suena sin que pase nada: pisadas y el corazón cuando te queda poco. */
  tick(w: World): void {
    const { m } = this;
    const near = [w.hero, ...[...w.foes, ...w.allies].filter((f) => f.state === 'walk' && Math.abs(f.x - w.camX - 480) < 560).slice(0, 4)];
    const ground = DIRT.includes(w.level.id) ? 'hierba' : 'paso';
    for (const f of near) {
      const n = Math.floor(f.walked / STRIDE);
      const before = this.steps.get(f.id);
      this.steps.set(f.id, n);
      if (before === undefined || before === n) continue;
      const mine = f === w.hero;
      const soft = f.state === 'sneak' ? 0.3 : 1;
      if (f.kind === 'severed' || f.hidden || f.lift > 20) continue;
      if (f.kind === 'spider') { m.play('astilla', this.at(w, f.x, { vol: 0.16, rate: 2.2 })); continue; }
      if (f.kind === 'naga') { m.hiss(2400, 1400, 0.3, 0.12, 2, 0.4, this.at(w, f.x)); continue; }
      if (f.kind === 'iron') { m.play('mazazo', this.at(w, f.x, { vol: 0.4, rate: 0.55, wet: 0.3 })); m.play('chapa', this.at(w, f.x, { vol: 0.2, rate: 0.6 })); continue; }
      if (f.kind === 'wolf') { m.play('hierba', this.at(w, f.x, { vol: 0.12, rate: 1.5 })); continue; }
      m.play(ground, this.at(w, f.x, { vol: (mine ? 0.4 : 0.2) * soft, rate: f.kind === 'brute' || f.kind === 'ape' ? 0.7 : 1, wet: 0.2 }));
      if (ground === 'hierba' && mine) m.hiss(1800, 900, 0.07, 0.12 * soft, 0.8, 0.3, this.at(w, f.x));
    }
    if (this.steps.size > 60) this.steps.clear();
    const h = w.hero;
    if (w.phase === 'fight' && h.hp > 0 && h.hp < h.maxHp * 0.28 && m.now > this.beat) {
      this.beat = m.now + 0.85;
      for (const d of [0, 0.17]) { m.play('blando', { vol: d ? 0.5 : 0.75, rate: 1.1, delay: d, wet: 0 }); m.tone(120, 60, 0.1, 0.35, 'triangle', { delay: d, wet: 0 }); }
    }
    if (h.exhausted && m.now > this.pant) { this.pant = m.now + 0.75; m.hiss(900, 650, 0.4, 0.22, 2.5, 0.4, this.at(w, h.x)); }
  }
}
