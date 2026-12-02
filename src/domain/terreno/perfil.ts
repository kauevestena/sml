/**
 * Perfil longitudinal do terreno: z(x) em metros, como lista de trechos de polilinha.
 * O espaço entre trechos é uma lacuna (abismo). Ver specs/001-fundacao-plataforma/data-model.md.
 */
export type PontoXZ = readonly [x: number, z: number];

export interface Trecho {
  readonly vertices: readonly PontoXZ[];
}

export interface Lacuna {
  readonly x0: number;
  readonly x1: number;
}

export class Perfil {
  readonly trechos: readonly Trecho[];
  readonly xMin: number;
  readonly xMax: number;

  constructor(trechos: readonly Trecho[]) {
    if (trechos.length === 0) throw new Error('O perfil precisa de ao menos um trecho.');
    let fimAnterior = -Infinity;
    trechos.forEach((trecho, i) => {
      const v = trecho.vertices;
      if (v.length < 2) throw new Error(`Trecho ${i}: são necessários ao menos 2 vértices.`);
      for (let k = 0; k < v.length; k++) {
        const ponto = v[k]!;
        if (!Number.isFinite(ponto[0]) || !Number.isFinite(ponto[1])) {
          throw new Error(`Trecho ${i}, vértice ${k}: coordenadas inválidas.`);
        }
        if (k > 0 && ponto[0] <= v[k - 1]![0]) {
          throw new Error(`Trecho ${i}, vértice ${k}: x deve ser estritamente crescente.`);
        }
      }
      if (v[0]![0] <= fimAnterior) throw new Error(`Trecho ${i} sobrepõe ou encosta no trecho anterior.`);
      fimAnterior = v[v.length - 1]![0];
    });
    this.trechos = trechos;
    this.xMin = trechos[0]!.vertices[0]![0];
    this.xMax = fimAnterior;
  }

  /** Índice do trecho que contém x (extremos inclusos) ou -1 se x está numa lacuna/fora do perfil. */
  trechoDe(x: number): number {
    for (let i = 0; i < this.trechos.length; i++) {
      const v = this.trechos[i]!.vertices;
      if (x >= v[0]![0] && x <= v[v.length - 1]![0]) return i;
    }
    return -1;
  }

  emLacuna(x: number): boolean {
    return this.trechoDe(x) === -1;
  }

  /** Cota do terreno em x, ou null em lacunas e fora do perfil. */
  z(x: number): number | null {
    const i = this.trechoDe(x);
    if (i === -1) return null;
    const v = this.trechos[i]!.vertices;
    const k = indiceSegmento(v, x);
    const [x0, z0] = v[k]!;
    const [x1, z1] = v[k + 1]!;
    return z0 + ((z1 - z0) * (x - x0)) / (x1 - x0);
  }

  /** Greide (dz/dx, m/m) do segmento em x; no vértice vale o segmento à direita (no último, o anterior). */
  greide(x: number): number | null {
    const i = this.trechoDe(x);
    if (i === -1) return null;
    const v = this.trechos[i]!.vertices;
    const k = indiceSegmento(v, x);
    const [x0, z0] = v[k]!;
    const [x1, z1] = v[k + 1]!;
    return (z1 - z0) / (x1 - x0);
  }

  /**
   * Maior cota do terreno no intervalo [a, b] (ordem indiferente), ignorando lacunas.
   * Numa polilinha, o máximo está num extremo do intervalo ou num vértice interno.
   */
  maxZ(a: number, b: number): number | null {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    let maximo: number | null = null;
    const considerar = (z: number | null) => {
      if (z !== null && (maximo === null || z > maximo)) maximo = z;
    };
    considerar(this.z(lo));
    considerar(this.z(hi));
    for (const trecho of this.trechos) {
      for (const [x, z] of trecho.vertices) {
        if (x >= lo && x <= hi) considerar(z);
      }
    }
    return maximo;
  }

  lacunas(): Lacuna[] {
    const resultado: Lacuna[] = [];
    for (let i = 1; i < this.trechos.length; i++) {
      const anterior = this.trechos[i - 1]!.vertices;
      resultado.push({ x0: anterior[anterior.length - 1]![0], x1: this.trechos[i]!.vertices[0]![0] });
    }
    return resultado;
  }
}

/** Índice k do segmento [v[k], v[k+1]] que contém x (busca binária). Assume x dentro do trecho. */
function indiceSegmento(v: readonly PontoXZ[], x: number): number {
  let lo = 0;
  let hi = v.length - 2;
  while (lo < hi) {
    const meio = (lo + hi + 1) >> 1;
    if (v[meio]![0] <= x) lo = meio;
    else hi = meio - 1;
  }
  return lo;
}
