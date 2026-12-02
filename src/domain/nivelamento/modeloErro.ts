/**
 * Modelo de erro das leituras (FR-010; racional em specs/002-nivelamento-geometrico/research.md §3).
 * Leitura observada = verdadeira + colimação + curvatura/refração + índice + inclinação + aleatório (+ perturbação).
 */
import type { Rng } from '../rng.ts';
import type { Regras } from './regras.ts';

const SEGUNDOS_POR_RADIANO = 206264.806;
/** Variância do arredondamento ao mm (uniforme de 1 mm): 1/12 mm². */
export const VARIANCIA_ARREDONDAMENTO_MM2 = 1 / 12;

export interface ComponentesErroMm {
  readonly colimacao: number;
  readonly curvRefr: number;
  readonly indice: number;
  readonly inclinacao: number;
  readonly aleatorio: number;
  readonly perturbacao: number;
}

export interface ContextoLeitura {
  /** Ângulo de colimação do nível, em segundos de arco (fixo por fase). */
  readonly colimacaoSeg: number;
  /** Erro de índice da mira lida, em mm. */
  readonly indiceMm: number;
  /** Inclinação da mira, em graus (0 se fincada parada). */
  readonly inclinacaoGraus: number;
  /** Perturbação do ponto de mudança, em mm (spec 005). */
  readonly perturbacaoMm: number;
}

/** σ de uma leitura à distância d: √(σ_est² + (σ_d·d)²), em mm. */
export function sigmaLeituraMm(dM: number, regras: Regras): number {
  const { sigmaEstimativaMm: e, sigmaPorMetroMm: k } = regras.erro;
  return Math.sqrt(e * e + (k * dM) ** 2);
}

/** σ por km nivelado com visadas de comprimento d: √((1000/d)·σ(d)²), em mm. */
export function sigmaPorKmMm(dM: number, regras: Regras): number {
  return Math.sqrt((1000 / dM) * sigmaLeituraMm(dM, regras) ** 2);
}

/** Erro de colimação na leitura: d·tan ε (cancela no desnível com visadas iguais — Veiga p. 203). */
export function erroColimacaoM(dM: number, colimacaoSeg: number): number {
  return dM * Math.tan(colimacaoSeg / SEGUNDOS_POR_RADIANO);
}

/** Curvatura e refração: (d²/2R)(1 − k) (Veiga p. 233, eq. 12.31). */
export function erroCurvRefrM(dM: number, regras: Regras): number {
  return ((dM * dM) / (2 * regras.raioTerraM)) * (1 - regras.coefRefracao);
}

/** Mira inclinada de θ lê L·(1/cos θ − 1) a mais. */
export function erroInclinacaoM(leituraM: number, thetaGraus: number): number {
  return leituraM * (1 / Math.cos((thetaGraus * Math.PI) / 180) - 1);
}

/**
 * Inclinação da mira ao ser fincada: zero se Romário estava parado (|vx| abaixo do limiar); senão cresce com a
 * velocidade até o máximo (lembrete do nível de cantoneira — Veiga p. 206).
 */
export function inclinacaoAoFincar(vxPxQ: number, vCorrerPxQ: number, regras: Regras): number {
  const v = Math.abs(vxPxQ);
  if (v < regras.erro.velParadoPxQ) return 0;
  return regras.erro.inclinacaoMaxGraus * Math.min(1, v / vCorrerPxQ);
}

/**
 * σ da parte contínua do erro aleatório: o arredondamento ao mm faz parte da estimativa do milímetro, então a
 * leitura anotada (arredondada) tem erro total σ(d).
 */
export function sigmaContinuoMm(dM: number, regras: Regras): number {
  return Math.sqrt(Math.max(0, sigmaLeituraMm(dM, regras) ** 2 - VARIANCIA_ARREDONDAMENTO_MM2));
}

export function leituraObservada(
  verdadeiraM: number,
  dM: number,
  ctx: ContextoLeitura,
  regras: Regras,
  rng: Rng,
): { valorM: number; componentesMm: ComponentesErroMm } {
  const sigma = sigmaContinuoMm(dM, regras);
  const componentesMm: ComponentesErroMm = {
    colimacao: erroColimacaoM(dM, ctx.colimacaoSeg) * 1000,
    curvRefr: erroCurvRefrM(dM, regras) * 1000,
    indice: ctx.indiceMm,
    inclinacao: erroInclinacaoM(verdadeiraM, ctx.inclinacaoGraus) * 1000,
    aleatorio: sigma > 0 ? rng.normal(0, sigma) : 0,
    perturbacao: ctx.perturbacaoMm,
  };
  const somaMm = Object.values(componentesMm).reduce((s, v) => s + v, 0);
  return { valorM: verdadeiraM + somaMm / 1000, componentesMm };
}

/** Erros de instrumento sorteados uma vez por fase: colimação do nível e índice de cada mira. */
export function sortearErrosInstrumento(
  rng: Rng,
  regras: Regras,
): { colimacaoSeg: number; indiceMm: readonly [number, number] } {
  const { colimacaoMaxSeg, indiceMaxMm } = regras.erro;
  return {
    colimacaoSeg: rng.uniforme(-colimacaoMaxSeg, colimacaoMaxSeg),
    indiceMm: [rng.uniforme(-indiceMaxMm, indiceMaxMm), rng.uniforme(-indiceMaxMm, indiceMaxMm)],
  };
}
