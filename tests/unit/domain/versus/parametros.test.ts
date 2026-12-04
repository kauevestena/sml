import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { carregarVersus } from '../../../../src/domain/versus/parametros.ts';

const bruto = (): Record<string, unknown> => JSON.parse(readFileSync('public/data/versus.json', 'utf8'));

describe('versus.json (spec 009, FR-016)', () => {
  it('o arquivo do jogo é válido e tem os valores iniciais da spec', () => {
    const p = carregarVersus(bruto());
    expect(p).toMatchObject({
      pesoTempo: 0.5,
      pesoPrecisao: 0.5,
      fatorLimite: 2,
      penalidadeS: 10,
      janelaFinalS: 60,
      caixasEspacamentoM: 45,
      lancamentoAFrenteM: 10,
    });
    expect(p.itens).toEqual(['tatu-bola', 'redemoinho']);
  });

  it.each([
    ['tipo normativo', (b: Record<string, unknown>) => (b.tipo = 'normativo'), /tipo/],
    ['pesos que não somam 1', (b: Record<string, unknown>) => (b.pesoTempo = 0.9), /soma/],
    ['fator ≤ 1', (b: Record<string, unknown>) => (b.fatorLimite = 1), /fatorLimite/],
    ['penalidade negativa', (b: Record<string, unknown>) => (b.penalidadeS = -1), /penalidadeS/],
    ['itens vazios', (b: Record<string, unknown>) => (b.itens = []), /itens/],
    ['item desconhecido', (b: Record<string, unknown>) => (b.itens = ['dragao']), /item/],
    [
      'espaçamento de caixas zero',
      (b: Record<string, unknown>) => (b.caixasEspacamentoM = 0),
      /caixasEspacamentoM/,
    ],
    [
      'lançamento colado no rival',
      (b: Record<string, unknown>) => (b.lancamentoAFrenteM = 1),
      /lancamentoAFrenteM/,
    ],
    ['contagem zero', (b: Record<string, unknown>) => (b.contagemS = 0), /contagemS/],
  ])('rejeita: %s', (_n, quebrar, erro) => {
    const b = bruto();
    quebrar(b);
    expect(() => carregarVersus(b)).toThrow(erro);
  });
});
