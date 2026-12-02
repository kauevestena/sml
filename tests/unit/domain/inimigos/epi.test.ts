import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/inimigos.json' with { type: 'json' };
import { entidadesAtivas } from '../../../../src/domain/fase/piquetes.ts';
import {
  abrirCaixaProxima,
  aplicarEpi,
  avancarEpi,
  caixaProxima,
  caixasDaFase,
  criarEstadoEpi,
  sofrerDano,
} from '../../../../src/domain/inimigos/epi.ts';
import { carregarParametrosInimigos } from '../../../../src/domain/inimigos/parametros.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const p = carregarParametrosInimigos(arquivo);
const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [100, 100],
    ],
  },
]);

describe('EPIs complementares: perneira, luvas e repelente (US4, FR-006)', () => {
  it('perneira absorve 1 dano e ativa 2 s de invulnerabilidade piscando; sem ela o dano derrota (US4.2, US1.2)', () => {
    const e = criarEstadoEpi();
    expect(e).toEqual({
      perneira: false,
      luvas: false,
      repelenteRestanteS: 0,
      invulneravelRestanteS: 0,
    });
    expect(sofrerDano(e, p)).toBe('derrota');

    aplicarEpi(e, 'perneira', p);
    expect(e.perneira).toBe(true);
    expect(sofrerDano(e, p)).toBe('absorvido');
    expect(e.perneira).toBe(false);
    expect(e.invulneravelRestanteS).toBe(2);

    // Durante os 2 s de invulnerabilidade, novos contatos são ignorados.
    expect(sofrerDano(e, p)).toBe('ignorado');
    avancarEpi(e, 1.5);
    expect(e.invulneravelRestanteS).toBeCloseTo(0.5, 6);
    expect(sofrerDano(e, p)).toBe('ignorado');
    avancarEpi(e, 0.6);
    expect(e.invulneravelRestanteS).toBe(0);
    expect(sofrerDano(e, p)).toBe('derrota');
  });

  it('repelente dura 15 s e pode coexistir com luvas e perneira (US4.3, FR-006)', () => {
    const e = criarEstadoEpi();
    aplicarEpi(e, 'luvas', p);
    aplicarEpi(e, 'perneira', p);
    aplicarEpi(e, 'repelente', p);
    expect(e).toEqual({
      perneira: true,
      luvas: true,
      repelenteRestanteS: 15,
      invulneravelRestanteS: 0,
    });
    avancarEpi(e, 10);
    expect(e.repelenteRestanteS).toBeCloseTo(5, 6);
    avancarEpi(e, 6);
    expect(e.repelenteRestanteS).toBe(0);
    expect(e.luvas).toBe(true);
    expect(e.perneira).toBe(true);
  });
});

describe('caixas de equipamento (FR-006, FR-007)', () => {
  const entidades = [
    { tipo: 'caixa', x: 20, props: { epi: 'perneira' as const } },
    { tipo: 'caixa', x: 35, z: 102, props: { epi: 'luvas' as const } },
    { tipo: 'caixa', x: 150, props: { epi: 'repelente' as const } }, // fora do terreno sem z -> ignorada
    { tipo: 'piquete', x: 10 },
  ];

  it('só aparecem quando a partida tem inimigos (Speedrun Difícil — FR-006)', () => {
    expect(caixasDaFase(entidadesAtivas(entidades, { inimigos: false }), perfil)).toEqual([]);
    const caixas = caixasDaFase(entidadesAtivas(entidades, { inimigos: true }), perfil);
    expect(caixas).toEqual([
      { id: 'caixa-0', x: 20, z: 100, epi: 'perneira', aberta: false },
      { id: 'caixa-1', x: 35, z: 102, epi: 'luvas', aberta: false },
    ]);
  });

  it('abre com o botão de ação apenas quando fechada e dentro do alcance (FR-007)', () => {
    const caixas = caixasDaFase(entidades, perfil);
    expect(caixaProxima(caixas, 15, 100, p.epi.alcanceCaixaM)).toBeNull();
    expect(caixaProxima(caixas, 20.5, 100, p.epi.alcanceCaixaM)?.id).toBe('caixa-0');
    const aberta = abrirCaixaProxima(caixas, 20.5, 100, p.epi.alcanceCaixaM);
    expect(aberta?.epi).toBe('perneira');
    expect(caixas[0]!.aberta).toBe(true);
    // Uma vez aberta, não abre de novo.
    expect(abrirCaixaProxima(caixas, 20.5, 100, p.epi.alcanceCaixaM)).toBeNull();
    // Caixa elevada exige estar na altura dela.
    expect(abrirCaixaProxima(caixas, 35, 100, p.epi.alcanceCaixaM)).toBeNull();
    expect(abrirCaixaProxima(caixas, 35, 101.6, p.epi.alcanceCaixaM)?.epi).toBe('luvas');
  });
});
