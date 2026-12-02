/**
 * Agregados da seção (FR-008, FR-009): desnível acumulado (soma algébrica — Veiga p. 204), extensão nivelada,
 * paridade de lances (NBR 13133, 5.17.3) e precisão estimada (σ propagado).
 */
import { arredMm } from './leituras.ts';
import type { Lance } from './lance.ts';
import { sigmaLeituraMm } from './modeloErro.ts';
import type { LanceTrigonometrico } from './trigonometrico.ts';
import type { Regras } from './regras.ts';

export const desnivelAcumuladoM = (lances: readonly Lance[]): number =>
  arredMm(lances.reduce((s, l) => s + l.desnivelM, 0));

/** Extensão nivelada em km: distâncias estadimétricas de ré e vante; Dh nos lances trigonométricos. */
export const extensaoKm = (lances: readonly Lance[]): number =>
  lances.reduce((s, l) => s + (l.tipo === 'geometrico' ? l.re.distanciaM + l.vante.distanciaM : l.dhM), 0) /
  1000;

/**
 * O erro de índice das miras cancela se cada trecho geométrico (entre a RN e os lances trigonométricos) tiver
 * número par de lances (NBR 13133, 5.17.3; com lances trigonométricos — spec 003, research §7).
 */
export function paridadeOk(lances: readonly Lance[]): boolean {
  let trecho = 0;
  for (const l of lances) {
    if (l.tipo === 'geometrico') trecho++;
    else if (trecho % 2 !== 0) return false;
    else trecho = 0;
  }
  return trecho % 2 === 0;
}

/** σ do desnível de um lance trigonométrico (mm): alturas, ângulo zenital e distância. */
export function sigmaTrigMm(l: LanceTrigonometrico, regras: Regras): number {
  const { erro } = regras;
  const z = (l.zenitalGraus * Math.PI) / 180;
  const angular = l.diM * Math.sin(z) * (erro.estacaoAngularSeg / 206264.806) * 1000;
  const distancia = Math.cos(z) * (erro.estacaoDistanciaMm + (erro.estacaoDistanciaPpm * l.diM) / 1000);
  return Math.sqrt(2 * erro.alturaMm ** 2 + angular ** 2 + distancia ** 2);
}

/** σ propagado do desnível acumulado (mm): √Σ(σ(d_ré)² + σ(d_vante)²) nos geométricos, σ_trig² nos trigonométricos. */
export function sigmaPropagadoMm(lances: readonly Lance[], regras: Regras): number {
  return Math.sqrt(
    lances.reduce(
      (s, l) =>
        s +
        (l.tipo === 'geometrico'
          ? sigmaLeituraMm(l.re.distanciaM, regras) ** 2 + sigmaLeituraMm(l.vante.distanciaM, regras) ** 2
          : sigmaTrigMm(l, regras) ** 2),
      0,
    ),
  );
}

/** Parte do erro do desnível devida ao índice das miras (some com número par de lances — Veiga eq. 12.8). */
export const residuoIndiceMm = (lances: readonly Lance[]): number =>
  lances.reduce(
    (s, l) =>
      s + (l.tipo === 'geometrico' ? l.re.componentesErroMm.indice - l.vante.componentesErroMm.indice : 0),
    0,
  );
