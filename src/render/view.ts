import type { LevelId } from '../sim/levels';
import { ATTACKS, KINDS, RULES } from '../sim/tuning';
import { isFighting, isGone, shielded, timing } from '../sim/fighter';
import type { Fighter, SimEvent, World } from '../sim/types';
import { canFinish, grabTarget, heldFoe, VIEW_W } from '../sim/world';
import { Effects } from './fx';
import { drawWolf } from './beast';
import { drawFigure, joints, weaponLength, type Build } from './figure';
import { drawPuppet, drawShot, buildOf } from './puppet';
import { drawGate, drawGatePost, drawWard } from './siege';
import { blend, poseFor, type Pose } from './pose';
import { GROUND, VIEW_H, type Scene } from './scene';
import { paintFrontier, paintMap } from './map';
import type { StageId } from '../campaign/campaign';
import { paintLevel } from './backdrop';

interface Anim { pose: Pose; trail: { x: number; y: number; bx: number; by: number }[]; sway: number; lastX: number }

export interface ViewOptions { calm: boolean; grabLabel: string }

export class View {
  private readonly ctx: CanvasRenderingContext2D;
  private scene!: Scene;
  private loaded: LevelId | null = null;
  private readonly maps: Partial<Record<StageId, ReturnType<typeof paintMap>>> = {};
  private readonly anims = new Map<Fighter, Anim>();
  readonly fx = new Effects();
  private time = 0;
  private flash = 0;
  private nextFlash = 4;
  /** Avisa de los truenos para que suenen. */
  onLightning: () => void = () => {};

  constructor(private readonly canvas: HTMLCanvasElement, private readonly opts: ViewOptions) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
  }

  /** Pinta el decorado de una incursión. Tarda: conviene avisar antes. */
  load(id: LevelId): void {
    this.reset();
    if (this.loaded === id) return;
    this.scene = paintLevel(id, Math.min(1.5, window.devicePixelRatio || 1));
    this.loaded = id;
  }


  resize(cssWidth: number): void {
    const px = Math.min(1920, Math.max(480, Math.round(cssWidth * Math.min(2, window.devicePixelRatio || 1))));
    const h = Math.round((px * VIEW_H) / VIEW_W);
    if (this.canvas.width === px && this.canvas.height === h) return;
    this.canvas.width = px;
    this.canvas.height = h;
  }

  reset(): void { this.anims.clear(); this.fx.clear(); }

  /** Un paso de animación por cada paso de simulación. */
  step(w: World, events: readonly SimEvent[]): void {
    this.time += 1 / 60;
    if (!this.opts.calm && this.scene.stormy) {
      this.nextFlash -= 1 / 60;
      if (this.nextFlash <= 0) { this.flash = 1; this.nextFlash = 7 + Math.random() * 9; this.onLightning(); }
      this.flash = this.flash > 0.03 ? this.flash * (Math.random() < 0.12 ? 1.25 : 0.9) : 0;
      this.flash = Math.min(1, this.flash);
    }
    this.fx.handle(w, events);
    // En la pausa de impacto las posturas se congelan con la acción.
    if (w.hitstop > 0) { for (const f of everyone(w)) this.anim(w, f); return; }
    this.fx.step();
    for (const f of everyone(w)) {
      const a = this.anim(w, f);
      const { pose, rate } = poseFor(w, f, this.time);
      a.pose = blend(a.pose, pose, rate);
      const v = (f.x - a.lastX) * f.facing;
      a.lastX = f.x;
      a.sway += (Math.max(-6, Math.min(9, v * 2.6)) - a.sway) * 0.15;
      this.trace(w, f, a);
    }
    const alive = new Set<Fighter>(everyone(w));
    for (const f of this.anims.keys()) if (!alive.has(f)) this.anims.delete(f);
  }

  private anim(w: World, f: Fighter): Anim {
    let a = this.anims.get(f);
    if (!a) {
      a = { pose: poseFor(w, f, this.time).pose, trail: [], sway: 0, lastX: f.x };
      this.anims.set(f, a);
    }
    return a;
  }

  /** Los niveles ya pintados al óleo usan las figuras de lámina. */
  private build(f: Fighter): Build | undefined { return this.scene.painted ? buildOf(f.kind) : undefined; }

  private scaleOf(f: Fighter): number { return KINDS[f.kind].scale * (0.93 + (f.z / 110) * 0.12); }

  private trace(w: World, f: Fighter, a: Anim): void {
    let cutting = f.state === 'finish' && f.t > 26 && f.t < 38;
    if (f.state === 'attack' && f.attack) {
      const { windup, active } = timing(w, f, f.attack);
      cutting = f.t >= windup - 1 && f.t < windup + active + 3;
    }
    if (cutting && f.kind !== 'wolf') {
      const j = joints(a.pose, this.build(f));
      const s = this.scaleOf(f);
      const len = weaponLength(f.kind, f.kind === 'hero' ? w.weapon : undefined);
      const px = (lx: number): number => f.x + lx * s * f.facing;
      const py = (ly: number): number => GROUND + f.z + (ly - a.pose.lift) * s;
      a.trail.push({
        x: px(j.hand.x + j.tipDir.x * len), y: py(j.hand.y + j.tipDir.y * len),
        bx: px(j.hand.x + j.tipDir.x * len * 0.35), by: py(j.hand.y + j.tipDir.y * len * 0.35),
      });
      if (a.trail.length > 7) a.trail.shift();
    } else if (a.trail.length) a.trail.shift();
  }

  /** Mientras se mira el mapa: mismo lienzo, sin mundo. */
  drawMap(stage: StageId): void {
    const map = this.maps[stage] ??= stage === 'ladron' ? paintMap() : paintFrontier();
    this.time += 1 / 60;
    const k = this.canvas.width / VIEW_W;
    this.ctx.setTransform(k, 0, 0, k, 0, 0);
    map(this.ctx, this.opts.calm ? 0 : this.time);
  }

  draw(w: World): void {
    const { ctx } = this;
    const k = this.canvas.width / VIEW_W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const shake = this.opts.calm ? 0 : w.shake;
    const sx = Math.sin(w.shake * 7.3 + w.hitstop * 2.1) * shake * 0.7;
    const sy = Math.cos(w.shake * 5.1 + w.hitstop * 2.9) * shake * 0.45;
    // Margen para que la sacudida no enseñe los bordes.
    const zoom = 1 + shake * 0.0022;
    ctx.translate(VIEW_W / 2 + sx, VIEW_H / 2 + sy);
    ctx.scale(zoom, zoom);
    ctx.translate(-VIEW_W / 2, -VIEW_H / 2);

    const camX = w.camX;
    this.scene.draw(ctx, camX, this.time, this.flash);
    this.fx.drawGround(ctx, camX);
    if (w.ward) drawWard(ctx, w.ward, camX, this.opts.calm ? 0 : this.time, w.phase === 'fight');
    this.hazards(w);
    const gate = w.foes.find((f) => f.kind === 'gate');
    if (gate) drawGate(ctx, gate, camX);

    const all = everyone(w)
      .filter((f) => f.kind !== 'gate' && f.state !== 'gone' && f.x > camX - 160 && f.x < camX + VIEW_W + 160)
      .sort((a, b) => layer(a) - layer(b));
    for (const f of all) this.shadow(f, camX);
    for (const f of all) this.figure(w, f);
    this.shots(w);
    this.fx.drawAir(ctx, camX);
    for (const f of all) this.marker(w, f);
    if (gate) drawGatePost(ctx, gate, camX);
    this.scene.front(ctx, camX, this.time);
    if (w.phase === 'walk' && !w.level.encounters[w.encounter]?.wait && w.encounter > 0 && w.phaseT > 60) this.goArrow();
  }

  private shadow(f: Fighter, camX: number): void {
    const { ctx } = this;
    const lying = isLying(f) || f.state === 'down';
    const s = this.scaleOf(f);
    ctx.fillStyle = 'rgba(6,4,7,.55)';
    ctx.beginPath();
    ctx.ellipse(f.x - camX - (lying ? (f.kind === 'wolf' ? 0 : 60) * f.facing * s : 0), GROUND + f.z + 2, (lying ? 82 : f.kind === 'wolf' ? 56 : 42) * s, 8 * s, 0, 0, 7);
    ctx.fill();
    // Un aro cálido a los pies distingue a los tuyos en el barullo.
    if (f.ally && !lying) { ctx.strokeStyle = 'rgba(255,196,110,.75)'; ctx.lineWidth = 2.5; ctx.stroke(); }
  }

  private figure(w: World, f: Fighter): void {
    const { ctx } = this;
    const a = this.anim(w, f);
    const s = this.scaleOf(f);
    if (a.trail.length > 1) {
      ctx.save();
      const hot = f.kind === 'hero' ? '255,214,160' : '214,224,234';
      for (let i = 1; i < a.trail.length; i++) {
        const p = a.trail[i - 1]!;
        const q = a.trail[i]!;
        ctx.fillStyle = `rgba(${hot},${(i / a.trail.length) * (this.scene.painted ? 0.34 : 0.55)})`;
        ctx.beginPath();
        ctx.moveTo(p.bx - w.camX, p.by); ctx.lineTo(p.x - w.camX, p.y); ctx.lineTo(q.x - w.camX, q.y); ctx.lineTo(q.bx - w.camX, q.by);
        ctx.fill();
      }
      ctx.restore();
    }
    let tell = 0;
    let danger = false;
    if (f.kind !== 'hero' && !f.ally && f.state === 'attack' && f.attack) {
      const { windup } = timing(w, f, f.attack);
      danger = ATTACKS[f.attack].topples;
      const left = windup - f.t;
      if (left > 0 && left < 18) tell = 1 - left / 18;
    }
    // Quien recibe el golpe tiembla mientras dura la pausa.
    const flash = this.fx.flashes.get(f.id) ?? 0;
    const jolt = w.hitstop > 0 && flash > 0.2 && !this.opts.calm ? (w.hitstop % 2 ? 4 : -4) : 0;
    ctx.save();
    ctx.translate(f.x - w.camX + jolt, GROUND + f.z);
    ctx.scale(s * f.facing, s);
    // Invulnerable tras un golpe: parpadeo suave.
    if (f.kind === 'hero' && f.safe > 0 && f.state !== 'dodge' && f.state !== 'finish' && Math.floor(this.time * 14) % 2) ctx.globalAlpha = 0.6;
    if (isOld(f)) ctx.globalAlpha = 0.85;
    if (f.illusion) ctx.globalAlpha = 0.62 + 0.12 * Math.sin(this.time * 9 + f.id);
    if (f.kind === 'wolf') drawWolf(ctx, f, { flash, tell, time: this.time + f.id * 0.7 });
    else (this.build(f) ? drawPuppet : drawFigure)(ctx, f, { pose: a.pose, tell, danger, flash, time: this.time + f.id * 0.7, sway: a.sway, weapon: f.kind === 'hero' ? w.weapon : undefined, veteran: w.setup.veteran, shield: f.kind === 'hero' && shielded(w) });
    ctx.restore();
  }

  private marker(w: World, f: Fighter): void {
    const { ctx } = this;
    const x = f.x - w.camX;
    const top = GROUND + f.z - (f.kind === 'wolf' ? 104 : 186) * this.scaleOf(f);
    ctx.textAlign = 'center';
    if (!f.aware && !isGone(f)) this.eye(x, top - 6, f.suspicion);
    if (f.kind !== 'hero' && (f.ally || !KINDS[f.kind].boss) && isFighting(f) && !isGone(f) && f.sinceHit < 150) {
      ctx.fillStyle = 'rgba(10,7,10,.8)';
      ctx.fillRect(x - 27, top - 2, 54, 7);
      ctx.fillStyle = f.ally ? '#d9b25a' : canFinish(w, f) && !KINDS[f.kind].beast ? '#e8a24e' : '#a3231b';
      ctx.fillRect(x - 25, top, 50 * Math.max(0, f.hp / f.maxHp), 3);
    }
    const word = this.fx.words.find((q) => q.id === f.id);
    if (word) {
      ctx.globalAlpha = Math.min(1, word.life / 25);
      this.label(word.text, x, top - 12 - (95 - word.life) * 0.12, word.color, 21);
      ctx.globalAlpha = 1;
    }
    const held = heldFoe(w);
    if (held === f && w.hero.state === 'grab') this.label(`${this.opts.grabLabel}  ${canFinish(w, f) ? 'Rematar' : 'Lanzar'}`, x, top - 34, '#ffd79a', 22);
    else if (!held && !f.aware && grabTarget(w) === f) this.label(`${this.opts.grabLabel}  Robar`, x, top - 34, '#ffd79a', 22);
    else if (!held && w.phase === 'fight' && grabTarget(w) === f && canFinish(w, f)) this.label(`${this.opts.grabLabel}  Agarrar`, x, top - 34, '#ffd79a', 22);
  }

  private label(text: string, x: number, y: number, color: string, size: number): void {
    const { ctx } = this;
    ctx.font = `600 ${size}px Grenze, Georgia, serif`;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(12,8,10,.85)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  /** Ojo que se va abriendo: cuánto le falta a un centinela para verte. */
  private eye(x: number, y: number, k: number): void {
    const { ctx } = this;
    const open = 3 + k * 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(12,8,10,.85)';
    ctx.fillStyle = k > 0.66 ? '#ff7a45' : k > 0.05 ? '#f0c070' : '#a89a88';
    ctx.beginPath();
    ctx.moveTo(-14, 0); ctx.quadraticCurveTo(0, -open * 1.6, 14, 0); ctx.quadraticCurveTo(0, open * 1.6, -14, 0);
    ctx.stroke(); ctx.fill();
    ctx.fillStyle = '#140c0c';
    ctx.beginPath(); ctx.arc(0, 0, Math.min(4, open * 0.7), 0, 7); ctx.fill();
    ctx.restore();
  }

  private hazards(w: World): void {
    const { ctx } = this;
    for (const z of w.hazards) {
      if (z.t < 0) continue;
      const x = z.x - w.camX;
      const y = GROUND + z.z;
      const warn = Math.min(1, z.t / RULES.hazardWarn);
      const r = RULES.hazardRadius;
      const past = z.t - RULES.hazardWarn;
      const fade = past > RULES.hazardActive ? Math.max(0, 1 - (past - RULES.hazardActive) / 24) : 1;
      ctx.globalAlpha = fade;
      const steel = z.kind === 'arrows' || z.kind === 'quake';
      ctx.fillStyle = steel ? `rgba(70,28,18,${0.25 + warn * 0.35})` : `rgba(40,90,30,${0.25 + warn * 0.35})`;
      ctx.strokeStyle = steel ? `rgba(255,170,110,${0.35 + warn * 0.6})` : `rgba(190,250,130,${0.35 + warn * 0.6})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.42, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y, r * warn, r * 0.42 * warn, 0, 0, 7); ctx.stroke();
      if (z.kind === 'arrows') this.arrows(z.id, x, y, past);
      else if (z.kind === 'quake') { if (past >= 0) this.rubble(z.id, x, y, Math.min(1, past / 5) * fade); }
      else if (past >= 0) {
        const up = Math.min(1, past / 5) * fade;
        if (z.kind === 'fire') {
          for (const [o, h, col] of [[-16, 74, '#3f7a2c'], [14, 88, '#4f9434'], [0, 112, '#8fd85a'], [-3, 66, '#e4ffc0']] as const) {
            const lean = Math.sin(this.time * 14 + o) * 7;
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.moveTo(x + o - 15, y + 4);
            ctx.quadraticCurveTo(x + o - 15, y - h * 0.4 * up, x + o + lean, y - h * up);
            ctx.quadraticCurveTo(x + o + 15, y - h * 0.4 * up, x + o + 15, y + 4); ctx.fill();
          }
        } else this.serpent(x, y, up);
      }
      ctx.globalAlpha = 1;
    }
  }

  /** Flechas que caen y se quedan clavadas. */
  private arrows(id: number, x: number, y: number, past: number): void {
    const { ctx } = this;
    const high = Math.max(0, -past) * 26;
    if (high > 420) return;
    for (let i = 0; i < 7; i++) {
      const ox = ((id * 37 + i * 53) % 74) - 37;
      const oy = ((id * 19 + i * 29) % 24) - 12;
      ctx.save(); ctx.translate(x + ox + high * 0.22, y + oy - high); ctx.rotate(1.35);
      ctx.fillStyle = '#120d0e'; ctx.fillRect(-46, 0, 46, 3.6);
      ctx.fillStyle = '#d3b98c'; ctx.fillRect(-46, -1.4, 46, 2.6);
      ctx.fillStyle = '#e9e2d2'; ctx.fillRect(-46, -4, 10, 8);
      ctx.restore();
    }
  }

  private rubble(id: number, x: number, y: number, up: number): void {
    const { ctx } = this;
    for (const [i, [ox, h, w]] of ([[-26, 34, 20], [22, 42, 22], [0, 62, 26]] as const).entries()) {
      const lean = ((id + i) % 3) * 5 - 5;
      ctx.fillStyle = ['#4a3a34', '#5b463c', '#382c2b'][i]!;
      ctx.beginPath(); ctx.moveTo(x + ox - w, y + 5); ctx.lineTo(x + ox + lean, y - h * up); ctx.lineTo(x + ox + w, y + 5); ctx.fill();
      ctx.fillStyle = 'rgba(240,170,110,.45)';
      ctx.beginPath(); ctx.moveTo(x + ox + lean, y - h * up); ctx.lineTo(x + ox + w, y + 5); ctx.lineTo(x + ox + w - 6, y + 5); ctx.fill();
    }
  }

  /** Una serpiente que se yergue del suelo y muerde. */
  private serpent(x: number, y: number, up: number): void {
    const { ctx } = this;
    const h = 82 * up;
    ctx.lineCap = 'round';
    for (const [wd, col, o] of [[17, '#a9c878', 1.5], [14, '#2c4a28', 0]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = wd;
      ctx.beginPath(); ctx.moveTo(x - 14 + o, y - o); ctx.bezierCurveTo(x + 34 + o, y - h * 0.3, x - 34 + o, y - h * 0.6, x + 6 + o, y - h - o); ctx.stroke();
    }
    ctx.fillStyle = '#2c4a28';
    ctx.beginPath(); ctx.ellipse(x + 12, y - h - 2, 15, 9, 0.35, 0, 7); ctx.fill();
    ctx.fillStyle = '#f0d060';
    ctx.beginPath(); ctx.arc(x + 15, y - h - 5, 2.4, 0, 7); ctx.fill();
  }

  private shots(w: World): void {
    const { ctx } = this;
    for (const s of w.shots) {
      const x = s.x - w.camX;
      const y = GROUND + s.z - 104;
      ctx.fillStyle = 'rgba(6,4,7,.4)';
      ctx.beginPath(); ctx.ellipse(x, GROUND + s.z, s.kind === 'bolt' ? 16 : 18, 4, 0, 0, 7); ctx.fill();
      if (s.kind === 'bolt') {
        const g = ctx.createRadialGradient(x, y, 2, x, y, 34);
        g.addColorStop(0, '#f2ffdc'); g.addColorStop(0.3, 'rgba(170,240,110,.85)'); g.addColorStop(1, 'rgba(90,180,70,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fill();
        for (let i = 1; i < 5; i++) { ctx.fillStyle = `rgba(160,230,110,${0.3 - i * 0.06})`; ctx.beginPath(); ctx.arc(x - Math.sign(s.vx) * i * 15, y + Math.sin(this.time * 20 + i) * 4, 13 - i * 2, 0, 7); ctx.fill(); }
        continue;
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(Math.sign(s.vx), 1);
      if (s.kind === 'knife') ctx.rotate(this.time * 24);
      if (this.scene.painted) {
        if (s.kind === 'arrow') ctx.translate(-33, 0);
        drawShot(ctx, s.kind, s.kind === 'arrow' ? 66 : 20);
        ctx.restore();
        continue;
      }
      const len = s.kind === 'arrow' ? 48 : 26;
      ctx.fillStyle = '#0e0b0e'; ctx.fillRect(-len / 2, 0, len, 4);
      ctx.fillStyle = '#d9c9a0'; ctx.fillRect(-len / 2, -1.5, len, 3);
      ctx.fillStyle = '#e8ecee';
      ctx.beginPath(); ctx.moveTo(len / 2 - 4, -5); ctx.lineTo(len / 2 + 9, 0); ctx.lineTo(len / 2 - 4, 5); ctx.fill();
      ctx.restore();
    }
  }

  private goArrow(): void {
    const { ctx } = this;
    const push = Math.abs(Math.sin(this.time * 3)) * 10;
    ctx.save();
    ctx.translate(880 + push, 250);
    ctx.fillStyle = '#f0b468';
    ctx.strokeStyle = 'rgba(12,8,10,.8)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-34, -7); ctx.lineTo(6, -7); ctx.lineTo(2, -22); ctx.lineTo(36, 0); ctx.lineTo(2, 22); ctx.lineTo(6, 7); ctx.lineTo(-34, 7);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
}

const everyone = (w: World): Fighter[] => [w.hero, ...w.allies, ...w.foes];
const isLying = (f: Fighter): boolean => f.state === 'dead' || f.state === 'finished' || f.state === 'out';
const isOld = (f: Fighter): boolean => isLying(f) && f.t > 60;
/** Los caídos se pintan debajo de los que siguen en pie. */
const layer = (f: Fighter): number => (isLying(f) ? -500 : 0) + f.z;
