/**
 * Agregados da seção (FR-008, FR-009): desnível acumulado (soma algébrica — Veiga p. 204), extensão nivelada,
 * paridade de lances (NBR 13133, 5.17.3) e precisão estimada (σ propagado).
 */
import { arredMm } from './leituras.ts';
import type { Lance } from './lance.ts';
import { sigmaLeituraMm } from './modeloErro.ts';
import type { Regras } from './regras.ts';

export const desnivelAcumuladoM = (lances: readonly Lance[]): number =>
  arredMm(lances.reduce((s, l) => s + l.desnivelM, 0));

/** Extensão nivelada em km: soma das distâncias estadimétricas de ré e vante. */
export const extensaoKm = (lances: readonly Lance[]): number =>
  lances.reduce((s, l) => s + l.re.distanciaM + l.vante.distanciaM, 0) / 1000;

export const paridadeOk = (lances: readonly Lance[]): boolean => lances.length % 2 === 0;

/** σ propagado do desnível acumulado: √Σ(σ(d_ré)² + σ(d_vante)²), em mm. */
export function sigmaPropagadoMm(lances: readonly Lance[], regras: Regras): number {
  return Math.sqrt(
    lances.reduce(
      (s, l) =>
        s + sigmaLeituraMm(l.re.distanciaM, regras) ** 2 + sigmaLeituraMm(l.vante.distanciaM, regras) ** 2,
      0,
    ),
  );
}

/** Parte do erro do desnível devida ao índice das miras (some com número par de lances — Veiga eq. 12.8). */
export const residuoIndiceMm = (lances: readonly Lance[]): number =>
  lances.reduce((s, l) => s + l.re.componentesErroMm.indice - l.vante.componentesErroMm.indice, 0);
