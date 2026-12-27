import { describe, expect, it } from 'vitest';
import { canPardon, kingCampaign, newCampaign, nextStage, NODES, OFFERS, sanitizeCampaign, settle, take, veteranCampaign, type Campaign, type Fate, type Outcome } from '../src/campaign/campaign';
import { ending, epilogue, isLived, opening, otherwise, saga } from '../src/campaign/saga';
import { LEVELS, type LevelId } from '../src/sim/levels';

const won = (level: LevelId, fate: Fate): Outcome => ({ level, ending: fate, finished: 3, spared: 1, robbed: 0, weapon: 'sword', uses: 0, wine: 1, against: 'corona', realm: null });
function live(c: Campaign, fate: Fate, skip: readonly LevelId[] = []): Campaign {
  for (;;) {
    for (const n of NODES.filter((m) => m.stage === c.stage && !skip.includes(m.id) && !c.done[m.id])) {
      c = settle(c, won(n.id, fate)).campaign;
      if (c.pending) c = take(c, OFFERS[n.id][0]!);
    }
    if (c.stage === 'rey') return c;
    c = nextStage(c);
  }
}
const reload = (c: Campaign): Campaign => sanitizeCampaign(JSON.parse(JSON.stringify(c)))!;
const old = (c: Campaign): Campaign => { const raw = JSON.parse(JSON.stringify(c)); delete raw.start; return sanitizeCampaign(raw)!; };

describe('tu historia', () => {
  it('sabe qué has jugado tú y qué te vino dado', () => {
    const [whole, war, king] = [live(newCampaign(), 'killed'), live(veteranCampaign(), 'killed'), live(kingCampaign(), 'killed')];
    expect([whole, war, king].map((c) => (['ladron', 'mercenario', 'rey'] as const).map((s) => isLived(c, s)))).toEqual([[true, true, true], [false, true, true], [false, false, true]]);
    for (const c of [whole, war, king]) expect(reload(c)).toEqual(c);
  });

  it('una partida de antes lo recupera sin que nadie lo hubiera apuntado', () => {
    for (const c of [veteranCampaign(), kingCampaign(), live(veteranCampaign(), 'spared'), live(kingCampaign(), 'killed'), live(newCampaign(), 'spared'), live(newCampaign(), 'spared', ['mazmorras'])]) expect(old(c)).toEqual(c);
  });

  it('el final no cuenta como tuyo lo que no jugaste', () => {
    const king = saga(live(kingCampaign(), 'killed'));
    expect(king.map((s) => s.lived)).toEqual([false, false, true]);
    expect(king[0]!.lines).toEqual(['De estos años solo sabes lo que cuentan otros. No los has vivido tú.']);
    const whole = saga(live(newCampaign(), 'spared', ['mazmorras', 'foso']));
    expect(whole.map((s) => s.lines.length)).toEqual([3, 3, 5]);
    expect(epilogue(live(newCampaign(), 'spared')).join()).not.toBe(epilogue(live(newCampaign(), 'killed')).join());
  });

  it('invita a lo que esta vida no vio, y solo a eso', () => {
    expect(otherwise(live(kingCampaign(), 'killed'))[0]).toContain('Empezar de ladrón');
    expect(otherwise(live(newCampaign(), 'spared', ['foso']))[0]).toBe('Pasar por el foso, que esta vez no llegaste a pisar.');
    const said = [otherwise(live(newCampaign(), 'killed')), otherwise(live(newCampaign(), 'spared'))];
    for (const s of said) expect(s).toHaveLength(3);
    expect(said[0]!.filter((t) => said[1]!.includes(t))).toEqual([]);
  });

  it('las estampas se pueden pintar: el sitio existe y no hay nadie todavía', () => {
    for (const c of [newCampaign(), veteranCampaign(), kingCampaign(), nextStage(live(newCampaign(), 'killed').stage === 'rey' ? { ...newCampaign(), done: { torre: 'killed' } } : newCampaign())]) {
      for (const s of [...opening(c), ...ending(c)]) {
        expect(s.lines.join('').length, s.title).toBeGreaterThan(20);
        if (s.at.startsWith('mapa-') || s.at.startsWith('cuadro-')) continue;
        expect(s.x!, s.at).toBeLessThan(LEVELS[s.at as LevelId].encounters[0]!.x - 100);
      }
    }
  });

  it('el resumen dice lo que elegiste y lo que volverá', () => {
    const r = settle(newCampaign(), won('callejon', 'spared'));
    expect(r.chosen).toEqual(['Capitán de la guardia: perdón.', 'Dejaste ir a un vencido.', 'Remataste a 3 en el suelo.']);
    expect(r.owed).toHaveLength(1);
    expect(settle(r.campaign, won('callejon', 'spared')).owed).toEqual([]);
    for (const n of NODES) expect(settle(n.stage === 'rey' ? kingCampaign() : n.stage === 'mercenario' ? veteranCampaign() : newCampaign(), won(n.id, 'killed')).chosen[0], n.id).toContain(canPardon(n.id) ? 'muerte' : 'hechiceros');
  });
});
