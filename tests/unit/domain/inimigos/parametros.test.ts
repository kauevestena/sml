import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';
import esquema from '../../../../specs/005-inimigos-epi/contracts/inimigos.schema.json' with { type: 'json' };
import arquivo from '../../../../public/data/inimigos.json' with { type: 'json' };
import {
  ehEpiComplementar,
  ehTipoCriatura,
  EPIS_BASICOS,
  EPIS_COMPLEMENTARES,
  METADADOS_CRIATURA,
  TIPOS_CRIATURA,
  TODOS_EPIS,
} from '../../../../src/domain/inimigos/catalogo.ts';
import { carregarParametrosInimigos, ErroInimigos } from '../../../../src/domain/inimigos/parametros.ts';

describe('catálogo do bestiário e EPIs (FR-001, FR-005, FR-006)', () => {
  it('declara as 8 criaturas iniciais, com só tatu-bola e quero-quero pisáveis, e Saci não pisável', () => {
    expect(TIPOS_CRIATURA).toHaveLength(8);
    for (const tipo of TIPOS_CRIATURA) {
      expect(ehTipoCriatura(tipo)).toBe(true);
      const m = METADADOS_CRIATURA[tipo];
      expect(m.meiaLarguraM).toBeGreaterThan(0);
      expect(m.alturaM).toBeGreaterThan(0);
      expect(m.mundos.length).toBeGreaterThan(0);
    }
    expect(ehTipoCriatura('dragao')).toBe(false);
    expect(TIPOS_CRIATURA.filter((c) => METADADOS_CRIATURA[c].pisavel)).toEqual(['tatu-bola', 'quero-quero']);
    expect(METADADOS_CRIATURA.saci.pisavel).toBe(false);
    expect(TIPOS_CRIATURA.filter((c) => METADADOS_CRIATURA[c].afugentadaPorRepelente)).toEqual([
      'pernilongos',
      'marimbondos',
    ]);
  });

  it('declara os 4 EPIs básicos e os 3 EPIs complementares', () => {
    expect(EPIS_BASICOS).toEqual(['capacete', 'camisa', 'calca', 'botina']);
    expect(EPIS_COMPLEMENTARES).toEqual(['perneira', 'luvas', 'repelente']);
    expect(TODOS_EPIS).toHaveLength(7);
    expect(ehEpiComplementar('perneira')).toBe(true);
    expect(ehEpiComplementar('capacete')).toBe(false);
  });
});

describe('parâmetros de inimigos e EPIs (inimigos.json)', () => {
  it('public/data/inimigos.json segue o esquema JSON e carrega com os valores da spec', () => {
    const validar = new Ajv2020({ allErrors: true, strict: false }).compile(esquema);
    expect(validar(arquivo)).toBe(true);
    expect(validar.errors ?? []).toEqual([]);
    const p = carregarParametrosInimigos(arquivo);
    expect(p.pisaoVyPxQ).toBeLessThan(0);
    expect(p.epi.invulneravelS).toBe(2);
    expect(p.epi.repelenteS).toBe(15);
    expect(p.criaturas.tatuBola.enroladoS).toBe(8);
  });

  it.each([
    ['nulo', () => null],
    ['versão inválida', () => ({ ...arquivo, versaoEsquema: 9 })],
    ['pisaoVyPxQ positivo', () => ({ ...arquivo, pisaoVyPxQ: 3 })],
    ['invulneravelS zero', () => ({ ...arquivo, epi: { ...arquivo.epi, invulneravelS: 0 } })],
    [
      'tatuBola enroladoS negativo',
      () => ({
        ...arquivo,
        criaturas: { ...arquivo.criaturas, tatuBola: { ...arquivo.criaturas.tatuBola, enroladoS: -1 } },
      }),
    ],
    [
      'mulaSemCabeca investidas zero',
      () => ({
        ...arquivo,
        criaturas: {
          ...arquivo.criaturas,
          mulaSemCabeca: { ...arquivo.criaturas.mulaSemCabeca, investidas: 0 },
        },
      }),
    ],
  ])('rejeita arquivo inválido: %s', (_caso, fabricar) => {
    expect(() => carregarParametrosInimigos(fabricar())).toThrow(ErroInimigos);
  });
});
