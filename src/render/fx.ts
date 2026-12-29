import type { Fighter, Hurt, Kind, Order, Refusal, SimEvent, Snag, World } from '../sim/types';
import { FEEL, ITEMS, KINDS, RULES, WEAPONS } from '../sim/tuning';
import { isFighting } from '../sim/fighter';
import { VIEW_W } from '../sim/world';
import { beatOf, isWary } from '../sim/patterns';
import { glow, type Hue } from './blaze';
import { puff, PUFFS, splat, SPLATS, stampAt, type Smoke } from './brush';
import { shieldBits } from './puppet';
import { GROUND } from './scene';

interface Bit {
  x: number; y: number; vx: number; vy: number; floor: number;
  life: number; max: number; size: number; color: string;
  kind: 'blood' | 'spark' | 'dust' | 'chunk' | 'smoke' | 'burst' | 'wave' | 'guard' | 'piece' | 'water'; spin: number; turn: number; form: number;
  /** Un trozo pintado, y hacia dónde miraba. */
  img?: HTMLCanvasElement; face?: number; at?: { x: number; y: number };
}
/** Ya en el suelo: se pinta por debajo de quien pelea. */
const landed = (b: Bit): boolean => b.y >= b.floor && b.vy >= 0;
interface Stain { x: number; y: number; w: number; life: number; form: number; grow: number }
/** Hilo de sangre: puntos que vuelan a la vez y se pintan como un solo trazo. */
interface Strand { pts: { x: number; y: number; vx: number; vy: number }[]; life: number; size: number; floor: number }
interface Word { id: number; text: string; life: number; color: string; size?: number }

const rand = (a: number, b: number): number => a + Math.random() * (b - a);

/** Lo que cae de la grada. */
const GIFTS = { 1: 'La grada te tira vino. +1 trago', 2: 'La grada te tira algo', 3: '¡La grada, en pie!' } as const;
const CALLS: Partial<Record<Kind, string>> = { chief: '¡A mí los Cuervos!', knight: '¡Lanceros!', warlord: '¡Hermanos!', general: '¡Compañía, a mí!', outlaw: '¡Ahora, todos!', overlord: '¡Quemadla!', usurper: '¡Guardias!' };
/** A qué altura se golpea a quien va a ras de suelo. */
const LOW: Partial<Record<Kind, number>> = { wolf: 58, spider: 78 };
/** Por qué te ha entrado, en dos palabras. */
const WHY: Record<Hurt, string> = { front: 'Sin guardia', back: 'Por la espalda', open: 'A medio golpe', spent: 'Sin aliento', magic: 'No se para' };
/** Y al alargar la mano hacia algo que aún no se puede. */
const SNAGS: Record<Snag, string> = { far: 'Más cerca', deep: 'Más al fondo', keys: 'Hacen falta las llaves', foes: 'Antes, los que quedan en pie', later: 'Todavía no' };
const REFUSALS: Record<Refusal, string> = { shield: 'Rompe antes su escudo', boss: 'Solo cuando se tambalee', beast: 'No hay por dónde agarrar' };
const ORDERS: Record<Order, string> = { follow: '¡Conmigo!', charge: '¡Cargad!', hold: '¡Aguantad!' };

/** Todo lo que salta, salpica o se escribe en el aire. Solo adorno: nunca cambia el combate. */
export class Effects {
  private bits: Bit[] = [];
  private stains: Stain[] = [];
  private strands: Strand[] = [];
  readonly words: Word[] = [];
  readonly flashes = new Map<number, number>();
  /** Por qué lado te acaban de dar, y cuánto le queda al aviso (1 a 0). */
  readonly sting = { side: 1 as 1 | -1, k: 0 };

  clear(): void { this.bits = []; this.stains = []; this.strands = []; this.words.length = 0; this.flashes.clear(); this.sting.k = 0; }

  /** Cuántas partículas y cuánto destello, según los ajustes. */
  private much = 1;
  private bright = 1;

  private spray(kind: Bit['kind'], n: number, x: number, z: number, h: number, dir: number, power: number, color: string): void {
    const floor = GROUND + z;
    n = Math.round(n * this.much);
    for (let i = 0; i < n; i++) {
      const up = kind === 'smoke' ? rand(-2.6, -0.6) : kind === 'dust' ? rand(-1.4, -0.1) : rand(-6, -0.5) * Math.sqrt(power);
      this.bits.push({
        x: x + (kind === 'dust' && h < 12 ? rand(-34, 34) : rand(-6, 6)), y: floor - h + rand(-10, 10), floor: floor + rand(-6, 8),
        vx: dir * rand(0.5, 7) * power + rand(-1.4, 1.4), vy: up,
        life: 0, max: kind === 'spark' ? rand(9, 20) : kind === 'dust' || kind === 'smoke' ? rand(22, 46) : 90,
        size: kind === 'dust' || kind === 'smoke' ? rand(9, 20) : kind === 'chunk' ? rand(5, 13) : rand(1.6, 4.6),
        color, kind, spin: rand(-0.3, 0.3) * (kind === 'chunk' ? 1 : 0.08), turn: rand(0, 6.28), form: Math.floor(rand(0, 60)),
      });
    }
    if (this.bits.length > 420) this.bits.splice(0, this.bits.length - 420);
  }

  /** Fogonazo del choque. `tilt`: por dónde lo cruza el tajo. */
  private burst(hue: Hue, x: number, z: number, h: number, dir: number, size: number, tilt = rand(-0.6, 0.2)): void {
    if (this.bright <= 0) return;
    size *= this.bright;
    this.bits.push({ x, y: GROUND + z - h, vx: 0, vy: 0, floor: 0, life: 0, max: 8, size, color: hue, kind: 'burst', spin: 0, turn: dir < 0 ? Math.PI - tilt : tilt, form: 0 });
  }

  /** Golpe parado: una media luna de acero ante quien se cubre. Nada más en el juego se ve así. */
  private guard(x: number, z: number, h: number, dir: number, size: number): void {
    if (this.bright > 0) this.bits.push({ x, y: GROUND + z - h, vx: 0, vy: 0, floor: 0, life: 0, max: 13, size, color: 'steel', kind: 'guard', spin: 0, turn: dir > 0 ? Math.PI : 0, form: 0 });
  }

  /** Una pisada en el suelo mojado: dos o tres gotas, bajas. */
  splash(x: number, z: number, vx: number): void {
    const n = Math.min(3, Math.round(3 * this.much));
    for (let i = 0; i < n; i++) this.bits.push({ x: x + rand(-9, 12), y: GROUND + z - 1, floor: GROUND + z + rand(0, 4), vx: vx * 0.15 + rand(-1.5, 1.5), vy: rand(-2.5, -1.2), life: 0, max: 20, size: rand(1, 1.9), color: 'rgba(150,172,192,.55)', kind: 'water', spin: 0, turn: 0, form: 0 });
  }

  /** Un cuerpo que da contra el suelo. */
  land(x: number, z: number): void { this.spray('dust', 9, x, z, 4, 0, 1, 'dust'); }

  private strand(n: number, x: number, z: number, h: number, dir: number, power: number): void {
    for (let i = 0; i < n; i++) {
      const [vx, vy] = [dir * rand(3, 9) * power, rand(-6, 0.5) * power];
      this.strands.push({ size: rand(1.3, 2.7) * Math.sqrt(power), life: 0, floor: GROUND + z + rand(-4, 6), pts: Array.from({ length: 7 }, (_, k) => ({ x, y: GROUND + z - h, vx: vx * (1 - k * 0.09) + rand(-0.12, 0.12), vy: vy * (1 - k * 0.07) + rand(-0.12, 0.12) })) });
    }
    if (this.strands.length > 24) this.strands.splice(0, this.strands.length - 24);
  }

  private pool(x: number, z: number, w: number): void {
    this.stains.push({ x, y: GROUND + z + 2, w, life: 1500, form: Math.floor(rand(0, SPLATS)), grow: 0.25 });
  }

  /** Un cuarto del escudo sale dando vueltas y se queda en el suelo. */
  private piece(f: Fighter, p: ReturnType<typeof shieldBits>[number], dir: number, high: number): void {
    const x = p.x * (p.flip ? -1 : 1) * f.facing;
    this.bits.push({
      x: f.x + f.facing * 30 * KINDS[f.kind].scale + x, y: GROUND + f.z - high + p.y, vx: dir * rand(1.2, 3.4) + Math.sign(x) * rand(0.6, 2), vy: -rand(3, 6.5) + (p.y > 0 ? 2 : 0),
      floor: GROUND + f.z + rand(-6, 10), life: 0, max: 260 + rand(0, 60), size: p.size, color: '', kind: 'piece', spin: rand(0.05, 0.13) * (Math.sign(x) || 1), turn: 0.06, form: 0,
      img: p.img, face: f.facing * (p.flip ? -1 : 1), at: { x: p.x / p.size, y: p.y / p.size },
    });
  }

  private say(id: number, text: string, color = '#f0dcb8', size?: number): void {
    const old = this.words.findIndex((w) => w.id === id);
    if (old >= 0) this.words.splice(old, 1);
    this.words.push({ id, text, life: size ? 70 : 95, color, size });
  }

  handle(w: World, events: readonly SimEvent[]): void {
    this.much = w.tuning.particles;
    this.bright = w.tuning.flash;
    for (const e of events) {
      if (e.type === 'erupt') {
        if (e.kind === 'lotus') { this.spray('smoke', 18, e.x, e.z, 40, 0, 1.6, 'lotus'); continue; }
        if (e.kind === 'blaze') { this.spray('spark', 22, e.x, e.z, 14, 0, 1.6, '#ffb25a'); this.spray('smoke', 8, e.x, e.z, 16, 0, 1, 'soot'); continue; }
        const green = e.kind === 'serpent';
        if (e.kind === 'arrows' || e.kind === 'quake') { this.spray(e.kind === 'quake' ? 'chunk' : 'dust', 10, e.x, e.z, 10, 0, 1, e.kind === 'quake' ? '#5b463c' : 'dust'); continue; }
        this.spray('spark', 14, e.x, e.z, 14, 0, 1.6, green ? '#b8f08a' : '#d8ff9a');
        this.spray('smoke', 8, e.x, e.z, 16, 0, 1, 'witch');
        continue;
      }
      if (!('id' in e)) continue;
      const who = e.id === 0 ? w.hero : [...w.foes, ...w.allies].find((f) => f.id === e.id);
      const kind = who?.kind ?? 'guard';
      const chest = (LOW[kind] ?? 112) * KINDS[kind].scale;
      switch (e.type) {
        case 'hit': {
          this.flashes.set(e.id, Math.min(1, (e.heavy ? 1 : 0.8) * this.bright));
          if (e.id === 0) { this.sting.side = e.dir > 0 ? -1 : 1; this.sting.k = 1; if (e.how && w.hero.hp > 0) this.say(0, WHY[e.how], '#e0b49c', 17); }
          // Donde el filo toca el cuerpo, no a medio camino: así no tapa a quien pega.
          const edge = (who?.x ?? e.x) - e.dir * 12 * KINDS[kind].scale;
          this.burst('steel', edge, e.z, chest, e.dir, e.heavy ? FEEL.burst.heavy : FEEL.burst.light, tilt(w, e.from));
          this.spray('spark', e.heavy ? 8 : 4, edge, e.z, chest, e.dir, 1, '#ffe2b0');
          // El golpe empuja: lo que salta va con el herido, no con quien pega.
          const far = edge + e.dir * 20;
          // Los muertos no sangran: se deshacen en polvo.
          if (kind === 'severed') { this.spray('smoke', e.heavy ? 9 : 5, far, e.z, chest, e.dir * 0.4, 1, 'witch'); this.spray('spark', 12, far, e.z, chest, e.dir, 1.2, '#c4f09a'); break; }
          // El de hierro sangra metal fundido; el del anillo es hueso y polvo; la araña, caparazón.
          if (kind === 'iron') { this.spray('spark', e.heavy ? 34 : 18, far, e.z, chest, e.dir, 1.5, '#ffb050'); this.spray('chunk', e.heavy ? 9 : 4, far, e.z, chest, e.dir, 1, '#4a4642'); break; }
          if (kind === 'fiend' || kind === 'spider') { const bone = kind === 'fiend'; this.spray('smoke', e.heavy ? 8 : 4, far, e.z, chest - 40, e.dir * 0.4, 1, bone ? 'soot' : 'gore'); this.spray('chunk', e.heavy ? 12 : 6, far, e.z, chest - 40, e.dir, 1, bone ? '#a08a62' : '#2c2022'); break; }
          // Entre las escamas apenas entra.
          if (kind === 'naga' && e.damage < w.tuning.lightDamage * RULES.scales * 1.1) { this.spray('spark', 9, e.x, e.z, chest, -e.dir, 0.9, '#d8e0a0'); this.spray('blood', 3, far, e.z, chest, e.dir, 0.6, '#5e0c0c'); break; }
          // De frente y entero, el acero se lleva casi todo.
          if (who && isWary(who) && !e.heavy && e.by === 'hero' && e.damage < w.tuning.lightDamage * WEAPONS[w.weapon].damage * RULES.waryHurt * 1.1) { this.spray('spark', 10, e.x, e.z, chest, -e.dir, 0.9, '#ffe2b0'); break; }
          if (kind === 'undead') { this.spray('smoke', e.heavy ? 9 : 4, far, e.z, chest, e.dir * 0.4, 1, 'ash'); this.spray('chunk', e.heavy ? 9 : 4, far, e.z, chest, e.dir, 0.9, '#8a7a58'); break; }
          this.spray('blood', e.heavy ? 20 : 8, far, e.z, chest, e.dir, e.heavy ? 1.35 : 0.8, '#5e0c0c');
          this.spray('dust', e.heavy ? 4 : 2, far, e.z, chest, e.dir * 0.9, 1, 'gore');
          this.strand(e.heavy ? 4 : 1, far, e.z, chest, e.dir, e.heavy ? 1.3 : 0.8);
          break;
        }
        case 'block':
        {
          const front = (who?.x ?? e.x) - e.dir * 40 * KINDS[kind].scale;
          this.guard(front, e.z, chest, e.dir, e.heavy ? 1.35 : 1);
          this.burst('fire', front - e.dir * 6, e.z, chest, -e.dir, FEEL.burst.block * (e.heavy ? 1.3 : 1));
          this.spray('spark', e.heavy ? 20 : 12, front, e.z, chest, -e.dir, e.heavy ? 1.3 : 1, '#ffd890');
          if (e.heavy) this.spray('dust', 5, who?.x ?? e.x, e.z, 4, e.dir, 1, 'dust');
          break;
        }
        case 'clang':
        {
          const front = (who?.x ?? e.x) - e.dir * 34 * KINDS[kind].scale;
          this.guard(front, e.z, chest - 14, e.dir, e.heavy ? 1.2 : 0.85);
          this.burst('fire', front, e.z, chest - 14, -e.dir, FEEL.burst.clang * (e.heavy ? 1.3 : 1));
          this.spray('spark', e.heavy ? 20 : 12, front, e.z, chest - 14, -e.dir, 1.2, '#ffd890');
          if (e.heavy) this.spray('chunk', 5, front, e.z, chest - 14, -e.dir, 0.8, '#5a3d2c');
          break;
        }
        case 'guardBreak':
          this.burst('fire', e.x, e.z, chest, e.dir, 150);
          this.spray('spark', 26, e.x, e.z, chest, e.dir, 1.4, '#ff9a5a');
          this.say(e.id, 'Guardia rota', '#ff9a6a');
          break;
        case 'shieldBreak':
          this.spray('chunk', 14, e.x, e.z, chest - 10, e.dir, 1.2, '#7a5636');
          if (who) for (const p of shieldBits(who, w.level.id)) this.piece(who, p, e.dir, chest - 14);
          this.spray('spark', 20, e.x, e.z, chest, e.dir, 1.4, '#ffd890');
          this.say(e.id, 'Escudo roto');
          break;
        case 'finisher':
          this.flashes.set(e.id, 1);
if (kind === 'undead') { this.spray('smoke', 16, e.x, e.z, chest - 26, 0, 1, 'ash'); break; }
          this.spray('blood', 46, e.x + w.hero.facing * 22, e.z, chest - 26, w.hero.facing, 1.7, '#640d0c');
          this.spray('dust', 7, e.x + w.hero.facing * 22, e.z, chest - 26, w.hero.facing * 0.5, 1, 'gore');
          this.strand(8, e.x + w.hero.facing * 22, e.z, chest - 26, w.hero.facing, 1.6);
          this.pool(e.x + w.hero.facing * 30, e.z, 92);
          break;
        // El polvo, al tocar el suelo: lo pone `land`.
        case 'throw': case 'fall': break;
        case 'dodge':
          this.spray('dust', 6, e.x, e.z, 3, 0, 1, 'dust');
          break;
        case 'exhausted': if (e.id === 0) this.say(0, 'Sin aliento', '#ff9a6a'); break;
        case 'doubt': this.say(e.id, 'Duda'); break;
        case 'flee': this.say(e.id, 'Huye'); break;
        case 'surrender': this.say(e.id, 'Se rinde'); break;
        case 'mercy': this.say(0, kind === 'naga' ? 'Fuera de mi trono' : 'Vete'); break;
        case 'alarm': this.say(e.id, '¡Ahí está!', '#ff9a6a'); break;
        case 'robbed':
          this.spray('spark', 10, e.x, e.z, chest - 30, 0, 0.8, '#ffd76a');
          this.say(e.id, 'Bolsa robada', '#ffd76a');
          break;
        case 'drink': this.say(0, `Vino: +${RULES.wineHeal} de vida`, '#e88a7a'); break;
        case 'drunk': this.say(0, 'El suelo se mueve', '#e88a7a'); break;
        case 'sated': this.say(0, 'Estás entero', '#c5a988'); break;
        case 'spilt': this.say(0, 'Te cortan el trago', '#ff9a6a'); break;
        case 'coins': this.say(0, `+${e.gold} de oro`, '#ffd76a'); break;
        case 'noWine': this.say(0, 'No queda vino', '#c5a988'); break;
        case 'weaponBreak':
          this.spray('chunk', 14, e.x + w.hero.facing * 40, e.z, chest, w.hero.facing, 1, '#8a8078');
          this.say(0, 'Arma rota', '#ff9a6a');
          break;
        case 'collapse': this.spray('dust', 10, e.x, e.z, 10, 0, 1, 'ash'); break;
        case 'summon':
          if (kind === 'undead') this.spray('smoke', 16, e.x, e.z, 12, 0, 1, 'witch');
          else this.say(e.id, CALLS[kind] ?? '¡A mí!', '#f0dcb8');
          break;
        case 'blink': case 'vanish': this.spray('smoke', 22, e.x, e.z, chest - 30, 0, 1, 'witch'); break;
        case 'cast': this.spray('spark', 12, e.x, e.z, chest + 40, 0, 1, '#c4f09a'); break;
        case 'shove': this.spray('dust', 9, e.x, e.z, 8, 0, 1, 'dust'); break;
        case 'howl': this.say(e.id, '¡Lobos!', '#f0dcb8'); break;
        // Lo dicen los tres a la vez: la voz no delata a nadie.
        case 'pattern': if (e.shout) for (const o of who && beatOf(who)?.mirror ? w.foes.filter((q) => q === who || (q.illusion && isFighting(q))) : [e]) this.say(o.id, e.shout, '#ffd76a', 21); break;
        case 'early': this.say(0, 'Demasiado pronto', '#e0b49c', 17); break;
        case 'wheel': this.spray('spark', 10, e.x, e.z, 100, 0, 1, '#ffd890'); break;
        case 'caught': this.spray('spark', 8, e.x, e.z, 100, 0, 0.8, '#ffd890'); break;
        case 'returned': this.burst('fire', e.x, e.z, 104, e.id === 0 ? 1 : -1, FEEL.burst.heavy * 1.3); this.spray('spark', 22, e.x, e.z, 104, 0, 1.4, '#ffd76a'); break;
        case 'bare': this.say(e.id, '¡Ahora!', '#b9e08a', 24); this.spray('dust', 12, e.x, e.z, 8, 0, 1, 'dust'); break;
        case 'order': this.say(0, ORDERS[w.order], '#ffd76a'); break;
        case 'reinforced': this.say(e.id, '¡Por el rey!', '#ffd76a'); break;
        case 'signal': if (e.id > 0) this.say(e.id, '¡Arqueros!', '#ff9a6a'); break;
        case 'fallen': this.say(e.id, 'Ha caído', '#ff9a6a'); break;
        case 'thud': this.spray('chunk', 5, e.x, e.z, chest, -1, 0.8, '#6b4630'); this.spray('dust', 3, e.x, e.z, 60, -1, 0.7, 'dust'); break;
        case 'gateBreak': for (const z of [10, 50, 95]) { this.spray('chunk', 22, e.x, z, 110, 1, 1.5, '#5a3d2c'); this.spray('dust', 10, e.x, z, 40, 0, 1.4, 'dust'); } break;
        case 'wardHit': case 'wardLost': this.spray('spark', 16, e.x, e.z, 60, 0, 1.4, '#ffb45a'); this.spray('smoke', 6, e.x, e.z, 90, 0, 1, 'soot'); break;
        case 'fiend': this.spray('smoke', 34, e.x, e.z, 14, 0, 1.6, 'soot'); this.spray('spark', 18, e.x, e.z, 20, 0, 1.4, '#ff6a5a'); break;
        case 'lurk': this.spray('smoke', 14, e.x, e.z, 34, 0, 1, 'soot'); break;
        case 'emerge': this.spray('smoke', 12, e.x, e.z, 12, 0, 1.1, 'soot'); this.spray('dust', 6, e.x, e.z, 4, 0, 1, 'dust'); break;
        case 'crack': this.flashes.set(e.id, 0.7); this.spray('chunk', 12, e.x, e.z, 130, 0, 1.2, '#4a4642'); this.spray('spark', 16, e.x, e.z, 130, 0, 1.4, '#ffb050'); this.say(e.id, 'Se agrieta', '#ffb878'); break;
        case 'molten': this.flashes.set(e.id, 1); this.burst('fire', e.x, e.z, 130, 1, 240); this.spray('chunk', 24, e.x, e.z, 130, 0, 1.6, '#4a4642'); this.spray('spark', 40, e.x, e.z, 130, 0, 2, '#ffb050'); this.say(e.id, 'Sangra hierro', '#ffb050'); break;
        case 'mend': if (kind === 'priest') { this.spray('spark', 22, e.x, e.z, chest, 0, 1.2, '#c4f09a'); this.say(e.id, 'Set responde', '#c4f09a'); break; } this.spray('smoke', 14, e.x, e.z, 120, 0, 1, 'ash'); this.say(e.id, 'El hierro se cierra', '#c5b8a8'); break;
        case 'unmask': this.flashes.set(e.id, 1); this.burst('witch', e.x, e.z, 120, 1, 230); this.spray('smoke', 30, e.x, e.z, 90, 0, 1.3, 'witch'); this.spray('chunk', 18, e.x, e.z, 110, 0, 1.4, '#b88a3a'); this.say(0, '¡Ka nama kaa lajerama!', '#ffd76a'); break;
        case 'climb': this.spray('dust', 7, e.x, e.z, 6, 0, 1, 'dust'); break;
        case 'respite': this.say(0, 'Recobras el aliento. +1 trago', '#ffd9a0'); break;
        case 'cry':
          this.bits.push({ x: e.x, y: GROUND + e.z - 96, vx: 0, vy: 0, floor: 0, life: 0, max: 34, size: RULES.cryRadius, color: 'fire', kind: 'wave', spin: 0, turn: 0, form: 0 });
          this.spray('dust', 16, e.x, e.z, 4, 0, 1.6, 'dust');
          this.say(0, '¡CROM!', '#ffd76a');
          break;
        case 'furious': this.say(0, 'La sangre hierve', '#ff9a6a'); break;
        case 'cantDrink': this.say(0, 'Ahora no puedes beber', '#ff9a6a'); break;
        case 'notYet': this.say(0, 'Aún no', '#c5a988'); break;
        case 'noItem': this.say(0, 'No llevas nada', '#c5a988'); break;
        case 'noTarget': this.say(0, 'No hay nadie a tiro', '#c5a988'); break;
        case 'snag': this.say(0, SNAGS[e.why], '#d8c3a0', 19); break;
        case 'refused': this.say(e.id, REFUSALS[e.why], '#c5a988'); break;
        case 'swap': this.say(0, `A mano: ${ITEMS[e.item].short}`, '#ffd9a0'); break;
        case 'took':
          if (e.kind === 'fire') { this.spray('smoke', 18, e.x, 0, 150, 0, 1.2, 'ash'); this.spray('spark', 14, e.x, 0, 150, 0, 1, '#b8f090'); break; }
          if (e.kind === 'engine') { this.spray('dust', 22, e.x, 0, 30, 0, 1.4, 'dust'); this.spray('chunk', 6, e.x, 0, 90, 1, 1, '#5a3d2c'); this.say(0, '¡Fuego!', '#ffd76a'); break; }
          if (e.kind === 'stair') { this.spray('spark', 24, e.x, 0, 120, 0, 1.3, '#ffd76a'); this.say(0, '¡La muralla es nuestra!', '#ffd76a'); break; }
          if (e.kind === 'bar') { this.spray('dust', 14, e.x, 0, 120, 0, 1, 'dust'); this.say(0, 'Atrancada', '#ffd76a'); break; }
          if (e.kind === 'armour') { this.burst('steel', e.x, 20, 110, 1, 190); this.say(0, `Armadura: +${RULES.armourHp} de vida y escudo`, '#ffd76a'); break; }
          if (e.kind === 'grave') { for (const d of [-60, 0, 60]) this.spray('dust', 14, e.x + d, 4, 12, 0, 1.6, 'dust'); this.spray('smoke', 16, e.x, 0, 20, 0, 1.1, 'witch'); this.say(0, 'Descansad', '#ffd76a'); break; }
          if (e.kind === 'loyal') { this.spray('dust', 14, e.x, 0, 90, 0, 1, 'dust'); break; }
          if (e.kind === 'mirror') { this.burst('steel', e.x, 0, 70, 1, 260); this.spray('spark', 40, e.x, 0, 70, 0, 1.7, '#ffe9b0'); this.say(0, 'Mírate', '#ffd76a'); break; }
          if (e.kind === 'heart') { this.spray('spark', 40, e.x, 0, 120, 0, 1.6, '#ff7a6a'); this.say(0, '¡El Corazón del Elefante!', '#ff9a8a'); break; }
          if (e.kind === 'cell') { this.spray('dust', 14, e.x, 0, 20, 0, 1.2, 'dust'); this.say(0, '¡Fuera de ahí!', '#ffd76a'); break; }
          this.spray('spark', e.gold ? 14 : 34, e.x, e.z, 60, 0, e.gold ? 1 : 1.5, '#ffd76a');
          this.say(0, e.gold ? `+${e.gold} de oro` : e.kind === 'gear' ? 'Lo tuyo, de vuelta' : '¡La paga es tuya!', '#ffd76a');
          break;
        case 'keys': this.spray('spark', 16, e.x, e.z, 90, 0, 1, '#ffd76a'); this.say(0, '¡Las llaves!', '#ffd76a'); break;
        case 'crash': this.spray('chunk', 26, e.x, 0, 300, 0, 1.6, '#6b645c'); this.spray('dust', 16, e.x, 0, 280, 0, 1.6, 'dust'); break;
        case 'turned': this.say(0, '¡Tirad!', '#ffd76a'); break;
        case 'climbs': this.spray('smoke', 14, e.x, e.z, 12, 0, 1, 'witch'); this.spray('dust', 8, e.x, e.z, 6, 0, 1, 'dust'); break;
        case 'sworn': this.say(e.id, '¡Por el rey!', '#ffd76a'); break;
        case 'quiet': break;
        case 'riot': this.say(e.id, '¡Con el cimmerio!', '#ffd76a'); break;
        case 'raised': this.spray('spark', 22, e.x, e.z, 20, 0, 1.3, '#b8f090'); this.say(e.id, 'Lo levanta el fuego', '#b8f090'); break;
        case 'doused': this.spray('smoke', 9, w.hero.x + w.hero.facing * 50, e.z, 60, 0, 1, 'ash'); if ((w.ward?.fire ?? 0) <= 0) this.say(0, 'Fuego apagado', '#cfe0ee'); break;
        case 'slipped': case 'wall': break;
        case 'warns': this.say(e.id, w.level.id === 'callejon' ? '¡Al capitán!' : '¡A mí!', '#ff9a6a'); break;
        case 'splash':
          // Desde el borde, hacia abajo: el agua asoma por detrás del pretil.
          this.spray('spark', 26, e.x, 0, 14, 0, 1.7, '#cfe6f2'); this.spray('smoke', 10, e.x, 0, 8, 0, 1.2, 'ash');
          this.say(0, '¡Al río!', '#cfe6f2');
          break;
        case 'gift': this.spray('spark', 26, e.x, e.z, 150, 0, 1.3, '#ffd76a'); this.say(0, GIFTS[e.gift], '#ffd76a'); break;
        case 'freed': this.say(e.id, 'Contigo, cimmerio', '#ffd76a'); break;
        case 'bored': this.say(0, 'La grada se aburre: otro lobo', '#ff9a6a'); break;
        case 'found': this.spray('spark', 12, e.x, e.z, 14, 0, 0.9, '#ffd76a'); this.say(0, `Encuentras: ${ITEMS[e.item].name}`, '#ffd76a'); break;
        case 'spill': this.spray('spark', 6, e.x, e.z, 30, 0, 0.7, '#ffd76a'); break;
        case 'full': this.say(0, 'No te cabe más', '#c5a988'); break;
        case 'use':
          this.say(0, ITEMS[e.item].scroll ? `−${RULES.toll} de vida` : ITEMS[e.item].name, ITEMS[e.item].scroll ? '#b8f08a' : '#ffd9a0');
          if (e.item === 'xuthal') { this.burst('steel', e.x, e.z, 120, 1, 210); this.spray('spark', 34, e.x, e.z, 110, 0, 1.4, '#ffd76a'); } else if (e.item === 'veneno') this.spray('spark', 10, e.x + w.hero.facing * 50, e.z, 110, 0, 0.6, '#9ad86a');
          else if (ITEMS[e.item].scroll) { this.burst('witch', e.x, e.z, 176, 1, 260); this.spray('spark', 30, e.x, e.z, 170, 0, 1.7, '#c4f09a'); this.spray('smoke', 10, e.x, e.z, 170, 0, 1, 'witch'); }
          break;
        case 'asleep': this.spray('smoke', 5, e.x, e.z, 60, 0, 0.8, 'lotus'); this.say(e.id, 'Se duerme', '#c9a8da'); break;
        case 'dazed': this.say(e.id, 'Se tambalea', '#c9a8da'); break;
        case 'fester': this.spray('blood', 3, e.x, e.z, chest, 0, 0.5, '#3f5a18'); this.spray('spark', 3, e.x, e.z, chest, 0, 0.5, '#9ad86a'); break;
        case 'webbed': this.say(0, 'Enredado: rueda para soltarte', '#e8e2d2'); break;
        case 'death': if (kind === 'fiend') { this.spray('smoke', 34, e.x, e.z, 50, 0, 1.3, 'soot'); this.spray('chunk', 18, e.x, e.z, 60, 0, 1.2, '#a08a62'); break; } if (kind === 'iron') { this.spray('spark', 44, e.x, e.z, 110, 0, 1.8, '#ffb050'); this.spray('smoke', 18, e.x, e.z, 90, 0, 1.2, 'ash'); break; } if (kind === 'spider') { this.spray('chunk', 16, e.x, e.z, 60, 0, 1.2, '#2c2022'); this.spray('smoke', 8, e.x, e.z, 50, 0, 1, 'gore'); break; } if (kind === 'severed') { this.spray('smoke', 26, e.x, e.z, 60, 0, 1.2, 'witch'); this.spray('spark', 20, e.x, e.z, 60, 0, 1.4, '#c4f09a'); break; } if (kind !== 'undead' && !KINDS[kind].still) this.pool(e.x, e.z, 74); break;
        case 'behead':
          this.flashes.set(e.id, 1);
          this.burst('witch', e.x, e.z, 165, 1, 190);
          this.spray('spark', 34, e.x, e.z, 165, 0, 1.8, '#c4f09a');
          this.spray('smoke', 18, e.x, e.z, 160, 0, 1.2, 'witch');
          this.say(e.id, '¡No basta con eso!', '#c4f09a');
          break;
        case 'rise': case 'swing': case 'grab': case 'kneel': break;
      }
    }
  }

  step(): void {
    for (const b of this.bits) {
      b.life++;
      b.turn += b.spin;
      if (b.kind === 'burst' || b.kind === 'wave' || b.kind === 'guard') continue;
      if (b.kind === 'dust' || b.kind === 'smoke') { b.x += b.vx * 0.5; b.y += b.vy; b.vx *= 0.94; b.vy *= 0.95; b.size += 0.45; continue; }
      if (b.y >= b.floor && b.vy >= 0) {
        if (b.kind === 'water') b.life = b.max;
        else if (b.kind === 'blood') {
          if (b.form % 2) this.stains.push({ x: b.x, y: b.floor, w: b.size * rand(3, 9), life: 1500, form: b.form % SPLATS, grow: 1 });
          b.life = b.max;
        } else { b.vx *= 0.7; b.vy = 0; b.y = b.floor; b.spin *= 0.6; }
        continue;
      }
      b.x += b.vx;
      b.y += b.vy;
      b.vy += b.kind === 'spark' ? 0.12 : 0.42;
      b.vx *= 0.985;
    }
    this.bits = this.bits.filter((b) => b.life < b.max);
    for (const s of this.strands) {
      s.life++;
      for (const p of s.pts) { if (p.y >= s.floor && p.vy > 0) continue; p.x += p.vx; p.y += p.vy; p.vy += 0.4; p.vx *= 0.985; }
    }
    this.strands = this.strands.filter((s) => s.life < 17);
    for (const s of this.stains) { s.life--; s.grow = Math.min(1, s.grow + 0.012); }
    this.stains = this.stains.filter((s) => s.life > 0).slice(-150);
    this.sting.k = this.sting.k < 0.04 ? 0 : this.sting.k * 0.94;
    this.dim();
    for (let i = this.words.length - 1; i >= 0; i--) if (--this.words[i]!.life <= 0) this.words.splice(i, 1);
  }

  private dim(): void {
    for (const [id, v] of this.flashes) { if (v < 0.08) this.flashes.delete(id); else this.flashes.set(id, v * 0.72); }
  }

  /** Durante la pausa de impacto: los destellos se apagan, para que se vea el golpe, y las chispas apenas avanzan. */
  hold(): void {
    this.dim();
    for (const b of this.bits) {
      if (b.kind === 'burst' || b.kind === 'guard') b.life++;
      else if (b.kind === 'spark') { b.x += b.vx * 0.25; b.y += b.vy * 0.25; }
    }
    this.bits = this.bits.filter((b) => b.life < b.max);
  }

  drawGround(ctx: CanvasRenderingContext2D, camX: number): void {
    for (const s of this.stains) {
      const x = s.x - camX;
      if (x < -80 || x > VIEW_W + 80) continue;
      ctx.globalAlpha = Math.min(0.82, s.life / 300);
      stampAt(ctx, splat(s.form), x, s.y, s.w * s.grow, s.w * 0.42 * s.grow);
    }
    for (const b of this.bits) if (b.kind === 'piece' && landed(b)) this.shieldPiece(ctx, b, camX);
    ctx.globalAlpha = 1;
  }

  drawAir(ctx: CanvasRenderingContext2D, camX: number): void {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const b of this.bits) {
      if (b.kind !== 'dust' && b.kind !== 'smoke') continue;
      const k = b.life / b.max;
      ctx.globalAlpha = Math.min(1, k * 6) * (1 - k) * (b.color === 'dust' ? 0.42 : b.color === 'gore' ? 0.6 : 0.75);
      stampAt(ctx, puff(b.color as Smoke, b.form % PUFFS), b.x - camX, b.y, b.size * 3.4, b.size * (b.color === 'dust' ? 1.7 : 2.5), b.color === 'dust' ? 0 : b.turn);
    }
    for (const s of this.strands) this.thread(ctx, s, camX);
    for (const b of this.bits) {
      if (b.kind === 'blood' || b.kind === 'water') this.drop(ctx, b, camX);
      else if (b.kind === 'chunk') this.shard(ctx, b, camX);
      else if (b.kind === 'piece' && !landed(b)) this.shieldPiece(ctx, b, camX);
    }
    ctx.globalAlpha = 1;
    // Lo que da luz va al final, encima de todo.
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.bits) {
      if (b.kind !== 'spark') continue;
      const k = 1 - b.life / b.max;
      const [x, long] = [b.x - camX, 3.6 * k + 0.8];
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = 0.3 * k; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x, b.y); ctx.lineTo(x - b.vx * long, b.y - b.vy * long); ctx.stroke();
      ctx.globalAlpha = k; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, b.y); ctx.lineTo(x - b.vx * long * 0.6, b.y - b.vy * long * 0.6); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    for (const b of this.bits) if (b.kind === 'burst') this.clash(ctx, b, camX); else if (b.kind === 'wave') this.shout(ctx, b, camX); else if (b.kind === 'guard') this.crescent(ctx, b, camX);
  }

  /** Gota: cabeza redonda, cola fina y un brillo. */
  private drop(ctx: CanvasRenderingContext2D, b: Bit, camX: number): void {
    const x = b.x - camX;
    const v = Math.hypot(b.vx, b.vy) || 1;
    const r = b.size * 0.62;
    const [nx, ny] = [(-b.vy / v) * r, (b.vx / v) * r];
    const long = 1.4 + r / v;
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.arc(x, b.y, r, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + nx, b.y + ny); ctx.lineTo(x - b.vx * long, b.y - b.vy * long); ctx.lineTo(x - nx, b.y - ny); ctx.fill();
    if (b.size < 2.6) return;
    ctx.fillStyle = 'rgba(214,84,64,.34)';
    ctx.beginPath(); ctx.arc(x - r * 0.3, b.y - r * 0.35, r * 0.34, 0, 7); ctx.fill();
  }

  private thread(ctx: CanvasRenderingContext2D, s: Strand, camX: number): void {
    ctx.globalAlpha = Math.min(1, (17 - s.life) / 9);
    const n = s.pts.length;
    for (const [col, wide, lift] of [['#38060a', 1.15, 0], ['#6e100f', 0.6, -0.4]] as const) {
      ctx.strokeStyle = col;
      for (let i = 1; i < n; i++) {
        const [p, q] = [s.pts[i - 1]!, s.pts[i]!];
        // Más gruesa en el centro; al estirarse, adelgaza.
        const stretch = Math.max(1, Math.hypot(p.x - q.x, p.y - q.y) / 9);
        ctx.lineWidth = Math.max(0.6, (s.size * wide * (0.4 + Math.sin((i / n) * Math.PI))) / Math.sqrt(stretch));
        ctx.beginPath(); ctx.moveTo(p.x - camX, p.y + lift); ctx.lineTo(q.x - camX, q.y + lift); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  private shieldPiece(ctx: CanvasRenderingContext2D, b: Bit, camX: number): void {
    const { img, at } = b;
    if (!img || !at) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (b.max - b.life) / 40);
    ctx.translate(b.x - camX, b.y);
    // En el suelo queda tumbado.
    if (landed(b)) ctx.scale(1, 0.42);
    ctx.rotate(b.turn);
    ctx.scale(b.size * (b.face ?? 1), b.size);
    ctx.drawImage(img, -img.width / 2 - at.x, -img.height / 2 - at.y);
    ctx.restore();
  }

  /** Astilla o cascote: tres caras, una a la luz. */
  private shard(ctx: CanvasRenderingContext2D, b: Bit, camX: number): void {
    const [w, h] = [b.size * 0.62, b.size * (0.2 + (b.form % 4) * 0.07)];
    ctx.save();
    ctx.translate(b.x - camX, b.y);
    ctx.rotate(b.turn);
    ctx.globalAlpha = Math.min(1, (b.max - b.life) / 20);
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.moveTo(-w, h * 0.2); ctx.lineTo(-w * 0.3, -h); ctx.lineTo(w, -h * 0.3); ctx.lineTo(w * 0.5, h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(8,5,8,.5)';
    ctx.beginPath(); ctx.moveTo(-w, h * 0.2); ctx.lineTo(w, -h * 0.1); ctx.lineTo(w * 0.5, h); ctx.fill();
    ctx.fillStyle = 'rgba(255,222,180,.4)';
    ctx.beginPath(); ctx.moveTo(-w * 0.8, 0); ctx.lineTo(-w * 0.3, -h); ctx.lineTo(w, -h * 0.3); ctx.lineTo(-w * 0.2, -h * 0.5); ctx.fill();
    ctx.restore();
  }

  /** El grito: ondas de aire caliente que salen del pecho y corren hasta los bordes. */
  private shout(ctx: CanvasRenderingContext2D, b: Bit, camX: number): void {
    const x = b.x - camX;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const k = b.life / b.max - i * 0.09;
      if (k <= 0 || k >= 1) continue;
      const r = 40 + (1 - (1 - k) ** 2) * b.size;
      for (const [wide, a] of [[26, 0.1], [9, 0.22], [2.5, 0.5]] as const) {
        ctx.strokeStyle = `rgba(255,190,110,${a * (1 - k) * (1 - i * 0.18)})`;
        ctx.lineWidth = wide * (1 - k * 0.6);
        ctx.beginPath(); ctx.ellipse(x, b.y, r, r * 0.42, 0, 0, 7); ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    glow(ctx, x, b.y - 30, 300 * (1 - b.life / b.max) + 60, 220, 0.7 * (1 - b.life / b.max));
  }

  /** La media luna del golpe parado: se abre deprisa y se apaga. */
  private crescent(ctx: CanvasRenderingContext2D, b: Bit, camX: number): void {
    const k = b.life / b.max;
    const open = 1 - (1 - k) ** 3;
    const [rx, ry] = [(20 + open * 12) * b.size, (44 + open * 20) * b.size];
    ctx.save();
    ctx.translate(b.x - camX, b.y);
    ctx.rotate(b.turn);
    ctx.globalCompositeOperation = 'lighter';
    for (const [wide, a, rgb] of [[15, 0.16, '255,206,140'], [6, 0.42, '236,240,255'], [2.2, 0.95, '255,255,255']] as const) {
      ctx.strokeStyle = `rgba(${rgb},${a * (1 - k) * Math.min(1, this.bright)})`;
      ctx.lineWidth = wide * (1 - k * 0.7) * b.size;
      ctx.beginPath(); ctx.ellipse(-rx * 0.6, 0, rx, ry, 0, -1.15, 1.15); ctx.stroke();
    }
    ctx.restore();
  }

  /** Choque: un fogonazo y el tajo que lo cruza. */
  private clash(ctx: CanvasRenderingContext2D, b: Bit, camX: number): void {
    const k = b.life / b.max;
    const x = b.x - camX;
    const hue = b.color as Hue;
    glow(ctx, x, b.y, b.size * (0.7 + k * 0.6), b.size * (0.6 + k * 0.5), 0.75 * (1 - k), hue);
    ctx.save();
    ctx.translate(x, b.y);
    ctx.rotate(b.turn);
    glow(ctx, 0, 0, b.size * (1.1 + k * 0.9), b.size * 0.13 * (1 - k), 1 - k * 0.5, hue);
    ctx.rotate(1.9);
    glow(ctx, 0, 0, b.size * (0.6 + k * 0.6), b.size * 0.09 * (1 - k), 0.8 * (1 - k), hue);
    ctx.restore();
  }
}

/** El destello sigue al tajo: cae, sube o va recto. */
function tilt(w: World, from: number | undefined): number {
  const by = from === 0 ? w.hero : w.foes.find((f) => f.id === from) ?? w.allies.find((f) => f.id === from);
  if (!by?.attack) return rand(-0.6, 0.2);
  if (by.kind === 'hero' && by.attack === 'light') return [0.5, -0.6, 0][by.swing]! + rand(-0.1, 0.1);
  return by.attack === 'heavy' || by.attack === 'leap' || by.attack === 'smash' || by.attack === 'execute' ? 1 : by.attack === 'roll' ? -0.7 : by.attack === 'stab' || by.attack === 'pierce' ? 0 : 0.45;
}
