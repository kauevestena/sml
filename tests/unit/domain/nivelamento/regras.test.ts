import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';
import esquema from '../../../../specs/002-nivelamento-geometrico/contracts/regras.schema.json' with { type: 'json' };
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import { carregarRegras, ErroRegras, resolverRegras } from '../../../../src/domain/nivelamento/regras.ts';

describe('regras de nivelamento (FR-014, FR-016, FR-018)', () => {
  it('public/data/regras.json segue regras.schema.json', () => {
    const validar = new Ajv2020({ allErrors: true, strict: false }).compile(esquema);
    expect(validar(arquivo), JSON.stringify(validar.errors)).toBe(true);
  });

  it('achata os valores e guarda as fontes', () => {
    const r = carregarRegras(arquivo);
    expect(r.visadaMaxM).toBe(80);
    expect(r.tolFechamentoNmm).toBe(12);
    expect(r.erro.sigmaEstimativaMm).toBe(0.5);
    expect(r.erro.perturbacaoPmMm).toEqual([5, 30]);
    expect(r.estrelas).toEqual([0.25, 0.5, 1]);
    expect(r.fontes.visadaMaxM).toMatch(/NBR 13133/);
    expect(r.fontes.alturaMinVisadaM).toMatch(/5\.17\.2/);
  });

  it('aplica sobrescritas por fase só onde permitido', () => {
    const base = carregarRegras(arquivo);
    expect(resolverRegras(base, { visadaMaxM: 40 }).visadaMaxM).toBe(40);
    expect(resolverRegras(base, {}).visadaMaxM).toBe(80);
    expect(() => resolverRegras(base, { visadaMaxM: 90 })).toThrow(ErroRegras);
    expect(() => resolverRegras(base, { tolFechamentoNmm: 20 })).toThrow(ErroRegras);
    expect(() => resolverRegras(base, { alturaPrismaM: 1.5 })).toThrow(ErroRegras);
    expect(() => resolverRegras(base, { naoExiste: 1 })).toThrow(ErroRegras);
    expect(() => resolverRegras(base, { lanceMinM: true })).toThrow(ErroRegras);
  });

  it('rejeita arquivo sem fonte ou com tipo errado', () => {
    const semFonte = structuredClone(arquivo) as Record<string, unknown>;
    (semFonte.visadaMaxM as Record<string, unknown>).fonte = '';
    expect(() => carregarRegras(semFonte)).toThrow(ErroRegras);
    const tipoErrado = structuredClone(arquivo) as Record<string, unknown>;
    (tipoErrado.lancesPares as Record<string, unknown>).valor = 'sim';
    expect(() => carregarRegras(tipoErrado)).toThrow(ErroRegras);
    expect(() => carregarRegras(null)).toThrow(ErroRegras);
  });
});
