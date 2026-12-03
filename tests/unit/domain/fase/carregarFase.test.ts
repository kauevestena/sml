import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';
import esquema from '../../../../specs/001-fundacao-plataforma/contracts/fase.schema.json' with { type: 'json' };
import { carregarFase, ErroFase } from '../../../../src/domain/fase/carregarFase.ts';

const DIR_FASES = 'public/data/fases';
const lerFase = (arquivo: string) =>
  JSON.parse(readFileSync(`${DIR_FASES}/${arquivo}`, 'utf8')) as Record<string, unknown>;
const base = () => lerFase('teste-001.json');

describe('contrato: fases do repositório seguem fase.schema.json (FR-016)', () => {
  const validar = new Ajv2020({ allErrors: true, strict: false }).compile(esquema);
  for (const arquivo of readdirSync(DIR_FASES).filter((a) => a.endsWith('.json'))) {
    it(`${arquivo} é válido no esquema e carrega`, () => {
      const fase = lerFase(arquivo);
      const ok = validar(fase);
      expect(validar.errors ?? []).toEqual([]);
      expect(ok).toBe(true);
      expect(() => carregarFase(fase)).not.toThrow();
    });
  }
});

describe('carregarFase', () => {
  it('monta perfil e mundo com o topo acima do ponto mais alto', () => {
    const { perfil, mundo, def } = carregarFase(base());
    expect(def.id).toBe('teste-001');
    expect(perfil.lacunas()).toEqual([{ x0: 150, x1: 155 }]);
    expect(mundo.yDeZ(107.75)).toBeGreaterThan(0);
    expect(mundo.chaoY(mundo.xDeMetros(152))).toBeNull();
  });

  it.each([
    ['objeto ausente', () => null],
    ['versão errada', () => ({ ...base(), versaoEsquema: 2 })],
    ['sem id', () => ({ ...base(), id: '' })],
    ['sem nome bilíngue', () => ({ ...base(), nome: { 'pt-BR': 'x' } })],
    ['sem trechos', () => ({ ...base(), perfil: {} })],
    ['sem rns', () => ({ ...base(), rns: undefined })],
    ['início inválido', () => ({ ...base(), inicio: {} })],
    ['limites inválidos', () => ({ ...base(), limites: { xMin: 0 } })],
    [
      'perfil com x decrescente',
      () => ({
        ...base(),
        perfil: {
          trechos: [
            {
              vertices: [
                [0, 100],
                [-1, 100],
              ],
            },
          ],
        },
      }),
    ],
    [
      'duas RNs iniciais',
      () => ({
        ...base(),
        rns: [...(base().rns as object[]), { id: 'X', x: 5, cota: 100, tipo: 'inicial' }],
      }),
    ],
    ['sem RN final', () => ({ ...base(), rns: [{ id: 'A', x: 3, cota: 100, tipo: 'inicial' }] })],
    [
      'RN fora do terreno',
      () => ({
        ...base(),
        rns: [
          { id: 'A', x: 152, cota: 100, tipo: 'inicial' },
          { id: 'B', x: 250, cota: 104, tipo: 'final' },
        ],
      }),
    ],
    [
      'RN com cota errada',
      () => ({
        ...base(),
        rns: [
          { id: 'A', x: 3, cota: 100.01, tipo: 'inicial' },
          { id: 'B', x: 250, cota: 104, tipo: 'final' },
        ],
      }),
    ],
    ['abismo fora da lacuna', () => ({ ...base(), abismos: [{ id: 'z', x0: 10, x1: 12 }] })],
    ['limites menores que o perfil', () => ({ ...base(), limites: { xMin: 0, xMax: 100, zQueda: 94 } })],
    ['início na lacuna', () => ({ ...base(), inicio: { xRomario: 152 } })],
    [
      'plataforma inválida',
      () => ({ ...base(), plataformas: [{ x: 1, zTopo: 101, largura: 0, altura: 1, tipo: 'solida' }] }),
    ],
    [
      'RN intermediária fora do trecho entre a inicial e a final',
      () => {
        const b = base();
        const rns = b.rns as { x: number; cota: number }[];
        return { ...b, rns: [...rns, { id: 'RN-X', x: 2, cota: 100, tipo: 'intermediaria' }] };
      },
    ],
    [
      'duas RNs alternativas',
      () => {
        const b = base();
        const rns = b.rns as object[];
        const alt = { id: 'RN-S', x: 20, cota: 100, tipo: 'alternativa' };
        return { ...b, rns: [...rns, alt, { ...alt, id: 'RN-T' }] };
      },
    ],
    ['entidade de tipo desconhecido', () => ({ ...base(), entidades: [{ tipo: 'dragao', x: 10 }] })],
    [
      'caixa sem conteúdo válido',
      () => ({ ...base(), entidades: [{ tipo: 'caixa', x: 10, props: { conteudo: 'pá' } }] }),
    ],
    ['trilha de saúvas sem fim', () => ({ ...base(), entidades: [{ tipo: 'formigueiro', x: 10 }] })],
    ['tatu sobre a lacuna', () => ({ ...base(), entidades: [{ tipo: 'tatu', x: 152 }] })],
    ['zQueda acima do terreno', () => ({ ...base(), limites: { xMin: 0, xMax: 260, zQueda: 200 } })],
  ])('rejeita: %s', (_nome, fabricar) => {
    expect(() => carregarFase(fabricar())).toThrow(ErroFase);
  });
});
