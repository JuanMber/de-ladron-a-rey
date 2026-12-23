import type { Kind, SimEvent, World } from '../sim/types';
import { KINDS } from '../sim/tuning';
import { GROUND } from './scene';

interface Bit {
  x: number; y: number; vx: number; vy: number; floor: number;
  life: number; max: number; size: number; color: string;
  kind: 'blood' | 'spark' | 'dust' | 'chunk' | 'smoke'; spin: number;
}
interface Stain { x: number; y: number; r: number; life: number }
interface Word { id: number; text: string; life: number; color: string }

const rand = (a: number, b: number): number => a + Math.random() * (b - a);

const CALLS: Partial<Record<Kind, string>> = { chief: '¡A mí los Cuervos!', knight: '¡Lanceros!', warlord: '¡Hermanos!', general: '¡Compañía, a mí!' };

/** Todo lo que salta, salpica o se escribe en el aire. Solo adorno: nunca cambia el combate. */
export class Effects {
  private bits: Bit[] = [];
  private stains: Stain[] = [];
  readonly words: Word[] = [];
  readonly flashes = new Map<number, number>();

  clear(): void { this.bits = []; this.stains = []; this.words.length = 0; this.flashes.clear(); }

  private spray(kind: Bit['kind'], n: number, x: number, z: number, h: number, dir: number, power: number, color: string): void {
    const floor = GROUND + z;
    for (let i = 0; i < n; i++) {
      const up = kind === 'smoke' ? rand(-2.6, -0.6) : kind === 'dust' ? rand(-1.4, -0.1) : rand(-6, -0.5) * Math.sqrt(power);
      this.bits.push({
        x: x + rand(-6, 6), y: floor - h + rand(-10, 10), floor: floor + rand(-6, 8),
        vx: dir * rand(0.5, 7) * power + rand(-1.4, 1.4), vy: up,
        life: 0, max: kind === 'spark' ? rand(9, 20) : kind === 'dust' || kind === 'smoke' ? rand(22, 46) : 90,
        size: kind === 'dust' || kind === 'smoke' ? rand(6, 15) : kind === 'chunk' ? rand(5, 13) : rand(1.6, 4.6),
        color, kind, spin: rand(-0.3, 0.3),
      });
    }
    if (this.bits.length > 420) this.bits.splice(0, this.bits.length - 420);
  }

  private say(id: number, text: string, color = '#f0dcb8'): void {
    const old = this.words.findIndex((w) => w.id === id);
    if (old >= 0) this.words.splice(old, 1);
    this.words.push({ id, text, life: 95, color });
  }

  handle(w: World, events: readonly SimEvent[]): void {
    for (const e of events) {
      if (e.type === 'erupt') {
        const green = e.kind === 'serpent';
        if (e.kind === 'arrows' || e.kind === 'quake') { this.spray(e.kind === 'quake' ? 'chunk' : 'dust', 10, e.x, e.z, 10, 0, 1, e.kind === 'quake' ? '#5b463c' : 'rgba(150,120,100,.34)'); continue; }
        this.spray('spark', 14, e.x, e.z, 14, 0, 1.6, green ? '#b8f08a' : '#d8ff9a');
        this.spray('smoke', 8, e.x, e.z, 16, 0, 1, green ? 'rgba(96,160,80,.4)' : 'rgba(150,220,110,.4)');
        continue;
      }
      if (!('id' in e)) continue;
      const kind = e.id === 0 ? 'hero' : [...w.foes, ...w.allies].find((f) => f.id === e.id)?.kind ?? 'guard';
      const chest = 112 * KINDS[kind].scale;
      switch (e.type) {
        case 'hit':
          this.flashes.set(e.id, 1);
          this.spray('blood', e.heavy ? 26 : 10, e.x, e.z, chest, e.dir, e.heavy ? 1.35 : 0.8, '#8e1712');
          this.spray('spark', e.heavy ? 8 : 4, e.x, e.z, chest, e.dir, 1, '#ffe2b0');
          break;
        case 'block':
          this.spray('spark', 14, e.x, e.z, chest, -e.dir, 1, '#ffd890');
          break;
        case 'clang':
          this.spray('spark', 18, e.x, e.z, chest - 14, -e.dir, 1.2, '#ffd890');
          break;
        case 'guardBreak':
          this.spray('spark', 26, e.x, e.z, chest, e.dir, 1.4, '#ff9a5a');
          this.say(e.id, 'Guardia rota', '#ff9a6a');
          break;
        case 'shieldBreak':
          this.spray('chunk', 18, e.x, e.z, chest - 10, e.dir, 1.2, '#5a3d2c');
          this.spray('spark', 20, e.x, e.z, chest, e.dir, 1.4, '#ffd890');
          this.say(e.id, 'Escudo roto');
          break;
        case 'finisher':
          this.flashes.set(e.id, 1);
          this.spray('blood', 60, e.x + w.hero.facing * 22, e.z, chest - 26, w.hero.facing, 1.7, '#9c1a13');
          break;
        case 'throw': case 'fall':
          this.spray('dust', 9, e.x, e.z, 4, 0, 1, 'rgba(150,120,100,.34)');
          break;
        case 'dodge':
          this.spray('dust', 6, e.x, e.z, 3, 0, 1, 'rgba(150,120,100,.3)');
          break;
        case 'exhausted': if (e.id === 0) this.say(0, 'Sin aliento', '#ff9a6a'); break;
        case 'doubt': this.say(e.id, 'Duda'); break;
        case 'flee': this.say(e.id, 'Huye'); break;
        case 'surrender': this.say(e.id, 'Se rinde'); break;
        case 'alarm': this.say(e.id, '¡Ahí está!', '#ff9a6a'); break;
        case 'robbed':
          this.spray('spark', 10, e.x, e.z, chest - 30, 0, 0.8, '#ffd76a');
          this.say(e.id, 'Bolsa robada', '#ffd76a');
          break;
        case 'drink': this.say(0, 'Vino', '#e88a7a'); break;
        case 'drunk': this.say(0, 'El suelo se mueve', '#e88a7a'); break;
        case 'noWine': this.say(0, 'No queda vino', '#c5a988'); break;
        case 'weaponBreak':
          this.spray('chunk', 14, e.x + w.hero.facing * 40, e.z, chest, w.hero.facing, 1, '#8a8078');
          this.say(0, 'Arma rota', '#ff9a6a');
          break;
        case 'collapse': this.spray('dust', 10, e.x, e.z, 10, 0, 1, 'rgba(150,140,110,.34)'); break;
        case 'summon':
          if (kind === 'undead') this.spray('smoke', 16, e.x, e.z, 12, 0, 1, 'rgba(120,190,96,.34)');
          else this.say(e.id, CALLS[kind] ?? '¡A mí!', '#f0dcb8');
          break;
        case 'blink': case 'vanish': this.spray('smoke', 22, e.x, e.z, chest - 30, 0, 1, 'rgba(120,200,110,.4)'); break;
        case 'cast': this.spray('spark', 12, e.x, e.z, chest + 40, 0, 1, '#c4f09a'); break;
        case 'shove': this.spray('dust', 9, e.x, e.z, 8, 0, 1, 'rgba(150,120,100,.34)'); break;
        case 'howl': this.say(e.id, '¡Lobos!', '#f0dcb8'); break;
        case 'signal': if (e.id > 0) this.say(e.id, '¡Arqueros!', '#ff9a6a'); break;
        case 'fallen': this.say(e.id, 'Ha caído', '#ff9a6a'); break;
        case 'thud': this.spray('chunk', 5, e.x, e.z, chest, -1, 0.8, '#6b4630'); this.spray('dust', 3, e.x, e.z, 60, -1, 0.7, 'rgba(150,120,100,.3)'); break;
        case 'gateBreak': for (const z of [10, 50, 95]) { this.spray('chunk', 22, e.x, z, 110, 1, 1.5, '#5a3d2c'); this.spray('dust', 10, e.x, z, 40, 0, 1.4, 'rgba(150,120,100,.4)'); } break;
        case 'wardHit': case 'wardLost': this.spray('spark', 16, e.x, e.z, 60, 0, 1.4, '#ffb45a'); this.spray('smoke', 6, e.x, e.z, 90, 0, 1, 'rgba(60,48,46,.45)'); break;
        case 'rise': case 'swing': case 'death': case 'grab': case 'kneel': break;
      }
    }
  }

  step(): void {
    for (const b of this.bits) {
      b.life++;
      if (b.kind === 'dust' || b.kind === 'smoke') { b.x += b.vx * 0.5; b.y += b.vy; b.vx *= 0.94; b.vy *= 0.95; b.size += 0.35; continue; }
      if (b.y >= b.floor && b.vy >= 0) {
        if (b.kind === 'blood') {
          this.stains.push({ x: b.x, y: b.floor, r: b.size * rand(1, 2.4), life: 1500 });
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
    for (const s of this.stains) s.life--;
    this.stains = this.stains.filter((s) => s.life > 0).slice(-240);
    for (const [id, v] of this.flashes) { if (v < 0.08) this.flashes.delete(id); else this.flashes.set(id, v * 0.72); }
    for (let i = this.words.length - 1; i >= 0; i--) if (--this.words[i]!.life <= 0) this.words.splice(i, 1);
  }

  drawGround(ctx: CanvasRenderingContext2D, camX: number): void {
    for (const s of this.stains) {
      ctx.fillStyle = `rgba(84,12,12,${Math.min(0.75, s.life / 300)})`;
      ctx.beginPath();
      ctx.ellipse(s.x - camX, s.y, s.r * 2, s.r * 0.7, 0, 0, 7);
      ctx.fill();
    }
  }

  drawAir(ctx: CanvasRenderingContext2D, camX: number): void {
    ctx.lineCap = 'round';
    for (const b of this.bits) {
      const x = b.x - camX;
      if (b.kind === 'dust' || b.kind === 'smoke') {
        ctx.globalAlpha = 1 - b.life / b.max;
        ctx.fillStyle = b.color;
        ctx.beginPath(); ctx.ellipse(x, b.y, b.size, b.size * 0.55, 0, 0, 7); ctx.fill();
        ctx.globalAlpha = 1;
      } else if (b.kind === 'chunk') {
        ctx.save();
        ctx.translate(x, b.y); ctx.rotate(b.life * b.spin);
        ctx.globalAlpha = Math.min(1, (b.max - b.life) / 20);
        ctx.fillStyle = b.color; ctx.fillRect(-b.size / 2, -b.size / 5, b.size, b.size / 2.4);
        ctx.restore();
      } else {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.kind === 'spark' ? 1.8 : b.size;
        ctx.beginPath(); ctx.moveTo(x, b.y); ctx.lineTo(x - b.vx * 1.6, b.y - b.vy * 1.6); ctx.stroke();
      }
    }
  }
}
