import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/bestiario.json' with { type: 'json' };
import { atualizarCriaturas, type ContextoCriaturas } from '../../../../src/domain/inimigos/criaturas.ts';
import { carregarBestiario } from '../../../../src/domain/inimigos/parametros.ts';
import { criaturaDoItem, type AlvoLancamento } from '../../../../src/domain/versus/lancamento.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const p = carregarBestiario(arquivo);
const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [200, 100],
    ],
  },
]);
const alvo = (extra: Partial<AlvoLancamento> = {}): AlvoLancamento => ({
  xRival: 100,
  dirRival: 1,
  xMiraEmEspera: 90,
  xMin: 0,
  xMax: 200,
  ...extra,
});
const ctx = (a: AlvoLancamento): ContextoCriaturas => ({
  perfil,
  xMin: a.xMin,
  xMax: a.xMax,
  romario: { x: a.xRival, z: 100, dir: a.dirRival, disparada: false },
  repelente: false,
  xMiraEmEspera: a.xMiraEmEspera,
});

describe('lançamento de item na pista do rival (spec 009, FR-010, US4)', () => {
  it('tatu-bola: nasce à frente do rival, enrolada e rolando em direção à mira de ré', () => {
    const c = criaturaDoItem('tatu-bola', alvo(), perfil, 10, 'item-1')!;
    expect(c.tipo).toBe('tatu');
    expect(c.estado).toBe('rolando');
    expect(c.x).toBeCloseTo(110, 9);
    expect(c.dir).toBe(-1);
    expect(c.id).toBe('item-1');
  });

  it('a bola alcança a mira de ré e perturba o PM (uma vez)', () => {
    const a = alvo({ xRival: 100, xMiraEmEspera: 60 });
    const c = criaturaDoItem('tatu-bola', a, perfil, 10, 'item-1')!;
    const eventos = [];
    for (let i = 0; i < 60 * 8; i++) eventos.push(...atualizarCriaturas([c], ctx(a), p, 1 / 60));
    const perturbacoes = eventos.filter((e) => e.tipo === 'perturbou');
    expect(perturbacoes).toHaveLength(1);
    expect(perturbacoes[0]).toMatchObject({ x: 60 });
  });

  it('redemoinho: o Saci avança até a mira de ré e se dissipa perturbando', () => {
    const a = alvo({ xRival: 100, xMiraEmEspera: 90 });
    const c = criaturaDoItem('redemoinho', a, perfil, 10, 'item-2')!;
    expect(c.tipo).toBe('saci');
    expect(c.estado).toBe('ativa');
    expect(c.x).toBeCloseTo(110, 9);
    const eventos = [];
    for (let i = 0; i < 60 * 12; i++) eventos.push(...atualizarCriaturas([c], ctx(a), p, 1 / 60));
    expect(eventos.filter((e) => e.tipo === 'perturbou')).toHaveLength(1);
    expect(c.estado === 'dissipada' || c.estado === 'fora').toBe(true);
  });

  it('rival indo para a esquerda: o item nasce à esquerda dele', () => {
    const c = criaturaDoItem('tatu-bola', alvo({ dirRival: -1, xMiraEmEspera: 120 }), perfil, 10, 'i')!;
    expect(c.x).toBeCloseTo(90, 9);
    expect(c.dir).toBe(1); // em direção à mira, que está atrás dele
  });

  it('sem mira em espera, o tatu rola de volta na direção do rival (sem efeito se nada o espera)', () => {
    const c = criaturaDoItem('tatu-bola', alvo({ xMiraEmEspera: null }), perfil, 10, 'i')!;
    expect(c.dir).toBe(-1);
    const a = alvo({ xMiraEmEspera: null });
    const eventos = [];
    for (let i = 0; i < 60 * 8; i++) eventos.push(...atualizarCriaturas([c], ctx(a), p, 1 / 60));
    expect(eventos.some((e) => e.tipo === 'perturbou')).toBe(false);
  });

  it('respeita os limites da fase e a lacuna: recua até achar chão', () => {
    const comLacuna = new Perfil([
      {
        vertices: [
          [0, 100],
          [105, 100],
        ],
      },
      {
        vertices: [
          [120, 100],
          [200, 100],
        ],
      },
    ]);
    const c = criaturaDoItem('tatu-bola', alvo({ xRival: 100 }), comLacuna, 10, 'i')!;
    expect(c.x).toBeLessThanOrEqual(105);
    expect(comLacuna.z(c.x)).not.toBeNull();
    const perto = criaturaDoItem('redemoinho', alvo({ xRival: 195 }), perfil, 10, 'i')!;
    expect(perto.x).toBeLessThanOrEqual(199);
  });

  it('sem chão algum à frente, não lança (null)', () => {
    const estreito = new Perfil([
      {
        vertices: [
          [0, 100],
          [100, 100],
        ],
      },
    ]);
    // Rival na ponta direita do chão: nada à frente nem entre ele e o ponto.
    expect(criaturaDoItem('tatu-bola', alvo({ xRival: 100 }), estreito, 10, 'i')).toBeNull();
  });
});
