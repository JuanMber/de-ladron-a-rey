import { WEAPONS } from '../sim/tuning';
import type { WeaponId } from '../sim/types';
import { FAME, GOLD, MEN } from './balance';
import {
  attitudes, buy, declines, FACTIONS, factionsOf, GEAR, is, keeperOf, price, take, TROOP_IDS, TROOPS, wornIn,
  type Attitude, type Campaign, type Change, type FactionId, type GearId, type GearSpec, type Good, type Offer,
} from './campaign';

/** Lo que va a pasar, dicho antes de que pase. No inventa nada: aplica la decisión y compara. */

const MOODS: Record<Attitude, string> = { temen: 'Te temen', precio: 'Precio a tu cabeza', contratan: 'Te contratan', indiferentes: 'Indiferentes' };
/** A un rey no lo contratan: lo apoyan, lo temen o conspiran. */
const AT_COURT: Record<Attitude, string> = { temen: 'Miedo', precio: 'En tu contra', contratan: 'De tu lado', indiferentes: 'Esperan a ver' };
export const moodsOf = (c: Campaign, f: FactionId): { id: Attitude; text: string }[] =>
  attitudes(c, f).map((id) => ({ id, text: (c.stage === 'rey' ? AT_COURT : MOODS)[id] }));
const words = (c: Campaign, f: FactionId): string => moodsOf(c, f).map((m) => m.text.toLowerCase()).join(' y ');

const steps = (n: number): string => (n === 1 ? 'un paso' : `${n} pasos`);
/** A cuánto está de que cambie el trato, por el lado al que se acerca. */
function brink(c: Campaign, f: FactionId, up: boolean): string {
  const { favor } = c.standing[f];
  const words = c.stage === 'rey' ? AT_COURT : MOODS;
  if (up) return favor >= FAME.mark ? '' : favor <= -FAME.mark ? `a ${steps(-FAME.mark + 1 - favor)} de que se les pase` : `a ${steps(FAME.mark - favor)} de «${words.contratan}»`;
  return favor <= -FAME.mark ? '' : favor >= FAME.mark ? `a ${steps(favor - FAME.mark + 1)} de perder su apoyo` : `a ${steps(favor + FAME.mark)} de «${words.precio}»`;
}

/** Qué cambia entre dos momentos: quién te mira de otra manera y qué se nota por ello. */
export function compare(a: Campaign, b: Campaign): Change[] {
  const out: Change[] = [];
  const crown = b.stage === 'rey';
  for (const f of factionsOf(b)) {
    const [was, now] = [a.standing[f], b.standing[f]];
    const { name } = FACTIONS[f];
    if (words(a, f) !== words(b, f)) out.push({ text: `${name}: de «${words(a, f)}» a «${words(b, f)}».`, good: now.favor > was.favor || (now.favor === was.favor && now.fear > was.fear) });
    else if (now.favor !== was.favor) {
      const up = now.favor > was.favor;
      const near = brink(b, f, up);
      out.push({ text: `${name}: ${f === 'pueblo' ? 'te mira' : 'te miran'} ${up ? 'mejor' : 'peor'}${near ? `, ${near}` : ''}.`.replace('Aquilonia: te miran', 'Aquilonia: te mira').replace('Cimmeria: te miran', 'Cimmeria: te mira').replace('La Guardia: te miran', 'La Guardia: te mira'), good: up });
    }
  }
  const hunts = (c: Campaign): boolean => factionsOf(c).some((f) => is(c, f, 'precio'));
  if (hunts(a) !== hunts(b)) out.push(hunts(b) ? { text: crown ? 'Un asesino irá a por ti en cada incursión.' : 'Un cazarrecompensas irá a por ti en cada incursión.', good: false } : { text: crown ? 'Se acabaron los asesinos a sueldo.' : 'Se acabaron los cazarrecompensas.', good: true });
  for (const [good, what] of [['wine', 'El vino'], ['repair', 'Afilar']] as const) {
    const [x, y] = [price(a, good), price(b, good)];
    if (x !== y) out.push({ text: `${what}: de ${x} a ${y} de oro.`, good: y < x });
  }
  if (crown) {
    const men = (c: Campaign): number => (is(c, 'pueblo', 'contratan') ? MEN.crowd : 0) - (is(c, 'pueblo', 'precio') ? MEN.crowd : 0);
    const d = men(b) - men(a);
    if (d) out.push({ text: `${Math.abs(d)} hombres ${d > 0 ? 'más' : 'menos'} por incursión.`, good: d > 0 });
    for (const t of TROOP_IDS) if (!declines(a, t) !== !declines(b, t)) out.push({ text: declines(b, t) ? `${TROOPS[t].name}: no vendrán.` : `${TROOPS[t].name}: vuelven a venir.`, good: !declines(b, t) });
    if (is(a, 'nobles', 'contratan') !== is(b, 'nobles', 'contratan')) out.push(is(b, 'nobles', 'contratan') ? { text: `Los nobles pondrán ${GOLD.nobles} de oro por incursión.`, good: true } : { text: `Los nobles dejan de poner ${GOLD.nobles} de oro por incursión.`, good: false });
  }
  return out;
}

/** Lo que traería comprar o decidir algo, sin contar el oro. */
export const foresee = (c: Campaign, good: Good): Change[] => (good === 'bury'
  ? [is(c, keeperOf(c), 'precio') ? { text: `Ahora mismo ${FACTIONS[keeperOf(c)].theirs} van a por ti: si sigue así, se la quedarán.`, good: false } : { text: `Se pierde si para entonces ${FACTIONS[keeperOf(c)].theirs} han puesto precio a tu cabeza.`, good: false }]
  : compare(c, buy({ ...c, gold: 9999 }, good)));

/** Lo que significa hoy cómo te mira cada uno. */
export function meaning(c: Campaign, f: FactionId): string {
  const [first] = factionsOf(c);
  const out: string[] = [];
  const good = f === first ? 'repair' : 'wine';
  const cost = price(c, good);
  if (is(c, f, 'precio')) out.push(f === 'pueblo' ? `${MEN.crowd} hombres menos y ningún arquero` : 'mandan a alguien a por ti');
  if (is(c, f, 'contratan')) out.push(f === 'pueblo' ? `${MEN.crowd} hombres más por incursión` : f === 'nobles' ? `ponen ${GOLD.nobles} de oro por incursión` : c.stage === 'mercenario' ? 'pagan más por tu espada' : `pagan ${GOLD.contract} de oro si golpeas a los otros`);
  if (is(c, f, 'temen')) out.push('se quiebran antes en la pelea');
  if (cost !== price({ ...c, standing: { ...c.standing, [f]: { favor: 0, fear: 0 } } }, good)) out.push(`${good === 'wine' ? 'el vino' : 'afilar'} te cuesta ${cost}`);
  const near = [brink(c, f, false), brink(c, f, true)].filter(Boolean).filter((t) => t.startsWith('a un paso'));
  const text = [...out, ...near].join('; ');
  return text ? `${text[0]!.toUpperCase()}${text.slice(1)}.` : 'Ni ayudan ni estorban.';
}

const pct = (k: number): string => `${Math.round(Math.abs(k - 1) * 100)}\u00a0%`;
/** Un arma frente a la que llevas: lo que más cambia, primero. */
export function versus(now: WeaponId, next: WeaponId): Change[] {
  if (now === next) return [{ text: 'Es la misma que llevas, sin gastar.', good: true }];
  const [a, b] = [WEAPONS[now], WEAPONS[next]];
  const rows = ([
    [b.damage / a.damage, 'Pega más', 'Pega menos'], [a.windup / b.windup, 'Más rápida', 'Más lenta'],
    [b.reach / a.reach, 'Llega más lejos', 'Llega menos lejos'], [a.stamina / b.stamina, 'Cansa menos', 'Cansa más'],
    [b.shieldDamage / a.shieldDamage, 'Rompe antes los escudos', 'Peor contra escudos'], [b.finishAt / a.finishAt, 'Remata antes', 'Remata más tarde'],
  ] as const).filter(([k]) => Math.abs(k - 1) > 0.06).sort((x, y) => Math.abs(Math.log(y[0])) - Math.abs(Math.log(x[0]))).map(([k, more, less]) => ({ text: `${k > 1 ? more : less}.`, good: k > 1 }));
  const out = [...rows.filter((r) => r.good).slice(0, 2), ...rows.filter((r) => !r.good).slice(0, 2)];
  if (b.twoHands && !a.twoHands) out.push({ text: 'Ocupa las dos manos: sin escudo.', good: false });
  if (a.twoHands && !b.twoHands) out.push({ text: 'Te deja una mano para el escudo.', good: true });
  if (Number.isFinite(b.uses) && !Number.isFinite(a.uses)) out.push({ text: `Se rompe a los ${b.uses} golpes.`, good: false });
  return out;
}

/** Lo que cambia al ponerse una prenda en lugar de la que ocupa su sitio. */
export function fitting(c: Campaign, id: GearId): Change[] {
  const now = wornIn(c, GEAR[id].slot);
  if (now === id) return [];
  const [a, b] = [now ? GEAR[now] : null, GEAR[id]];
  const out: Change[] = [];
  const hp = (b.hp ?? 0) - (a?.hp ?? 0);
  if (hp) out.push({ text: `${Math.abs(hp)} ${hp > 0 ? 'más' : 'menos'} de vida.`, good: hp > 0 });
  for (const [f, less, more] of [
    ['dodge', 'Rodar cansa menos', 'Rodar cansa más'],
    ['sight', 'Tardan más en verte', 'Te ven antes'], ['nerve', 'Se quiebran antes', 'Aguantan más sin quebrarse'],
  ] as const) {
    const k = (b[f] ?? 1) / (a?.[f] ?? 1);
    if (Math.abs(k - 1) > 0.03) out.push({ text: `${k < 1 ? less : more}: ${pct(k)}.`, good: k < 1 });
  }
  // Lo que cuenta es lo que cansa al final: el escudo grande solo ayuda con el escudo en la mano.
  const guard = (g: GearSpec | null, shield: boolean): number => (g?.block ?? 1) * (shield ? g?.shield ?? 1 : 1);
  const [held, bare] = [true, false].map((s) => guard(b, s) / guard(a, s)) as [number, number];
  const tires = (k: number, how: string): void => { if (Math.abs(k - 1) > 0.03) out.push({ text: `Bloquear ${how}cansa ${k < 1 ? 'menos' : 'más'}: ${pct(k)}.`, good: k < 1 }); };
  if (Math.abs(held - bare) < 0.03) tires(held, ''); else { tires(held, 'con escudo '); tires(bare, 'sin escudo '); }
  const pace = (b.pace ?? 1) / (a?.pace ?? 1);
  if (Math.abs(pace - 1) > 0.03) out.push({ text: pace < 1 ? 'Andas más despacio.' : 'Andas más deprisa.', good: pace > 1 });
  const men = (b.men ?? 0) - (a?.men ?? 0);
  if (men) out.push({ text: men > 0 ? 'Un hombre más a tu lado.' : 'Un hombre menos a tu lado.', good: men > 0 });
  return out.sort((x, y) => Number(y.good) - Number(x.good));
}

/** Lo que ganas y lo que pierdes al quedarte con una recompensa. */
export function verdict(c: Campaign, o: Offer): Change[] {
  if (o.weapon) return versus(c.weapon, o.weapon);
  if (o.gear) return c.gear.includes(o.gear) ? [{ text: `Ya la tienes: esta la vendes por ${GOLD.spare} de oro.`, good: true }] : fitting(c, o.gear);
  if (o.sworn) return [{ text: 'Un compañero que no cobra.', good: true }];
  return o.favor ? compare(c, take(c, o)) : [];
}
