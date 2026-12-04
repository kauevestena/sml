import { describe, expect, it } from 'vitest';
import { decidir, type Desempenho } from '../../../../src/domain/versus/decisao.ts';

const params = { pesoTempo: 0.5, pesoPrecisao: 0.5, fatorLimite: 2 };
const d = (tempoS: number, ecMm: number, toleranciaMm = 12, concluiu = true): Desempenho => ({
  concluiu,
  tempoS,
  ecMm,
  toleranciaMm,
});
const T_REF = 100;

describe('decisão da disputa (spec 009, SC-003)', () => {
  describe('Velocidade: só o tempo conta', () => {
    it('vence o menor tempo, mesmo fora da tolerância, com o aviso didático', () => {
      const r = decidir('velocidade', d(80, 40), d(95, 1), params, T_REF);
      expect(r.vencedor).toBe('P1');
      expect(r.motivo).toBe('tempo');
      expect(r.foraDaTolerancia).toEqual([true, false]);
      expect(r.avisoRapidoMasFora).toBe(true);
    });

    it('sem aviso quando o vencedor está dentro da tolerância', () => {
      const r = decidir('velocidade', d(80, 2), d(95, 30), params, T_REF);
      expect(r.vencedor).toBe('P1');
      expect(r.avisoRapidoMasFora).toBe(false);
    });

    it('tempos iguais: empate', () => {
      expect(decidir('velocidade', d(90, 1), d(90, 8), params, T_REF).vencedor).toBe('empate');
    });
  });

  describe('Precisão: só a qualidade conta', () => {
    it('vence a maior qualidade, ignorando o tempo', () => {
      const r = decidir('precisao', d(300, 3), d(60, 11), params, T_REF);
      expect(r.vencedor).toBe('P1');
      expect(r.motivo).toBe('qualidade');
      expect(r.qualidade[0]).toBeCloseTo(75, 9);
    });

    it('empate de qualidade: menor |Ec|; depois menor tempo; depois empate', () => {
      // Ambos fora da tolerância (qualidade 0): decide o menor |Ec|.
      const a = decidir('precisao', d(100, 15), d(100, 20), params, T_REF);
      expect(a).toMatchObject({ vencedor: 'P1', motivo: 'desempateEc' });
      // Mesmo |Ec| (sinais opostos) e qualidade igual: menor tempo.
      const b = decidir('precisao', d(120, 3), d(100, -3), params, T_REF);
      expect(b).toMatchObject({ vencedor: 'P2', motivo: 'desempateTempo' });
      // Tudo igual: empate.
      expect(decidir('precisao', d(100, 3), d(100, -3), params, T_REF).vencedor).toBe('empate');
    });
  });

  describe('Pontos: mistura de tempo e precisão', () => {
    it('vence quem soma mais pontos, mostrados para os dois', () => {
      // P1: rápido e impreciso; P2: lento e preciso.
      const r = decidir('pontos', d(100, 12), d(180, 0), params, T_REF);
      expect(r.pontos![0]).toBeCloseTo(500, 9); // S_t = 1, S_p = 0
      expect(r.pontos![1]).toBeCloseTo(600, 9); // S_t = 0.2, S_p = 1
      expect(r).toMatchObject({ vencedor: 'P2', motivo: 'pontos' });
    });

    it('empate de pontos usa o desempate de Precisão', () => {
      const r = decidir('pontos', d(150, 0), d(150, 0), params, T_REF);
      expect(r.vencedor).toBe('empate');
      const s = decidir('pontos', d(100, 6), d(200, 0), params, T_REF);
      // P1: 0.5·1 + 0.5·0.5 = 750; P2: 0.5·0 + 0.5·1 = 500 → sem empate
      expect(s.vencedor).toBe('P1');
    });
  });

  describe('não concluiu e sem vencedor', () => {
    it.each(['velocidade', 'precisao', 'pontos'] as const)(
      '%s: quem concluiu vence quem não concluiu',
      (modo) => {
        const r = decidir(modo, d(500, 50), d(0, 0, 12, false), params, T_REF);
        expect(r).toMatchObject({ vencedor: 'P1', motivo: 'naoConcluiu' });
        const s = decidir(modo, d(0, 0, 12, false), d(500, 50), params, T_REF);
        expect(s).toMatchObject({ vencedor: 'P2', motivo: 'naoConcluiu' });
      },
    );

    it('o que não concluiu recebe zero de tempo e de precisão (pontos 0)', () => {
      const r = decidir('pontos', d(100, 0), d(0, 0, 12, false), params, T_REF);
      expect(r.pontos![1]).toBe(0);
      expect(r.qualidade[1]).toBe(0);
    });

    it.each(['velocidade', 'precisao', 'pontos'] as const)('%s: ninguém concluiu → sem vencedor', (modo) => {
      const r = decidir(modo, d(0, 0, 12, false), d(0, 0, 12, false), params, T_REF);
      expect(r).toMatchObject({ vencedor: 'semVencedor', motivo: 'semVencedor' });
    });
  });
});
