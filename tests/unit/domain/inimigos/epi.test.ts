import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/bestiario.json' with { type: 'json' };
import {
  avancarEPI,
  caixaAoAlcance,
  caixasDaFase,
  criarEPI,
  receberEPI,
  sofrerDano,
} from '../../../../src/domain/inimigos/epi.ts';
import { carregarBestiario } from '../../../../src/domain/inimigos/parametros.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const p = carregarBestiario(arquivo);
const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [100, 100],
    ],
  },
]);

describe('EPIs complementares (US4, FR-006)', () => {
  it('sem proteção, dano é derrota (004)', () => {
    expect(sofrerDano(criarEPI(), p)).toBe('derrota');
  });

  it('a perneira absorve um dano e deixa 2 s invulnerável (US4.2)', () => {
    const e = criarEPI();
    receberEPI(e, 'perneira', p);
    expect(sofrerDano(e, p)).toBe('perneira');
    expect(e).toMatchObject({ perneira: false, invulneravelS: 2 });
    expect(sofrerDano(e, p)).toBe('imune');
    avancarEPI(e, 2.01);
    expect(e.invulneravelS).toBe(0);
    expect(sofrerDano(e, p)).toBe('derrota');
  });

  it('repelente dura 15 s; luvas ficam', () => {
    const e = criarEPI();
    receberEPI(e, 'repelente', p);
    receberEPI(e, 'luvas', p);
    expect(e.repelenteS).toBe(15);
    avancarEPI(e, 10);
    expect(e.repelenteS).toBeCloseTo(5);
    receberEPI(e, 'repelente', p);
    expect(e.repelenteS).toBe(15);
    avancarEPI(e, 16);
    expect(e).toMatchObject({ repelenteS: 0, luvas: true });
  });
});

describe('caixas de equipamento (FR-007)', () => {
  const caixas = caixasDaFase(
    [
      { tipo: 'caixa', x: 10, props: { conteudo: 'perneira' } },
      { tipo: 'tatu', x: 12 },
      { tipo: 'caixa', x: 30, props: { conteudo: 'repelente' } },
    ],
    perfil,
  );

  it('lista as caixas com conteúdo e id estável', () => {
    expect(caixas).toEqual([
      { id: 'caixa-0', x: 10, z: 100, conteudo: 'perneira' },
      { id: 'caixa-2', x: 30, z: 100, conteudo: 'repelente' },
    ]);
  });

  it('abre a caixa fechada a até 1 m, com Romário no chão', () => {
    expect(caixaAoAlcance(caixas, new Set(), 10.8, 100, p)?.id).toBe('caixa-0');
    expect(caixaAoAlcance(caixas, new Set(['caixa-0']), 10.8, 100, p)).toBeNull();
    expect(caixaAoAlcance(caixas, new Set(), 12, 100, p)).toBeNull();
    expect(caixaAoAlcance(caixas, new Set(), 10, 101.5, p)).toBeNull();
  });
});
