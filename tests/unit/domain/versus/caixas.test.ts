import { describe, expect, it } from 'vitest';
import { caixaDisputaAoAlcance, caixasDeDisputa, itemDaCaixa } from '../../../../src/domain/versus/caixas.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

// Chão plano em z = 100 de 0 a 300, com lacuna de 88 a 93 (a caixa não pode cair nela).
const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [88, 100],
    ],
  },
  {
    vertices: [
      [93, 100],
      [300, 100],
    ],
  },
]);

describe('caixas de disputa (spec 009, FR-010, US4)', () => {
  it('distribui as caixas pelo espaçamento, sem passar da margem final', () => {
    const cx = caixasDeDisputa(perfil, 0, 300, 50);
    expect(cx.map((c) => c.indice)).toEqual([1, 2, 3, 4, 5]);
    expect(cx.map((c) => Math.round(c.x))).toEqual([50, 100, 150, 200, 250]);
    expect(cx.every((c) => c.z === 100)).toBe(true);
    // Ids estáveis: as duas pistas (mesmo perfil) numeram as caixas igual.
    expect(cx.map((c) => c.id)).toEqual(caixasDeDisputa(perfil, 0, 300, 50).map((c) => c.id));
  });

  it('desloca a caixa que cairia numa lacuna ou perto dela', () => {
    const cx = caixasDeDisputa(perfil, 0, 300, 90);
    const c = cx.find((q) => q.indice === 1)!;
    expect(c.x).not.toBeCloseTo(90, 0); // 90 está dentro da lacuna 88–93
    expect(perfil.z(c.x - 1)).not.toBeNull();
    expect(perfil.z(c.x + 1)).not.toBeNull();
  });

  it('evita as posições de outras caixas da fase', () => {
    const cx = caixasDeDisputa(perfil, 0, 300, 50, [150]);
    const c = cx.find((q) => q.indice === 3)!;
    expect(Math.abs(c.x - 150)).toBeGreaterThanOrEqual(2);
  });

  it('espaçamento inválido não gera caixas', () => {
    expect(caixasDeDisputa(perfil, 0, 300, 0)).toEqual([]);
    expect(caixasDeDisputa(perfil, 0, 30, 50)).toEqual([]);
  });

  it('só alcança caixa fechada, no chão e dentro do alcance', () => {
    const cx = caixasDeDisputa(perfil, 0, 300, 50);
    const [c1, c2] = cx as [(typeof cx)[number], (typeof cx)[number]];
    expect(caixaDisputaAoAlcance(cx, new Set(), c1.x + 0.5, c1.z, 1)?.id).toBe(c1.id);
    expect(caixaDisputaAoAlcance(cx, new Set(), c1.x + 1.5, c1.z, 1)).toBeNull();
    expect(caixaDisputaAoAlcance(cx, new Set(), c1.x, c1.z + 1, 1)).toBeNull(); // no ar
    expect(caixaDisputaAoAlcance(cx, new Set([c1.id]), c1.x, c1.z, 1)).toBeNull(); // já aberta
    expect(caixaDisputaAoAlcance(cx, new Set([c1.id]), c2.x, c2.z, 1)?.id).toBe(c2.id);
  });

  it('o item de cada caixa é determinístico por (semente, caixa) e igual para os dois jogadores', () => {
    const itens = ['tatu-bola', 'redemoinho'] as const;
    const a = Array.from({ length: 40 }, (_, i) => itemDaCaixa(123, i + 1, itens));
    const b = Array.from({ length: 40 }, (_, i) => itemDaCaixa(123, i + 1, itens));
    expect(a).toEqual(b);
    expect(new Set(a)).toEqual(new Set(itens));
    // Outra semente (revanche) embaralha.
    const c = Array.from({ length: 40 }, (_, i) => itemDaCaixa(124, i + 1, itens));
    expect(c).not.toEqual(a);
  });
});
