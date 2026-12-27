import { camAt, DARKENS, ENDS, FLASHES, SHOTS, shotsAt, type Air, type Cam, type Shot, type ShotName } from '../campaign/intro';
import { VIEW_W } from '../sim/world';
import { art } from './art';
import { glow } from './blaze';
import { motes, rain, VIEW_H, vignette } from './scene';

/** Lo cerca que está cada punto de cada cuadro, en gris: lo claro está delante. Pesan un kilo cada uno y viajan dentro del juego. */
const DEPTHS = import.meta.glob<string>('./intro/*.webp', { query: '?inline', import: 'default', eager: true });
/** Los cuadros pesan demasiado para ir dentro de la página: se piden aparte, como las pistas. */
const FOLDER = './intro/';

const open = async (src: string): Promise<HTMLImageElement> => { const img = new Image(); img.src = src; await img.decode(); return img; };

/** Quien pide gastar pocos datos se queda con los cuadros: los clips pesan diez veces más. */
const thrifty = (): boolean => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
/** Lo que se deja que el clip y la música se separen antes de recolocarlo. */
const DRIFT = 0.2;

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
/** Para cada punto de la pantalla busca de qué punto del cuadro viene, sabiendo que lo cercano se corre y se agranda más que lo lejano. */
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D pic,far;uniform vec3 view;uniform vec2 move;
void main(){
  vec2 c=view.xy,q=c+(v-.5)/view.z,s=q;
  for(int i=0;i<6;i++){float d=texture2D(far,s).r;vec2 to=c+(q-c)*(1.-move.y*(d-.25));to.x+=move.x*(d-.25);s=mix(s,to,.7);}
  gl_FragColor=vec4(texture2D(pic,s).rgb,1.);
}`;

interface Lens { gl: WebGLRenderingContext; view: WebGLUniformLocation; move: WebGLUniformLocation; pics: Map<ShotName, readonly [WebGLTexture, WebGLTexture]> }

function lens(): Lens | null {
  const gl = document.createElement('canvas').getContext('webgl', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [kind, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(kind);
    if (!s) return null;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'far'), 1);
  return { gl, view: gl.getUniformLocation(prog, 'view')!, move: gl.getUniformLocation(prog, 'move')!, pics: new Map() };
}

function texture(gl: WebGLRenderingContext, img: HTMLImageElement): WebGLTexture {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  return t;
}

export interface CinemaLook { /** Sin movimiento: solo fundidos. */ still: boolean; /** Con relámpagos. */ intense: boolean; /** A media resolución. */ coarse: boolean; /** Qué parte del alto no se ve por arriba. */ hidden: () => number }

/** Pinta la intro: los cuadros con profundidad, lo que cae por delante, los fuegos y los relámpagos. */
export class Cinema {
  private readonly pics = new Map<ShotName, HTMLImageElement>();
  private readonly fars = new Map<ShotName, HTMLImageElement>();
  private readonly asked = new Map<ShotName, Promise<boolean>>();
  private lens: Lens | null = null;
  private last: Shot | null = null;
  private readonly clips = new Map<ShotName, HTMLVideoElement>();
  private readonly fetching = new Set<ShotName>();
  /** Los planos que han empezado con su clip o sin él: a medias no se cambia. */
  private readonly alive = new Map<Shot, boolean>();
  private on = false;

  constructor(private readonly canvas: HTMLCanvasElement) {}

  /** Trae un cuadro. Dice si ha llegado. */
  bring(name: ShotName): Promise<boolean> {
    let p = this.asked.get(name);
    if (!p) {
      this.asked.set(name, p = (async () => {
        const far = open(DEPTHS[`./intro/${name}.webp`]!).then((img) => { this.fars.set(name, img); }).catch(() => { /* sin fondo se ve plano */ });
        this.pics.set(name, name === 'portada' ? art('portada') : await open(`${FOLDER}${name}.webp`));
        await far;
        return true;
      })().catch(() => { this.asked.delete(name); return false; }));
    }
    return p;
  }
  /** Trae todo: primero los cuadros, y con ellos en casa, los clips de uno en uno. Dice si ha llegado el primer cuadro. */
  gather(still: boolean): Promise<boolean> {
    const pics = SHOTS.map((s) => this.bring(s.picture));
    if (!still && !thrifty()) void Promise.all(pics).then(async () => { for (const s of SHOTS) await this.bringClip(s.picture); });
    return pics[0]!;
  }

  private async bringClip(name: ShotName): Promise<void> {
    if (this.clips.has(name) || this.fetching.has(name)) return;
    this.fetching.add(name);
    const file = `${FOLDER}${name}.mp4`;
    // Entero y de una vez: hay sitios que no saben servir un vídeo a trozos. Un archivo suelto no deja pedirlo así, y se abre tal cual.
    const src = await fetch(file).then(async (r) => (r.ok ? URL.createObjectURL(await r.blob()) : null)).catch(() => file);
    this.fetching.delete(name);
    if (!src) return;
    const v = document.createElement('video');
    v.muted = v.playsInline = true;
    v.preload = 'auto';
    v.src = src;
    this.clips.set(name, v);
    // El que se ve o el que viene; a los demás les llegará el turno.
    const at = this.last ? SHOTS.indexOf(this.last) : 0;
    if (this.on && SHOTS.slice(at, at + 2).some((s) => s.picture === name)) this.prime(name);
  }

  /** Un primer empujón, que en algunos teléfonos es lo que hace falta para que el clip se abra. */
  private prime(name: ShotName | undefined): void {
    const v = name && this.clips.get(name);
    if (!v || v.dataset.open) return;
    v.dataset.open = '1';
    v.play().then(() => { if (!v.dataset.on) { v.pause(); v.currentTime = 0; } }).catch(() => { /* se verá el cuadro */ });
  }

  has(name: ShotName): boolean { return this.pics.has(name); }
  /** El primer clip está listo para echar a andar, o no va a venir. */
  opens(still: boolean): boolean { return still || thrifty() || (this.clips.get(SHOTS[0]!.picture)?.readyState ?? 0) >= 2; }

  begin(): void { this.last = null; this.on = true; this.alive.clear(); this.lens = lens(); this.prime(SHOTS[0]!.picture); }
  /** Suelta lo que ocupa en la gráfica, y los clips. */
  end(): void {
    this.on = false;
    this.lens?.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.lens = null;
    for (const v of this.clips.values()) { v.pause(); URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load(); }
    this.clips.clear();
  }

  /** El clip del plano, puesto en su segundo, o `null` si toca mover el cuadro. */
  private clip(shot: Shot, t: number): HTMLVideoElement | null {
    const v = this.clips.get(shot.picture);
    if (!this.alive.has(shot)) {
      // Antes de empezar no se decide nada: está en negro.
      if (t === 0) return null;
      this.alive.set(shot, !!v && v.readyState >= 2);
      // Se abre el siguiente, y solo ese: ocho a la vez son muchos para un teléfono.
      this.prime(SHOTS[SHOTS.indexOf(shot) + 1]?.picture);
    }
    if (!v || !this.alive.get(shot)) return null;
    const at = Math.min(t - shot.from, v.duration - 0.04);
    v.dataset.on = v.dataset.open = '1';
    if (Math.abs(v.currentTime - at) > DRIFT && !v.seeking) v.currentTime = at;
    if (v.paused && !v.ended && t - shot.from < v.duration - 0.1) v.play().catch(() => { this.alive.set(shot, false); });
    return v;
  }

  draw(t: number, look: CinemaLook): void {
    const ctx = this.canvas.getContext('2d')!;
    const k = this.canvas.width / VIEW_W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.fillStyle = '#070508';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (const { shot, alpha } of shotsAt(t)) {
      // Si un cuadro no ha llegado a tiempo, se aguanta el que había.
      if (this.has(shot.picture)) this.last = shot;
      const seen = this.last;
      if (!seen) continue;
      ctx.globalAlpha = seen === shot ? alpha : 1;
      const cam = camAt(seen, t, look.still);
      const live = look.still ? null : this.clip(seen, t);
      if (live) {
        // Al acabarse el clip, la cámara sigue acercándose un poco para que no se quede tieso.
        const k = 1 / (1 + 0.004 * Math.max(0, t - seen.from - live.duration) ** 1.6);
        const [w, h] = [live.videoWidth, live.videoHeight];
        ctx.drawImage(live, (w * (1 - k)) / 2, (h * (1 - k)) / 2, w * k, h * k, 0, seen.low ? Math.min(seen.low, look.hidden()) * VIEW_H : 0, VIEW_W, VIEW_H);
      } else this.paint(ctx, seen, cam, look);
      ctx.globalAlpha = 1;
      if (!look.still) {
        // El clip trae sus propios fuegos.
        for (const l of live ? [] : seen.lights ?? []) {
          const x = (0.5 + (l.x - cam.side * (l.depth - 0.25) - cam.x) * cam.zoom) * VIEW_W;
          const y = (0.5 + (l.y - cam.y) * cam.zoom) * VIEW_H;
          const beat = 0.75 + 0.15 * Math.sin(t * 9.1 + l.x * 40) + 0.1 * Math.sin(t * 23.7 + l.y * 60);
          const size = l.size * cam.zoom * VIEW_W;
          glow(ctx, x, y, size, size * 0.8, l.alpha * beat * alpha);
        }
        if (seen.air && alpha > 0.5) fall(ctx, seen.air, t);
      }
    }
    vignette(ctx);
    if (look.intense && !look.still) this.flash(ctx, t);
    const dark = Math.max(0, (t - (ENDS - DARKENS)) / DARKENS);
    if (dark > 0) { ctx.fillStyle = `rgba(7,5,8,${Math.min(1, dark)})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  }

  private flash(ctx: CanvasRenderingContext2D, t: number): void {
    for (const at of FLASHES) {
      const s = t - at;
      if (s < 0 || s > 0.9) continue;
      // Un golpe de luz y su eco, que se apaga.
      const v = Math.max(Math.exp(-s * 9), s > 0.16 ? 0.7 * Math.exp(-(s - 0.16) * 6) : 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(150,170,215,${0.34 * v})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  private paint(ctx: CanvasRenderingContext2D, shot: Shot, cam: Cam, look: CinemaLook): void {
    const deep = this.deep(shot.picture, cam, look.coarse);
    if (deep) { ctx.drawImage(deep, 0, 0, VIEW_W, VIEW_H); return; }
    const img = this.pics.get(shot.picture)!;
    const [w, h] = [img.naturalWidth / cam.zoom, img.naturalHeight / cam.zoom];
    const inside = (v: number, half: number): number => Math.min(1 - half, Math.max(half, v));
    ctx.drawImage(img, inside(cam.x, 0.5 / cam.zoom) * img.naturalWidth - w / 2, inside(cam.y, 0.5 / cam.zoom) * img.naturalHeight - h / 2, w, h, 0, 0, VIEW_W, VIEW_H);
  }

  /** El cuadro con profundidad, o `null` si el navegador no puede. */
  private deep(name: ShotName, cam: Cam, coarse: boolean): HTMLCanvasElement | null {
    const { lens: l } = this;
    const far = this.fars.get(name);
    if (!l || !far || l.gl.isContextLost()) return null;
    const { gl } = l;
    try {
      let pair = l.pics.get(name);
      if (!pair) l.pics.set(name, pair = [texture(gl, this.pics.get(name)!), texture(gl, far)]);
      const out = gl.canvas as HTMLCanvasElement;
      const w = coarse ? 960 : Math.min(1600, this.canvas.width);
      if (out.width !== w) { out.width = w; out.height = Math.round((w * VIEW_H) / VIEW_W); }
      gl.viewport(0, 0, out.width, out.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pair[0]);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pair[1]);
      gl.uniform3f(l.view, cam.x, cam.y, cam.zoom);
      gl.uniform2f(l.move, cam.side, cam.push);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
      return out;
    } catch { this.lens = null; return null; /* un archivo suelto no deja leer sus imágenes: se ve plano */ }
  }
}

function fall(ctx: CanvasRenderingContext2D, air: Air, t: number): void {
  if (air === 'lluvia') { rain(ctx, 0, t, false); rain(ctx, 0, t); }
  else if (air === 'nieve') { snow(ctx, t, 90, 1.1, 46); snow(ctx, t + 40, 34, 2.3, 96); }
  else {
    ctx.globalCompositeOperation = 'lighter';
    if (air === 'ascuas') motes(ctx, 0, t, '#ff9a44', 46, 58); else motes(ctx, 0, t, '#c9a878', 30, 7);
    ctx.globalCompositeOperation = 'source-over';
  }
}

/** Nieve con viento: lejos, menuda y lenta; cerca, gorda y rápida. */
function snow(ctx: CanvasRenderingContext2D, t: number, n: number, size: number, speed: number): void {
  const wrap = (v: number, m: number): number => ((v % m) + m) % m;
  ctx.fillStyle = 'rgba(226,234,244,.62)';
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = wrap(i * 173.9 - t * speed * (0.9 + (i % 4) * 0.25) + Math.sin(t * 1.1 + i) * 12, VIEW_W + 20) - 10;
    const y = wrap(i * 91.7 + t * speed * (0.7 + (i % 5) * 0.16), VIEW_H + 20) - 10;
    const r = size * (0.6 + (i % 3) * 0.3);
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, 7);
  }
  ctx.fill();
}
