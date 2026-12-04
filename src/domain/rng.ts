/**
 * Gerador pseudoaleatório determinístico (mulberry32). Todo sorteio do jogo usa um Rng com semente,
 * para que partidas e testes sejam reprodutíveis (constituição, Princípio IV).
 */
export interface Rng {
  /** Valor uniforme em [0, 1). */
  proximo(): number;
  /** Valor uniforme em [a, b). */
  uniforme(a: number, b: number): number;
  /** Inteiro uniforme em [min, max], extremos inclusos. */
  inteiro(min: number, max: number): number;
  /** Amostra de distribuição normal (Box–Muller). */
  normal(media?: number, desvio?: number): number;
}

export function criarRng(semente: number): Rng {
  let estado = semente >>> 0;
  let normalGuardada: number | null = null;

  const proximo = (): number => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    proximo,
    uniforme: (a, b) => a + (b - a) * proximo(),
    inteiro: (min, max) => min + Math.floor(proximo() * (max - min + 1)),
    normal: (media = 0, desvio = 1) => {
      if (normalGuardada !== null) {
        const z = normalGuardada;
        normalGuardada = null;
        return media + desvio * z;
      }
      let u = 0;
      while (u === 0) u = proximo();
      const v = proximo();
      const r = Math.sqrt(-2 * Math.log(u));
      normalGuardada = r * Math.sin(2 * Math.PI * v);
      return media + desvio * r * Math.cos(2 * Math.PI * v);
    },
  };
}

/** Mistura de 32 bits (finalizador do MurmurHash3) de dois inteiros. */
export function misturarSementes(a: number, b: number): number {
  let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x7f4a7c15, 0x85ebca6b)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}
