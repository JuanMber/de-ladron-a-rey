import type { CompanionId, FactionId, GearId, StageId, TroopId } from '../campaign/campaign';
import type { ItemId, Kind, WeaponId } from '../sim/types';
import { art, type ArtName } from './art';
import { itemArt } from './items';
import { makeCanvas } from './paint';
import { ARMS, DRAGON, KING, LIMBS, RIGS, VETERAN, type Box, type Rig } from './rigs';

/** Miniaturas para la página, sacadas de las mismas láminas con las que se pinta el juego. */

type Ctx = CanvasRenderingContext2D;
/** Lado de una miniatura. */
const SIDE = 144;
/** Las láminas de piezas están medidas sobre 1024. */
const UNIT = 1024;

const cache = new Map<string, string>();
function make(key: string, paint: (ctx: Ctx) => void): string {
  const old = cache.get(key);
  if (old) return old;
  const [c, ctx] = makeCanvas(SIDE, SIDE);
  ctx.imageSmoothingQuality = 'high';
  paint(ctx);
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}

/** Un trozo de lámina, encajado en el centro. `fade`: por arriba o por abajo se deshace, para que no se note el corte. */
function piece(ctx: Ctx, sheet: ArtName, [x, y, w, h]: Box, unit: number, o: { fill?: number; fade?: 'top' | 'bottom' | 'both'; low?: boolean; turn?: number; dim?: string } = {}): void {
  const img = art(sheet);
  const k = img.width / unit;
  const s = (SIDE * (o.fill ?? 0.92)) / Math.max(w, h);
  const [dw, dh] = [w * s, h * s];
  ctx.save();
  ctx.translate(SIDE / 2, o.low ? SIDE - dh / 2 : SIDE / 2);
  if (o.turn) ctx.rotate(o.turn);
  ctx.drawImage(img, x * k, y * k, w * k, h * k, -dw / 2, -dh / 2, dw, dh);
  if (o.dim) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = o.dim; ctx.fillRect(-dw / 2, -dh / 2, dw, dh); }
  if (o.fade) {
    ctx.globalCompositeOperation = 'destination-in';
    const g = ctx.createLinearGradient(0, -dh / 2, 0, dh / 2);
    const [top, end] = [o.fade !== 'bottom', o.fade !== 'top'];
    g.addColorStop(0, top ? 'rgba(0,0,0,0)' : '#000'); g.addColorStop(0.14, '#000'); g.addColorStop(0.84, '#000'); g.addColorStop(1, end ? 'rgba(0,0,0,0)' : '#000');
    ctx.fillStyle = g;
    ctx.fillRect(-dw, -dh, dw * 2, dh * 2);
  }
  ctx.restore();
}

const head = (key: string, rig: Rig): string => make(`rostro:${key}`, (ctx) => piece(ctx, rig.head.sheet ?? rig.sheet, rig.head.box, UNIT, { fill: 1, low: true, fade: 'bottom' }));

export const faceOf = (kind: Kind): string => head(kind, RIGS[kind]!);
export const heroFace = (stage: StageId): string => head(stage, { ladron: RIGS.hero!, mercenario: VETERAN, rey: KING }[stage]);
export const companionFace = (kind: Kind, id: CompanionId): string => head(id, RIGS[kind]!);
export const troopFace = (id: TroopId): string => head(id, { dragones: DRAGON, bosonios: RIGS.archer!, cimmerios: RIGS.clansman! }[id]);
const PEOPLE: Record<FactionId, Kind> = { guardia: 'guard', cuervos: 'bandit', corona: 'soldier', clanes: 'clansman', nobles: 'outlaw', pueblo: 'archer' };
export const factionFace = (id: FactionId): string => faceOf(PEOPLE[id]);

export const weaponThumb = (id: WeaponId): string => make(`arma:${id}`, (ctx) => {
  const { box, sheet = 'armas', tip } = ARMS[id]!;
  // Las largas se enseñan por la punta: enteras no se distinguen de un palo.
  const long = box[2] > 800 ? 0.72 : 1;
  const cut: Box = [tip + 10 - box[2] * long, box[1], box[2] * long, box[3]];
  piece(ctx, sheet, cut, UNIT, { fill: 1.2, turn: -Math.PI / 4 });
});

export const gearThumb = (id: GearId): string => make(`prenda:${id}`, (ctx) => {
  // De los torsos, solo la prenda: el cuello queda fuera.
  const chest = (rig: Rig): Box => { const [x, y, w, h] = rig.torso.box; return [x, y + h * 0.17, w, h * 0.83]; };
  switch (id) {
    case 'jubon': return piece(ctx, 'arquero', chest(RIGS.archer!), UNIT, { fade: 'top' });
    case 'cota': return piece(ctx, 'guardia', chest(RIGS.guard!), UNIT, { fade: 'top' });
    case 'coraza': return piece(ctx, 'rey', chest(KING), UNIT, { fade: 'top' });
    case 'capa': return piece(ctx, 'brenna', RIGS.lieutenant!.cape!.box, UNIT, { dim: 'rgba(52,58,70,.55)' });
    case 'brazales': { const [x, y, w, h] = LIMBS.fist.box; return piece(ctx, 'veterano', [x, y + h * 0.3, w, h * 0.7], UNIT, { fade: 'top' }); }
    case 'paves': return piece(ctx, 'escudos', [358, 44, 309, 488], UNIT);
    case 'piel': return piece(ctx, 'mercenario', RIGS.merc!.cape!.box, UNIT, { fill: 1.05 });
    case 'estandarte': return piece(ctx, 'palacio', [434, 46, 132, 272], 1000, { fill: 1.02 });
  }
});

export const itemThumb = (id: ItemId): string => make(`objeto:${id}`, (ctx) => ctx.drawImage(itemArt(id), 6, 6, SIDE - 12, SIDE - 12));

/** La lámina `iconos` (`tools/iconos.py`): qué hay en cada casilla. */
const ICONS = ['vino', 'odres', 'monedas', 'oro', 'afilar', 'impuestos', 'tierras', 'granero'] as const;
export type Icon = (typeof ICONS)[number];
export const iconThumb = (id: Icon): string => make(`icono:${id}`, (ctx) => {
  const cell = art('iconos').height;
  ctx.drawImage(art('iconos'), ICONS.indexOf(id) * cell, 0, cell, cell, 0, 0, SIDE, SIDE);
});
