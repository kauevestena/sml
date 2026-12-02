/**
 * Tempos das animações do lance (ms/s), compartilhados entre o jogo (ControleLevantamento) e a corrida de
 * referência (referencia.ts, SC-002), para que a margem calculada corresponda ao que o jogador vê.
 */
export const TEMPOS_LANCE = {
  /** Velocidade de corrida do Lagartonho (px/s) e limites da duração da corrida (s). */
  lagartoPxS: 520,
  lagartoMinS: 0.25,
  lagartoMaxS: 1.8,
  /** Depois de chegar ao ponto do nível: leitura de ré, de vante e fim (s). */
  leituraReS: 0.25,
  leituraVanteS: 1.15,
  fimLeituraS: 2.1,
  /** Retorno da mira de ré à aljava (s). */
  devolverS: 0.65,
  /** Pausa entre o último lance e a tela de resultado (s). */
  fechamentoS: 0.9,
  /** Mira mínima do arremesso (segurar + ajustar), voo típico e medição trigonométrica (s). */
  miraMinS: 1.25,
  vooS: 1.2,
  medicaoS: 1.5,
} as const;

/** Duração da corrida do Lagartonho por `distanciaPx`. */
export function duracaoLagartoS(distanciaPx: number): number {
  const t = TEMPOS_LANCE;
  return Math.min(t.lagartoMaxS, Math.max(t.lagartoMinS, distanciaPx / t.lagartoPxS));
}
