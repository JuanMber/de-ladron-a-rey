import { describe, expect, it } from 'vitest';
import { newCampaign, sanitizeCampaign, skipTo } from '../src/campaign/campaign';
import { Controls } from '../src/input';
import { step } from '../src/sim/world';
import { Turns } from '../src/turns';
import { quickOrders, readOrder } from '../src/ui/turnPanel';
import { arena } from './helpers';

describe('por turnos, en pantalla', () => {
  it('lee la orden y si debe pararse en los avisos', () => {
    expect(readOrder(' pesado 30 ')).toEqual({ orders: 'pesado 30', options: { alert: true } });
    expect(readOrder('esquivar 12, pesado 40!')).toEqual({ orders: 'esquivar 12, pesado 40', options: { alert: false } });
  });

  it('todos los botones son órdenes que se entienden', () => {
    const w = arena([{ kind: 'brute', dx: 200 }]);
    const controls = new Controls();
    const turns = new Turns(() => w, controls, () => step(w, controls.sample()), () => '');
    const quick = quickOrders(w);
    expect(quick.length).toBeGreaterThan(6);
    for (const [, text] of quick) { const { orders, options } = readOrder(text); turns.act(orders, options); }
  });

  it('el botón del salto rompe el escudo de un bruto, sin depender de los reflejos', () => {
    const w = arena([{ kind: 'brute', dx: 190 }]);
    const controls = new Controls();
    const turns = new Turns(() => w, controls, () => step(w, controls.sample()), () => '');
    const jump = quickOrders(w).find(([label]) => label === 'Salto con mazazo')![1];
    const { orders, options } = readOrder(jump);
    turns.act(orders, options);
    expect(w.foes[0]!.shield).toBe(0);
  });

  it('se puede empezar por la pelea en la que se iba, sin hacer retroceder a nadie', () => {
    const c = skipTo(newCampaign(), 4);
    expect(c.halfway).toEqual({ id: 'callejon', at: 3 });
    expect(c.gold).toBeGreaterThan(newCampaign().gold);
    expect(sanitizeCampaign(JSON.parse(JSON.stringify(c)))).toEqual(c);
    expect(skipTo(c, 4)).toBe(c);
    expect(skipTo(c, 2)).toBe(c);
    expect(skipTo(c, NaN)).toBe(c);
    const done = { ...newCampaign(), done: { callejon: 'killed' as const } };
    expect(skipTo(done, 5)).toBe(done);
  });
});
