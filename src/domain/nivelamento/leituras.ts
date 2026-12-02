/**
 * Leituras de mira (FR-007): distância estadimétrica C × (FS − FI) e verificação dos fios (Veiga et al. 2012,
 * p. 206–207).
 */

/** Arredonda ao milímetro (a leitura da mira tem 4 algarismos, com o mm estimado — Veiga p. 198). */
export const arredMm = (m: number): number => Math.round(m * 1000) / 1000;

/** Distância nível–mira = C × S, S = FS − FI (Veiga p. 207), arredondada ao milímetro. */
export function distanciaEstadimetrica(fsM: number, fiM: number, constante: number): number {
  return arredMm(constante * (fsM - fiM));
}

/** FM − (FS + FI)/2, em metros (verificação da leitura — Veiga p. 206). */
export function verificacaoFios(fsM: number, fmM: number, fiM: number): number {
  return fmM - (fsM + fiM) / 2;
}

export function fiosConferem(fsM: number, fmM: number, fiM: number, toleranciaM: number): boolean {
  return Math.abs(verificacaoFios(fsM, fmM, fiM)) <= toleranciaM + 1e-9;
}
