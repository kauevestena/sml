/**
 * Mapa-múndi como grafo (spec 006, FR-001–FR-003): nós (base de campo, fases, passagens) e arestas que se revelam
 * quando uma fase é concluída por uma saída (final ou alternativa). O movimento segue só as arestas reveladas.
 */
export type TipoNo = 'base' | 'fase' | 'passagem';
export type Saida = 'final' | 'alternativa';
export type Ponto = readonly [number, number];

export interface NoMapa {
  readonly id: string;
  readonly tipo: TipoNo;
  readonly mundo: number;
  readonly x: number;
  readonly y: number;
  /** Id da fase (arquivo em public/data/fases); null = em construção. */
  readonly fase?: string | null;
}

export interface ArestaMapa {
  readonly de: string;
  readonly para: string;
  /** null = sempre revelada; senão, revelada quando a fase do nó sai pela saída indicada. */
  readonly revela: { readonly no: string; readonly saida: Saida } | null;
  /** Pontos intermediários do caminho, de `de` para `para`. */
  readonly pontos?: readonly Ponto[];
}

export interface Mapa {
  readonly largura: number;
  readonly altura: number;
  readonly mundos: readonly { readonly id: number; readonly x0: number; readonly x1: number }[];
  readonly nos: readonly NoMapa[];
  readonly arestas: readonly ArestaMapa[];
}

/** O que o save guarda (spec 004/006): fases concluídas e saídas usadas ("faseId:saida"). */
export interface ProgressoMapa {
  readonly concluidas: readonly string[];
  readonly saidas: readonly string[];
}

export class ErroMapa extends Error {
  override name = 'ErroMapa';
}

function exigir(c: unknown, msg: string): asserts c {
  if (!c) throw new ErroMapa(`mapa.json: ${msg}`);
}

export const idAresta = (de: string, para: string): string => `${de}>${para}`;

export function carregarMapa(dado: unknown): Mapa {
  exigir(typeof dado === 'object' && dado !== null, 'objeto esperado.');
  const d = dado as Mapa & { versaoEsquema?: unknown };
  exigir(d.versaoEsquema === 1, 'versaoEsquema deve ser 1.');
  exigir(Array.isArray(d.nos) && Array.isArray(d.arestas), '"nos" e "arestas" são listas.');
  const ids = new Set<string>();
  for (const n of d.nos) {
    exigir(!ids.has(n.id), `nó repetido: ${n.id}.`);
    ids.add(n.id);
    exigir(['base', 'fase', 'passagem'].includes(n.tipo), `tipo de nó inválido em ${n.id}.`);
  }
  exigir(d.nos.filter((n) => n.tipo === 'base').length === 1, 'deve haver exatamente uma base de campo.');
  const arestas = new Set<string>();
  for (const a of d.arestas) {
    exigir(ids.has(a.de) && ids.has(a.para), `aresta ${a.de} → ${a.para} com nó inexistente.`);
    exigir(!arestas.has(idAresta(a.de, a.para)), `aresta repetida: ${a.de} → ${a.para}.`);
    arestas.add(idAresta(a.de, a.para));
    if (a.revela) {
      exigir(ids.has(a.revela.no), `aresta ${a.de} → ${a.para} revelada por nó inexistente: ${a.revela.no}.`);
      exigir(a.revela.saida === 'final' || a.revela.saida === 'alternativa', `saída inválida em ${a.de}.`);
    }
  }
  return d;
}

const no = (m: Mapa, id: string) => m.nos.find((n) => n.id === id);

/** Arestas reveladas pelo progresso (ids "de>para"), na ordem do arquivo. */
export function arestasReveladas(m: Mapa, p: ProgressoMapa): string[] {
  const saidas = new Set(p.saidas);
  return m.arestas
    .filter((a) => {
      if (!a.revela) return true;
      const fase = no(m, a.revela.no)?.fase;
      return !!fase && saidas.has(`${fase}:${a.revela.saida}`);
    })
    .map((a) => idAresta(a.de, a.para));
}

/** Vizinhos de um nó pelas arestas reveladas (nos dois sentidos). */
export function vizinhos(
  m: Mapa,
  reveladas: readonly string[],
  noId: string,
): { aresta: string; destino: string }[] {
  const r = new Set(reveladas);
  const lista: { aresta: string; destino: string }[] = [];
  for (const a of m.arestas) {
    const id = idAresta(a.de, a.para);
    if (!r.has(id)) continue;
    if (a.de === noId) lista.push({ aresta: id, destino: a.para });
    else if (a.para === noId) lista.push({ aresta: id, destino: a.de });
  }
  return lista;
}

/** Nós alcançáveis a partir da base pelas arestas reveladas. */
export function nosAlcancaveis(m: Mapa, reveladas: readonly string[]): Set<string> {
  const base = m.nos.find((n) => n.tipo === 'base')!.id;
  const vistos = new Set([base]);
  const fila = [base];
  while (fila.length) {
    const atual = fila.shift()!;
    for (const v of vizinhos(m, reveladas, atual))
      if (!vistos.has(v.destino)) {
        vistos.add(v.destino);
        fila.push(v.destino);
      }
  }
  return vistos;
}

/** Pontos do caminho de `de` até `para` (inclui as pontas), no sentido pedido. */
export function caminho(m: Mapa, de: string, para: string): Ponto[] {
  const a = m.arestas.find((x) => (x.de === de && x.para === para) || (x.de === para && x.para === de));
  if (!a) return [];
  const n1 = no(m, a.de)!;
  const n2 = no(m, a.para)!;
  const pts: Ponto[] = [[n1.x, n1.y], ...(a.pontos ?? []), [n2.x, n2.y]];
  return a.de === de ? pts : pts.reverse();
}

/**
 * Vizinho na direção (dx, dy) apertada (caminho guiado com escolha nas bifurcações): o primeiro trecho do caminho
 * que mais se alinha com a direção, desde que forme menos de ~67° com ela.
 */
export function vizinhoNaDirecao(
  m: Mapa,
  reveladas: readonly string[],
  noId: string,
  dx: number,
  dy: number,
): { aresta: string; destino: string } | null {
  const norma = Math.hypot(dx, dy);
  if (norma === 0) return null;
  let melhor: { aresta: string; destino: string } | null = null;
  let melhorCos = 0.38;
  for (const v of vizinhos(m, reveladas, noId)) {
    const pts = caminho(m, noId, v.destino);
    const [x0, y0] = pts[0]!;
    const [x1, y1] = pts[1]!;
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (d === 0) continue;
    const cos = ((x1 - x0) * dx + (y1 - y0) * dy) / (d * norma);
    if (cos > melhorCos) {
      melhorCos = cos;
      melhor = v;
    }
  }
  return melhor;
}

export type MarcoNo = 'comum' | 'alternativa' | 'fimDeMundo';

/**
 * Aparência do marco de uma fase no mapa (spec 008 US6): `alternativa` se a fase tem saída alternativa (revela
 * algum caminho por ela), `fimDeMundo` se é a última do mundo (nenhum caminho dela leva a outra fase do mesmo mundo;
 * fases secretas não contam), senão `comum`. Base e passagens são sempre `comum`.
 */
export function marcoDoNo(m: Mapa, id: string): MarcoNo {
  const n = m.nos.find((q) => q.id === id);
  if (!n || n.tipo !== 'fase') return 'comum';
  if (m.arestas.some((a) => a.revela?.no === id && a.revela.saida === 'alternativa')) return 'alternativa';
  const adjacentes = m.arestas.filter((a) => a.de === id || a.para === id);
  const secreto = adjacentes.length > 0 && adjacentes.every((a) => a.revela?.saida === 'alternativa');
  const segue = m.arestas.some((a) => {
    if (a.de !== id) return false;
    const destino = m.nos.find((q) => q.id === a.para);
    return destino?.tipo === 'fase' && destino.mundo === n.mundo;
  });
  return secreto || segue ? 'comum' : 'fimDeMundo';
}
