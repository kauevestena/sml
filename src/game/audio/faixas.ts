/** Faixas do jogo (arquivos em public/data/musica/<id>.json) e a faixa de fundo de cada mundo. */
export const FAIXAS = ['titulo', 'mapa', 'fase-mundo1', 'fase-mundo2', 'vitoria', 'derrota'] as const;
export type IdFaixa = (typeof FAIXAS)[number];

/** Mundo 2 tem a faixa da serra; o resto (Mundo 1 e fases de teste) usa a do cerrado. */
export const faixaDaFase = (mundo: number): IdFaixa => (mundo >= 2 ? 'fase-mundo2' : 'fase-mundo1');
