import type { Fighter, Spot, World } from './types';
import { isFighting, kill, setState, vanish } from './fighter';
import { join } from './ai';
import { alarm } from './stealth';
import { mark, marked } from './goals';
import { KINDS, RULES } from './tuning';

/** El robo de la torre: los fuegos de brujo, que levantan a los muertos y ven por Yara, y el Corazón, de donde saca su magia. */

/** El fuego que alumbra esta pelea, si sigue encendido. */
export const flameOf = (w: World): Spot | undefined => w.spots.find((s) => s.kind === 'fire' && s.of === w.encounter && !marked(w, s.id));

/** Mientras arde, a uno de los caídos lo pone en pie. A los muertos los levanta cada vez que caen: de eso se ocupa `kill`. */
export function kindle(w: World): void {
  if (w.phase !== 'fight' || marked(w, 'alzado', w.encounter) || !flameOf(w)) return;
  const f = w.foes.find((o) => o.encounter === w.encounter && o.state === 'dead' && o.t >= RULES.flameRaises && KINDS[o.kind].side !== null && !KINDS[o.kind].rises);
  if (!f) return;
  mark(w, 'alzado');
  const u = join(w, 'undead', f.x, f.z);
  u.risen = true;
  setState(u, 'down', 50);
  setState(f, 'gone');
  w.events.push({ type: 'raised', id: u.id, x: u.x, z: u.z });
}

/** Sin fuego, los que estaban por levantarse ya no se levantan, y los demás se quedan un momento sin saber qué hacer. */
export function snuff(w: World): void {
  if (w.phase !== 'fight') return;
  for (const f of w.foes) {
    // El altar era de Tsotha: lo acusa.
    if (f.kind === 'warlock' && isFighting(f)) { f.engaged = 0; f.hp = Math.max(1, f.hp - f.maxHp * RULES.altarTakes); setState(f, 'stagger', RULES.heartStuns); }
    if (f.kind !== 'undead' || !isFighting(f)) continue;
    if (f.state === 'down') kill(w, f, 'blade', true);
    else setState(f, 'stagger', RULES.flameStuns);
  }
}

/** Con el Corazón en la mano: si Yara soñaba, despierta; sus copias se deshacen y él acusa el golpe. */
export function tearOut(w: World): void {
  const yara = w.foes.find((f) => f.kind === 'sorcerer' && !f.illusion && isFighting(f));
  for (const f of w.foes) if (f.illusion && isFighting(f)) vanish(w, f);
  if (!yara) return;
  if (!yara.aware) alarm(w, yara);
  yara.engaged = 0;
  setState(yara, 'stagger', RULES.heartStuns);
}

/** Con cuánta vida se levanta un muerto al que acaban de tumbar; 0 si ya no se levanta. Con el fuego encendido vuelve una y otra vez, cada vez más flojo. */
export function risesWith(w: World, f: Fighter, heavy: boolean): number {
  if (!KINDS[f.kind].rises) return 0;
  // En la llanura los levanta Tsotha en persona, y no da abasto.
  if (flameOf(w)) return f.stage < (w.level.boss === 'warlock' ? 1 : RULES.flameRises) ? f.maxHp * 0.6 ** ++f.stage : 0;
  return f.risen || heavy ? 0 : f.maxHp * 0.6;
}
