/**
 * Nivelamento trigonométrico de lances curtos (spec 003; Veiga et al. 2012, seção 12.4, p. 231–233):
 * Δh = hi − hs + Di·cos Z (eq. 12.30), com a correção de curvatura e refração (Dh²/2R)(1 − k) (eq. 12.31–12.32)
 * sempre calculada e exibida, ainda que desprezível em lances curtos.
 */
import type { Rng } from '../rng.ts';
import type { AlertaLance } from './lance.ts';
import { arredMm } from './leituras.ts';
import type { Regras } from './regras.ts';

const RAD = Math.PI / 180;

export interface PontoTrig {
  readonly nome: string;
  readonly x: number;
  readonly cotaVerdadeiraM: number;
  readonly perturbacaoMm?: number;
}

export interface LanceTrigonometrico {
  readonly tipo: 'trigonometrico';
  readonly n: number;
  /** PM onde a estação total foi instalada (cota conhecida). */
  readonly pontoRe: PontoTrig;
  /** Ponto onde o bastão com prisma cravou (novo PM). */
  readonly pontoVante: PontoTrig;
  readonly hiM: number;
  readonly hsM: number;
  /** Distância inclinada medida. */
  readonly diM: number;
  /** Ângulo zenital medido, em graus decimais. */
  readonly zenitalGraus: number;
  /** Distância horizontal Dh = Di·sen Z. */
  readonly dhM: number;
  readonly correcaoCrMm: number;
  readonly desnivelM: number;
  readonly desnivelVerdadeiroM: number;
  readonly alertas: readonly AlertaLance[];
  readonly componentesErro: {
    readonly angularSeg: number;
    readonly distanciaMm: number;
    readonly hiMm: number;
    readonly hsMm: number;
  };
}

/** Eq. 12.30: Δh = hi − hs + Di·cos Z. */
export function desnivelTrig(hiM: number, hsM: number, diM: number, zenitalGraus: number): number {
  return hiM - hsM + diM * Math.cos(zenitalGraus * RAD);
}

/** Eq. 12.31: correção relativa à curvatura da Terra e à refração atmosférica, (Dh²/2R)(1 − k). */
export function correcaoCurvRefrM(dhM: number, regras: Pick<Regras, 'raioTerraM' | 'coefRefracao'>): number {
  return ((dhM * dhM) / (2 * regras.raioTerraM)) * (1 - regras.coefRefracao);
}

/** Eq. 12.32: Δh = hi − hs + Dh·cotg Z + (Dh²/2R)(1 − k), com Dh = Di·sen Z. */
export function desnivelTrigLongo(
  hiM: number,
  hsM: number,
  diM: number,
  zenitalGraus: number,
  regras: Pick<Regras, 'raioTerraM' | 'coefRefracao'>,
): number {
  const dh = diM * Math.sin(zenitalGraus * RAD);
  return desnivelTrig(hiM, hsM, diM, zenitalGraus) + correcaoCurvRefrM(dh, regras);
}

export function dmsParaGraus(graus: number, minutos: number, segundos: number): number {
  return graus + minutos / 60 + segundos / 3600;
}

/** Ângulo em graus, minutos e segundos inteiros, ex.: 81°10′25″. */
export function formatarDms(grausDecimais: number): string {
  const totalSeg = Math.round(grausDecimais * 3600);
  const g = Math.floor(totalSeg / 3600);
  const m = Math.floor((totalSeg % 3600) / 60);
  const s = totalSeg % 60;
  return `${g}°${String(m).padStart(2, '0')}′${String(s).padStart(2, '0')}″`;
}

/**
 * Simula a medição: a estação (hi) sobre `pontoRe` visa o prisma (hs) em `pontoVante`. O alvo aparece
 * (Dh²/2R)(1 − k) mais baixo (curvatura e refração); ângulo, distância e alturas têm erros sorteados (FR-007).
 */
export function simularLanceTrig(
  n: number,
  pontoRe: PontoTrig,
  pontoVante: PontoTrig,
  regras: Regras,
  rng: Rng,
): LanceTrigonometrico {
  const { erro } = regras;
  const hi = regras.alturaEstacaoM;
  const hs = regras.alturaPrismaM;
  const sorteio = (sigma: number) => (sigma > 0 ? rng.normal(0, sigma) : 0);
  const hiMm = sorteio(erro.alturaMm);
  const hsMm = sorteio(erro.alturaMm);
  const dh = Math.abs(pontoVante.x - pontoRe.x);
  const correcao = correcaoCurvRefrM(dh, regras);
  // Geometria verdadeira (alturas reais) com o abaixamento aparente do alvo e eventual perturbação do PM.
  const perturbacaoM = (pontoRe.perturbacaoMm ?? 0) / 1000;
  const dv =
    pontoVante.cotaVerdadeiraM +
    hs +
    hsMm / 1000 -
    (pontoRe.cotaVerdadeiraM - perturbacaoM + hi + hiMm / 1000) -
    correcao;
  const diVerdadeira = Math.hypot(dh, dv);
  const zVerdadeiro = Math.atan2(dh, dv) / RAD;
  const angularSeg = sorteio(erro.estacaoAngularSeg);
  const distanciaMm = sorteio(erro.estacaoDistanciaMm + (erro.estacaoDistanciaPpm * diVerdadeira) / 1000);
  // Leituras da estação: ângulo ao segundo, distância ao milímetro.
  const zenitalGraus = Math.round((zVerdadeiro + angularSeg / 3600) * 3600) / 3600;
  const diM = arredMm(diVerdadeira + distanciaMm / 1000);
  const dhM = diM * Math.sin(zenitalGraus * RAD);
  return {
    tipo: 'trigonometrico',
    n,
    pontoRe,
    pontoVante,
    hiM: hi,
    hsM: hs,
    diM,
    zenitalGraus,
    dhM,
    correcaoCrMm: correcaoCurvRefrM(dhM, regras) * 1000,
    desnivelM: arredMm(desnivelTrigLongo(hi, hs, diM, zenitalGraus, regras)),
    desnivelVerdadeiroM: pontoVante.cotaVerdadeiraM - pontoRe.cotaVerdadeiraM,
    alertas: (pontoRe.perturbacaoMm ?? 0) !== 0 ? ['perturbado'] : [],
    componentesErro: { angularSeg, distanciaMm, hiMm, hsMm },
  };
}
