import { describe, expect, it } from 'vitest';
import {
  alternarLayout,
  caixaDaPista,
  escalaDaTela,
  origemDaPista,
  panDaPista,
  tamanhoDaTela,
} from '../../../src/game/disputa/layout.ts';
import { ALTURA_PISTA, LARGURA_PISTA } from '../../../src/game/disputa/tipos.ts';

describe('layout da tela dividida (spec 009, FR-003)', () => {
  it('cada pista mantém a vista lógica de 384×216 (sem zoom a mais) nos dois layouts', () => {
    expect([LARGURA_PISTA, ALTURA_PISTA]).toEqual([384, 216]);
    expect(tamanhoDaTela('empilhado')).toEqual({ largura: 384, altura: 432 });
    expect(tamanhoDaTela('ladoALado')).toEqual({ largura: 768, altura: 216 });
  });

  it('origens: P1 em cima/à esquerda, P2 embaixo/à direita, sem sobreposição', () => {
    expect(origemDaPista('empilhado', 0)).toEqual({ x: 0, y: 0 });
    expect(origemDaPista('empilhado', 1)).toEqual({ x: 0, y: 216 });
    expect(origemDaPista('ladoALado', 0)).toEqual({ x: 0, y: 0 });
    expect(origemDaPista('ladoALado', 1)).toEqual({ x: 384, y: 0 });
  });

  it('as duas pistas preenchem exatamente a tela de cada layout', () => {
    for (const layout of ['empilhado', 'ladoALado'] as const) {
      const tela = tamanhoDaTela(layout);
      const [a, b] = [origemDaPista(layout, 0), origemDaPista(layout, 1)];
      expect(Math.max(a.x, b.x) + LARGURA_PISTA).toBe(tela.largura);
      expect(Math.max(a.y, b.y) + ALTURA_PISTA).toBe(tela.altura);
    }
  });

  it('caixa CSS em unidades de pixel do jogo', () => {
    expect(caixaDaPista('empilhado', 1)).toEqual({ left: 0, top: 216, width: 384, height: 216 });
  });

  it('alternar troca entre os dois layouts', () => {
    expect(alternarLayout('empilhado')).toBe('ladoALado');
    expect(alternarLayout('ladoALado')).toBe('empilhado');
  });

  it('escala inteira quando cabe ao menos 2×; abaixo disso, fracionária (como no jogo solo)', () => {
    expect(escalaDaTela(1920, 1080, 'empilhado')).toBe(2); // min(5, 2,5) → 2
    expect(escalaDaTela(1920, 1080, 'ladoALado')).toBe(2); // min(2,5, 5) → 2
    expect(escalaDaTela(3840, 2160, 'ladoALado')).toBe(5);
    expect(escalaDaTela(1280, 720, 'empilhado')).toBeCloseTo(720 / 432, 6);
    expect(escalaDaTela(100, 100, 'ladoALado')).toBe(0.5);
  });

  it('o som de cada pista vem do seu lado (FR-015): P1 à esquerda, P2 à direita, em qualquer layout', () => {
    expect(panDaPista(0)).toBeLessThan(0);
    expect(panDaPista(1)).toBeGreaterThan(0);
    expect(panDaPista(0)).toBe(-panDaPista(1));
    expect(Math.abs(panDaPista(1))).toBeLessThanOrEqual(1);
  });
});
