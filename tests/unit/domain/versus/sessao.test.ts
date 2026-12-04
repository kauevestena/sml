import { describe, expect, it } from 'vitest';
import { Disputa } from '../../../../src/domain/versus/sessao.ts';
import type { ParametrosVersus } from '../../../../src/domain/versus/parametros.ts';

const params: ParametrosVersus = {
  pesoTempo: 0.5,
  pesoPrecisao: 0.5,
  fatorLimite: 2,
  penalidadeS: 10,
  janelaFinalS: 60,
  limiteSegurancaS: 600,
  contagemS: 3,
  recargaItemS: 15,
  caixasEspacamentoM: 45,
  lancamentoAFrenteM: 10,
  itens: ['tatu-bola', 'redemoinho'],
};
const nova = (modo: 'velocidade' | 'precisao' | 'pontos' = 'velocidade') =>
  new Disputa({ modo, params, tRefS: 100 });
const fechamento = (ecMm = 2) => ({ ecMm, toleranciaMm: 12 });

describe('sessão de disputa (spec 009, FR-007, FR-008)', () => {
  it('começa na contagem regressiva sincronizada; o relógio só anda depois dela', () => {
    const d = nova();
    expect(d.estado).toBe('contagem');
    d.avancar(1);
    expect(d.contagemRestanteS).toBeCloseTo(2, 9);
    expect(d.relogioS).toBe(0);
    d.avancar(2.5); // 0,5 s passa para o jogo
    expect(d.estado).toBe('jogo');
    expect(d.relogioS).toBeCloseTo(0.5, 9);
  });

  it('conclusão antes da largada é ignorada', () => {
    const d = nova();
    expect(d.concluir(0, fechamento())).toBe(false);
    expect(d.estado).toBe('contagem');
  });

  it('o primeiro a concluir abre a janela final de 60 s para o outro', () => {
    const d = nova();
    d.avancar(3 + 80);
    expect(d.concluir(0, fechamento())).toBe(true);
    expect(d.estado).toBe('janelaFinal');
    expect(d.janelaRestanteS).toBeCloseTo(60, 9);
    d.avancar(30);
    expect(d.janelaRestanteS).toBeCloseTo(30, 9);
    expect(d.concluir(1, fechamento(5))).toBe(true);
    expect(d.estado).toBe('resultado');
    expect(d.resultado).toMatchObject({ vencedor: 'P1', motivo: 'tempo' });
  });

  it('janela esgotada: o outro "não concluiu" e perde', () => {
    const d = nova('pontos');
    d.avancar(3 + 50);
    d.concluir(1, fechamento());
    d.avancar(60);
    expect(d.estado).toBe('resultado');
    expect(d.resultado).toMatchObject({ vencedor: 'P2', motivo: 'naoConcluiu' });
    expect(d.resultado!.pontos![0]).toBe(0);
  });

  it('penalidade de 10 s soma ao tempo e pode inverter o vencedor (Velocidade)', () => {
    const d = nova();
    d.avancar(3 + 70);
    d.penalizar(0);
    d.concluir(0, fechamento()); // 70 + 10 = 80
    d.avancar(5);
    d.concluir(1, fechamento()); // 75
    expect(d.tempoFinalS(0)).toBeCloseTo(80, 9);
    expect(d.tempoFinalS(1)).toBeCloseTo(75, 9);
    expect(d.resultado).toMatchObject({ vencedor: 'P2', motivo: 'tempo' });
    expect(d.penalidades(0)).toBe(1);
  });

  it('Precisão: a penalidade não altera a nota; o limite de segurança encerra a partida', () => {
    const d = nova('precisao');
    d.avancar(3 + 10);
    d.penalizar(0);
    d.concluir(0, fechamento(3));
    // Janela final em Precisão = o que resta do limite de segurança.
    expect(d.janelaRestanteS).toBeCloseTo(600 - 10, 9);
    d.avancar(590);
    expect(d.estado).toBe('resultado');
    expect(d.resultado).toMatchObject({ vencedor: 'P1', motivo: 'naoConcluiu' });
    expect(d.resultado!.qualidade[0]).toBeCloseTo(75, 9);
  });

  it('Precisão sem ninguém concluir: sem vencedor ao fim do limite de segurança', () => {
    const d = nova('precisao');
    d.avancar(3 + 599);
    expect(d.estado).toBe('jogo');
    d.avancar(2);
    expect(d.estado).toBe('resultado');
    expect(d.resultado).toMatchObject({ vencedor: 'semVencedor' });
  });

  it('depois do resultado nada muda', () => {
    const d = nova();
    d.avancar(3 + 10);
    d.concluir(0, fechamento());
    d.concluir(1, fechamento());
    const r = d.resultado;
    d.penalizar(0);
    d.avancar(100);
    expect(d.concluir(0, fechamento())).toBe(false);
    expect(d.resultado).toBe(r);
  });

  it('pista que já concluiu não pode concluir de novo nem receber penalidade', () => {
    const d = nova();
    d.avancar(3 + 10);
    d.concluir(0, fechamento());
    expect(d.concluir(0, fechamento(9))).toBe(false);
    d.penalizar(0);
    expect(d.tempoFinalS(0)).toBeCloseTo(10, 9);
  });
});
