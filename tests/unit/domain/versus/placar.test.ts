import { describe, expect, it } from 'vitest';
import { Placar } from '../../../../src/domain/versus/placar.ts';

describe('placar da sessão (spec 009, US5.2)', () => {
  it('conta vitórias de cada jogador, empates e disputas sem vencedor', () => {
    const p = new Placar();
    p.registrar('P1');
    p.registrar('P1');
    p.registrar('P2');
    p.registrar('empate');
    p.registrar('semVencedor');
    expect(p.resumo()).toEqual({ p1: 2, p2: 1, empates: 1, semVencedor: 1, total: 5 });
  });

  it('começa zerado e pode ser reiniciado ao sair para o título', () => {
    const p = new Placar();
    expect(p.resumo().total).toBe(0);
    p.registrar('P2');
    p.reiniciar();
    expect(p.resumo()).toEqual({ p1: 0, p2: 0, empates: 0, semVencedor: 0, total: 0 });
  });
});
