import { describe, expect, it } from 'vitest';
import fisicaJson from '../../../../public/data/fisica.json' with { type: 'json' };
import { paraPontoFixo, SUB, validarParametrosFisica } from '../../../../src/domain/fisica/parametros.ts';

const base = () => structuredClone(fisicaJson) as Record<string, unknown>;

describe('parâmetros de física (FR-003)', () => {
  it('fisica.json do repositório é válido e vira ponto fixo exato (1/256 px)', () => {
    const p = paraPontoFixo(validarParametrosFisica(fisicaJson));
    expect(p.andarVelMax).toBe(1.25 * SUB);
    expect(p.correrVelMax).toBe(2.25 * SUB);
    expect(p.disparadaVelMax).toBe(3 * SUB);
    expect(p.aceleracaoChao).toBe(24);
    expect(p.gravidadeSegurando).toBe(48);
    expect(p.gravidade).toBe(96);
    expect(p.meiaLargura).toBe(6 * SUB);
    expect(p.altura).toBe(28 * SUB);
    expect(p.puloVelInicial[0]).toEqual({ velXAte: 256, vy: -1280 });
    // Todos os valores do arquivo são múltiplos exatos de 1/256 px.
    for (const chave of [
      'andarVelMax',
      'correrVelMax',
      'aceleracaoChao',
      'atritoChao',
      'derrapagem',
      'gravidade',
    ] as const) {
      expect(Number.isInteger(fisicaJson[chave] * SUB)).toBe(true);
    }
  });

  it.each([
    ['não objeto', () => 3],
    ['campo ausente', () => ({ ...base(), gravidade: undefined })],
    ['valor não positivo', () => ({ ...base(), andarVelMax: 0 })],
    ['valor negativo', () => ({ ...base(), coyoteQuadros: -1 })],
    ['ordem andar ≤ correr ≤ disparada', () => ({ ...base(), correrVelMax: 9 })],
    ['tabela de pulo vazia', () => ({ ...base(), puloVelInicial: [] })],
    [
      'tabela de pulo não crescente',
      () => ({
        ...base(),
        puloVelInicial: [
          { velXAte: 2, vy: -5 },
          { velXAte: 1, vy: -5 },
        ],
      }),
    ],
    ['pulo para baixo', () => ({ ...base(), puloVelInicial: [{ velXAte: 2, vy: 5 }] })],
    ['hitbox inválida', () => ({ ...base(), hitbox: { largura: 0, altura: 28 } })],
  ])('rejeita: %s', (_nome, fabricar) => {
    expect(() => validarParametrosFisica(fabricar())).toThrow();
  });
});
