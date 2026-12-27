import { isFighting, isGone, timing } from '../src/sim/fighter';
import { ATTACKS, RULES } from '../src/sim/tuning';
import type { World } from '../src/sim/types';
import { canSpare } from '../src/sim/world';
import { input } from '../test/helpers';
import { clumsy, type Bot } from '../test/bots';

const MAGIC = new Set(['bolt', 'eruption', 'serpents']);

/**
 * El torpe de las pruebas, con dos cosas que hace cualquiera: apartarse, tarde, de lo que brilla en el suelo o viene volando,
 * y dar dos golpes seguidos cuando tiene a alguien delante. Mira cada `every` fotogramas y de cada `miss` avisos se le pasa uno.
 */
export function newcomer(every: number, miss = 4): Bot {
  const by = clumsy(every);
  let next = 0;
  let plan: ReturnType<typeof input> | null = null;
  let seen = 0;
  let again = 0;
  return (w: World) => {
    const h = w.hero;
    if (w.phase === 'choice') return input(canSpare(w) && w.nextId % 2 === 1 ? { block: w.phaseT % 60 > 50 } : { grab: w.phaseT % 60 === 50 });
    if (w.frame >= next) {
      next = w.frame + every;
      plan = null;
      const fire = w.hazards.find((z) => z.t > 12 && z.t < RULES.hazardWarn + 14 && Math.abs(z.x - h.x) < 56 && Math.abs(z.z - h.z) < 34);
      const shot = w.shots.find((s) => (h.x - s.x) * s.vx > 0 && Math.abs(h.x - s.x) < 260 && Math.abs(s.z - h.z) < (s.kind === 'bolt' ? 46 : 30));
      if ((fire || shot) && ++seen % miss !== 0) {
        if (fire) plan = input({ x: h.x - w.camX < 200 ? 1 : h.x - w.camX > 760 ? -1 : Math.sign(h.x - fire.x) || 1, z: h.z > 55 ? -1 : 1, dodge: fire.t > 30 && h.stamina > 30 });
        // Se quita de su línea sin dejar de acercarse, hacia el lado en que ya esté.
        else plan = shot!.kind === 'bolt' ? input({ x: -Math.sign(shot!.vx) * 0.8, z: h.z < 14 ? 1 : h.z > 96 ? -1 : Math.sign(h.z - shot!.z) || 1 }) : input({ block: true, x: -Math.sign(shot!.vx) });
        return plan;
      }
      const foe = w.foes.some((f) => isFighting(f) && !isGone(f) && f.state !== 'down' && Math.abs(f.x - h.x) < 110 && Math.abs(f.z - h.z) < 26);
      const wind = w.foes.some((f) => f.state === 'attack' && f.attack && f.t > 10 && f.t < timing(w, f, f.attack).windup && Math.abs(f.x - h.x) < ATTACKS[f.attack].reach + 30);
      again = foe && !wind ? w.frame + Math.floor(every / 2) : 0;
    } else if (plan) return { ...plan, dodge: false };
    let did = by(w);
    // Plantarse con la guardia alta ante un mago se prueba una vez: el juego dice que el acero no para la magia, y se corre a por él.
    const mage = did.block ? w.foes.find((f) => f.state === 'attack' && f.attack && MAGIC.has(f.attack)) : undefined;
    if (mage && !w.foes.some((f) => f !== mage && f.state === 'attack' && Math.abs(f.x - h.x) < 150)) {
      const [dx, dz] = [mage.x - h.x, mage.z - h.z];
      did = input(Math.abs(dx) > 90 || Math.abs(dz) > 20 ? { x: Math.sign(dx), z: Math.abs(dz) > 12 ? Math.sign(dz) : 0 } : { light: w.frame % every === 0, x: Math.sign(dx) * 0.3 });
    }
    return w.frame === again && !did.block ? { ...did, light: true } : did;
  };
}
