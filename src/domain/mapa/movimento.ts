/**
 * Movimento no mapa-múndi (spec 006, research §3 e §4): trajeto ao longo de um caminho, nó de passagem que não para,
 * alvo de toque e arestas ainda não animadas. Funções puras, em px do mapa; a cena só desenha o resultado.
 */
import { caminho, vizinhos, type Mapa, type Ponto } from './grafo.ts';

/** Raio (px do mapa) em que um toque conta como "no nó". */
export const RAIO_TOQUE_PX = 14;

export function comprimento(pontos: readonly Ponto[]): number {
  let total = 0;
  for (let i = 1; i < pontos.length; i++)
    total += Math.hypot(pontos[i]![0] - pontos[i - 1]![0], pontos[i]![1] - pontos[i - 1]![1]);
  return total;
}

/** Posição e direção unitária (dx, dy) a `d` px do início do trajeto; `d` fora de [0, comprimento] é limitado. */
export function pontoNoCaminho(
  pontos: readonly Ponto[],
  d: number,
): { x: number; y: number; dx: number; dy: number } {
  let resta = Math.max(0, d);
  let dx = 0;
  let dy = 0;
  for (let i = 1; i < pontos.length; i++) {
    const [x0, y0] = pontos[i - 1]!;
    const [x1, y1] = pontos[i]!;
    const trecho = Math.hypot(x1 - x0, y1 - y0);
    if (trecho === 0) continue;
    dx = (x1 - x0) / trecho;
    dy = (y1 - y0) / trecho;
    if (resta <= trecho) return { x: x0 + dx * resta, y: y0 + dy * resta, dx, dy };
    resta -= trecho;
  }
  const fim = pontos.at(-1) ?? [0, 0];
  return { x: fim[0], y: fim[1], dx, dy };
}

/** Trecho inicial do caminho, de comprimento `d` px (estrada sendo revelada): vértices até ali e o ponto do corte. */
export function trechoAte(pontos: readonly Ponto[], d: number): [number, number][] {
  if (pontos.length === 0) return [];
  const saida: [number, number][] = [[pontos[0]![0], pontos[0]![1]]];
  let resta = d;
  for (let i = 1; i < pontos.length && resta > 0; i++) {
    const [x0, y0] = pontos[i - 1]!;
    const [x1, y1] = pontos[i]!;
    const trecho = Math.hypot(x1 - x0, y1 - y0);
    if (resta >= trecho) saida.push([x1, y1]);
    else saida.push([x0 + ((x1 - x0) * resta) / trecho, y0 + ((y1 - y0) * resta) / trecho]);
    resta -= trecho;
  }
  return saida;
}

/**
 * Nó de passagem não para: se, além do lado de onde Romário veio, há um único caminho revelado, ele segue por ali.
 * Devolve o próximo nó, ou null (fase, base ou passagem sem saída).
 */
export function seguirAdiante(
  m: Mapa,
  reveladas: readonly string[],
  noId: string,
  vindoDe: string | null,
): string | null {
  if (m.nos.find((n) => n.id === noId)?.tipo !== 'passagem') return null;
  const outros = vizinhos(m, reveladas, noId).filter((v) => v.destino !== vindoDe);
  return outros.length === 1 ? outros[0]!.destino : null;
}

/** Toque ou clique em (x, y): andar até um vizinho revelado, confirmar no nó atual, ou nada. */
export function alvoDeToque(
  m: Mapa,
  reveladas: readonly string[],
  atualId: string,
  x: number,
  y: number,
): { tipo: 'ir' | 'confirmar'; no: string } | null {
  const proximo = (id: string) => {
    const n = m.nos.find((k) => k.id === id)!;
    return Math.hypot(n.x - x, n.y - y) <= RAIO_TOQUE_PX;
  };
  if (proximo(atualId)) return { tipo: 'confirmar', no: atualId };
  const alvo = vizinhos(m, reveladas, atualId).find((v) => proximo(v.destino));
  return alvo ? { tipo: 'ir', no: alvo.destino } : null;
}

/** Arestas reveladas que ainda não foram animadas (ficam em `arestasVistas` depois). */
export function arestasNovas(reveladas: readonly string[], vistas: readonly string[]): string[] {
  const jaVistas = new Set(vistas);
  return reveladas.filter((id) => !jaVistas.has(id));
}

/** Pontos onde cravar um piquete: um a cada `passo` px do trajeto, sem passar da ponta. */
export function piquetesDoCaminho(pontos: readonly Ponto[], passo: number): { x: number; y: number }[] {
  const total = comprimento(pontos);
  const lista: { x: number; y: number }[] = [];
  for (let d = passo; d <= total; d += passo) {
    const p = pontoNoCaminho(pontos, d);
    lista.push({ x: p.x, y: p.y });
  }
  return lista;
}

/** Caminho de `de` a `para` pelo id "de>para" de uma aresta. */
export function caminhoDaAresta(m: Mapa, id: string): Ponto[] {
  const [de, para] = id.split('>');
  return de && para ? caminho(m, de, para) : [];
}
