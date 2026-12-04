import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/mapa.json' with { type: 'json' };
import {
  arestasReveladas,
  carregarMapa,
  caminho,
  ErroMapa,
  idAresta,
  marcoDoNo,
  nosAlcancaveis,
  vizinhoNaDirecao,
  vizinhos,
  type ProgressoMapa,
} from '../../../../src/domain/mapa/grafo.ts';

const mapa = carregarMapa(arquivo);
const novo: ProgressoMapa = { concluidas: [], saidas: [] };
/** Progresso como o save guarda: fases concluídas e "faseId:saida". */
const com = (...nos: [string, 'final' | 'alternativa'][]): ProgressoMapa => ({
  concluidas: nos.map(([n]) => mapa.nos.find((x) => x.id === n)!.fase!),
  saidas: nos.map(([n, s]) => `${mapa.nos.find((x) => x.id === n)!.fase}:${s}`),
});

describe('carregar o mapa (FR-001)', () => {
  it('lê o arquivo do jogo com dois mundos, base e fases', () => {
    expect(mapa.nos.find((n) => n.tipo === 'base')?.id).toBe('base');
    expect(new Set(mapa.nos.map((n) => n.mundo))).toEqual(new Set([1, 2]));
    expect(mapa.arestas).toHaveLength(15);
  });

  it('recusa arestas para nós inexistentes, ids repetidos e mapa sem base', () => {
    const quebrar = (f: (d: typeof arquivo) => void) => {
      const d = structuredClone(arquivo);
      f(d);
      return () => carregarMapa(d);
    };
    expect(quebrar((d) => d.arestas.push({ de: 'base', para: 'x', revela: null }))).toThrow(ErroMapa);
    expect(quebrar((d) => d.nos.push({ ...d.nos[1]! }))).toThrow(/repetido/);
    expect(quebrar((d) => (d.nos[0]!.tipo = 'fase'))).toThrow(/base/);
    expect(quebrar((d) => (d.arestas[1]!.revela = { no: 'zzz', saida: 'final' }))).toThrow(/zzz/);
  });
});

describe('revelação dos caminhos (US2, FR-003)', () => {
  it('save novo: só o caminho da base até a 1-1', () => {
    expect(arestasReveladas(mapa, novo)).toEqual([idAresta('base', '1-1')]);
    expect(nosAlcancaveis(mapa, arestasReveladas(mapa, novo))).toEqual(new Set(['base', '1-1']));
  });

  it('concluir a 1-2 abre a bifurcação para 1-3 e 1-4', () => {
    const r = arestasReveladas(mapa, com(['1-1', 'final'], ['1-2', 'final']));
    expect(r).toContain(idAresta('1-2', '1-3'));
    expect(r).toContain(idAresta('1-2', '1-4'));
    expect(r).not.toContain(idAresta('1-4', '1-B'));
  });

  it('a saída alternativa da 1-4 abre o bônus; a final, o caminho para a 1-5', () => {
    const base: [string, 'final'][] = [
      ['1-1', 'final'],
      ['1-2', 'final'],
    ];
    const alt = arestasReveladas(mapa, com(...base, ['1-4', 'alternativa']));
    expect(alt).toContain(idAresta('1-4', '1-B'));
    expect(alt).not.toContain(idAresta('1-4', '1-5'));
    const fin = arestasReveladas(mapa, com(...base, ['1-4', 'final']));
    expect(fin).toContain(idAresta('1-4', '1-5'));
    expect(fin).not.toContain(idAresta('1-4', '1-B'));
  });

  it('caminhos revelados sem ligação com a base não tornam nós alcançáveis', () => {
    const r = arestasReveladas(mapa, com(['1-3', 'final']));
    expect(r).toContain(idAresta('1-3', '1-5'));
    expect(nosAlcancaveis(mapa, r).has('1-5')).toBe(false);
  });
});

describe('andar pelo mapa (US1, FR-002)', () => {
  const r = arestasReveladas(mapa, com(['1-1', 'final'], ['1-2', 'final']));

  it('vizinhos só pelos caminhos revelados, nos dois sentidos', () => {
    expect(
      vizinhos(mapa, r, '1-2')
        .map((v) => v.destino)
        .sort(),
    ).toEqual(['1-1', '1-3', '1-4']);
    expect(vizinhos(mapa, arestasReveladas(mapa, novo), '1-1').map((v) => v.destino)).toEqual(['base']);
  });

  it('a direção escolhe o ramo na bifurcação; direção sem caminho não anda', () => {
    expect(vizinhoNaDirecao(mapa, r, '1-2', 1, -1)?.destino).toBe('1-3');
    expect(vizinhoNaDirecao(mapa, r, '1-2', 1, 1)?.destino).toBe('1-4');
    expect(vizinhoNaDirecao(mapa, r, '1-2', -1, 0)?.destino).toBe('1-1');
    expect(vizinhoNaDirecao(mapa, arestasReveladas(mapa, novo), '1-1', 1, 0)).toBeNull();
  });

  it('o caminho segue os pontos da aresta no sentido certo', () => {
    expect(caminho(mapa, '1-1', '1-2')).toEqual([
      [84, 150],
      [108, 150],
      [132, 116],
    ]);
    expect(caminho(mapa, '1-2', '1-1')).toEqual([
      [132, 116],
      [108, 150],
      [84, 150],
    ]);
  });
});

describe('marco de cada nó no mapa (spec 008 US6)', () => {
  it('fase com saída alternativa é vermelha; a última fase de cada mundo é o marco geodésico', () => {
    const marcos = Object.fromEntries(mapa.nos.map((n) => [n.id, marcoDoNo(mapa, n.id)]));
    expect(marcos).toMatchObject({
      '1-4': 'alternativa',
      '2-4': 'alternativa',
      '1-5': 'fimDeMundo',
      '2-5': 'fimDeMundo',
    });
    for (const id of ['base', 'ponte', '1-1', '1-2', '1-3', '2-1', '2-2', '2-3', '1-B', '2-B'])
      expect(marcos[id], id).toBe('comum');
  });

  it('nó desconhecido é comum', () => {
    expect(marcoDoNo(mapa, 'zzz')).toBe('comum');
  });
});
