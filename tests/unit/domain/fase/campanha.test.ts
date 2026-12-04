/**
 * Campanha de 12 fases (spec 007, FR-004–FR-007): cada fase segue a tabela da spec — greide, abismos, visada máxima,
 * extensão nivelada e conteúdo declarado — e os arquivos batem com o mapa-múndi (spec 006).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import mapaJson from '../../../../public/data/mapa.json' with { type: 'json' };
import { carregarFase, type FaseDef } from '../../../../src/domain/fase/carregarFase.ts';
import { carregarMapa } from '../../../../src/domain/mapa/grafo.ts';
import { FASES_CAMPANHA } from '../../../../src/game/fases.ts';

/** Faixa do greide máximo da fase (|dz/dx|, em fração) e demais parâmetros da tabela do FR-004. */
const TABELA: Record<
  string,
  { mundo: 1 | 2; visadaM: number; abismos: number; greide: readonly [number, number]; alternativa?: boolean }
> = {
  '1-1': { mundo: 1, visadaM: 30, abismos: 0, greide: [0, 0.02] },
  '1-2': { mundo: 1, visadaM: 30, abismos: 0, greide: [0.02, 0.06] },
  '1-3': { mundo: 1, visadaM: 35, abismos: 1, greide: [0.02, 0.06] },
  '1-4': { mundo: 1, visadaM: 40, abismos: 1, greide: [0.08, 0.12], alternativa: true },
  '1-5': { mundo: 1, visadaM: 40, abismos: 2, greide: [0.06, 0.1] },
  '1-B': { mundo: 1, visadaM: 60, abismos: 0, greide: [0, 0.04] },
  '2-1': { mundo: 2, visadaM: 40, abismos: 1, greide: [0.12, 0.18] },
  '2-2': { mundo: 2, visadaM: 40, abismos: 3, greide: [0.06, 0.15] },
  '2-3': { mundo: 2, visadaM: 50, abismos: 1, greide: [0.06, 0.15] },
  '2-4': { mundo: 2, visadaM: 50, abismos: 2, greide: [0.15, 0.25], alternativa: true },
  '2-5': { mundo: 2, visadaM: 60, abismos: 3, greide: [0.15, 0.25] },
  '2-B': { mundo: 2, visadaM: 60, abismos: 2, greide: [0.15, 0.25] },
};

const def = (id: string): FaseDef =>
  JSON.parse(readFileSync(`public/data/fases/${id}.json`, 'utf8')) as FaseDef;

/** Maior inclinação entre vértices consecutivos de um mesmo trecho (as lacunas dos abismos não contam). */
function greideMaximo(d: FaseDef): number {
  let max = 0;
  for (const t of d.perfil.trechos)
    for (let i = 1; i < t.vertices.length; i++) {
      const [x0, z0] = t.vertices[i - 1]!;
      const [x1, z1] = t.vertices[i]!;
      max = Math.max(max, Math.abs(z1 - z0) / (x1 - x0));
    }
  return max;
}

const CRIATURAS = [
  'tatu',
  'queroquero',
  'formigueiro',
  'pernilongos',
  'marimbondos',
  'saci',
  'boitata',
  'mula',
];

describe('campanha (FR-004)', () => {
  it('tem as 12 fases da tabela, uma para cada nó de fase do mapa-múndi', () => {
    expect([...FASES_CAMPANHA].sort()).toEqual(Object.keys(TABELA).sort());
    const mapa = carregarMapa(mapaJson);
    const nosDoMapa = mapa.nos.filter((n) => n.tipo === 'fase').map((n) => n.fase);
    expect(nosDoMapa.sort()).toEqual([...FASES_CAMPANHA].sort());
  });

  describe.each(Object.entries(TABELA))('fase %s', (id, esperado) => {
    const d = def(id);

    it('carrega, no mundo certo, com visada máxima, abismos e RNs da tabela', () => {
      expect(() => carregarFase(d)).not.toThrow();
      expect(d.id).toBe(id);
      expect(d.mundo).toBe(esperado.mundo);
      expect(d.regras?.visadaMaxM).toBe(esperado.visadaM);
      expect(d.regras?.visadaMaxM).toBeLessThanOrEqual(80);
      expect(d.abismos?.length ?? 0).toBe(esperado.abismos);
      expect(d.rns.filter((r) => r.tipo === 'inicial')).toHaveLength(1);
      expect(d.rns.filter((r) => r.tipo === 'final')).toHaveLength(1);
      expect(d.rns.some((r) => r.tipo === 'alternativa')).toBe(esperado.alternativa === true);
    });

    it('tem greide máximo na faixa da tabela e nunca acima de 25 % (FR-005)', () => {
      const g = greideMaximo(d);
      expect(g).toBeGreaterThanOrEqual(esperado.greide[0] - 1e-9);
      expect(g).toBeLessThanOrEqual(esperado.greide[1] + 1e-9);
      expect(g).toBeLessThanOrEqual(0.25);
    });

    it('tem extensão nivelada entre 0,2 e 1,2 km (FR-006)', () => {
      const x = (tipo: string) => d.rns.find((r) => r.tipo === tipo)!.x;
      const extensao = x('final') - x('inicial');
      expect(extensao).toBeGreaterThanOrEqual(200);
      expect(extensao).toBeLessThanOrEqual(1200);
    });

    it('declara piquetes e caixa; fases comuns declaram também criaturas (FR-007)', () => {
      const tipos = (d.entidades ?? []).map((e) => e.tipo);
      expect(tipos).toContain('piquete');
      expect(tipos).toContain('caixa');
      if (!id.endsWith('B')) expect(tipos.some((t) => CRIATURAS.includes(t))).toBe(true);
      // Boitatá e Mula-sem-cabeça são do Mundo 2 (spec 005).
      if (esperado.mundo === 1) expect(tipos).not.toContain('boitata');
      if (esperado.mundo === 1) expect(tipos).not.toContain('mula');
    });

    it('tem nome em PT-BR e EN', () => {
      expect(d.nome['pt-BR'].length).toBeGreaterThan(0);
      expect(d.nome.en.length).toBeGreaterThan(0);
    });
  });

  it('o Mundo 2 tem obstrução de visada na "Mata fechada" e o Mundo 1 não tem (2-3)', () => {
    expect(def('2-3').obstrucoesVisada?.length ?? 0).toBeGreaterThan(0);
    for (const id of ['1-1', '1-2', '1-3', '1-4', '1-5', '1-B'])
      expect(def(id).obstrucoesVisada ?? []).toEqual([]);
  });

  it('a RN alternativa fica nas fases de onde o mapa abre o bônus (spec 006 FR-003)', () => {
    const mapa = carregarMapa(mapaJson);
    const comAlternativa = mapa.arestas
      .filter((a) => a.revela?.saida === 'alternativa')
      .map((a) => mapa.nos.find((n) => n.id === a.revela!.no)!.fase);
    const comRn = FASES_CAMPANHA.filter((id) => def(id).rns.some((r) => r.tipo === 'alternativa'));
    expect(new Set(comRn)).toEqual(new Set(comAlternativa));
  });
});
