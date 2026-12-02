/**
 * Simulação de um lance de nivelamento geométrico (FR-006 a FR-008, FR-010): leituras FS/FM/FI de ré e vante com
 * erros simulados, distâncias estadimétricas e desnível Δh = ré − vante (Veiga et al. 2012, p. 201).
 */
import type { Rng } from '../rng.ts';
import type { Perfil } from '../terreno/perfil.ts';
import { arredMm, distanciaEstadimetrica, fiosConferem, verificacaoFios } from './leituras.ts';
import { leituraObservada, type ComponentesErroMm } from './modeloErro.ts';
import type { Regras } from './regras.ts';
import type { LanceTrigonometrico } from './trigonometrico.ts';

export type IdMira = 1 | 2;

/** Ponto onde uma mira está fincada (RN ou ponto de mudança). */
export interface PontoMudanca {
  readonly nome: string;
  readonly x: number;
  readonly cotaVerdadeiraM: number;
  readonly miraId: IdMira;
  readonly inclinacaoGraus: number;
  readonly perturbacaoMm: number;
}

export interface InstrumentoSecao {
  readonly colimacaoSeg: number;
  /** Erro de índice da Mira 1 e da Mira 2, em mm. */
  readonly indiceMm: readonly [number, number];
}

export interface Leitura {
  readonly fsM: number;
  readonly fmM: number;
  readonly fiM: number;
  /** Distância estadimétrica C × (FS − FI). */
  readonly distanciaM: number;
  readonly distanciaVerdadeiraM: number;
  readonly verificacaoFiosM: number;
  readonly componentesErroMm: ComponentesErroMm;
}

export type AlertaLance = 'difVisadas' | 'fios' | 'inclinada' | 'perturbado';

export interface LanceGeometrico {
  readonly tipo: 'geometrico';
  readonly n: number;
  readonly re: Leitura;
  readonly vante: Leitura;
  readonly pontoRe: PontoMudanca;
  readonly pontoVante: PontoMudanca;
  readonly xNivel: number;
  readonly hiM: number;
  readonly desnivelM: number;
  readonly desnivelVerdadeiroM: number;
  readonly difVisadasM: number;
  readonly alertas: readonly AlertaLance[];
}

/** Lance da seção: geométrico (spec 002) ou trigonométrico (spec 003). */
export type Lance = LanceGeometrico | LanceTrigonometrico;

function ler(
  zVisadaM: number,
  xNivel: number,
  ponto: PontoMudanca,
  instrumento: InstrumentoSecao,
  regras: Regras,
  rng: Rng,
): Leitura {
  const d = Math.abs(ponto.x - xNivel);
  const verdadeira = zVisadaM - ponto.cotaVerdadeiraM;
  const { valorM, componentesMm: componentesErroMm } = leituraObservada(
    verdadeira,
    d,
    {
      colimacaoSeg: instrumento.colimacaoSeg,
      indiceMm: instrumento.indiceMm[ponto.miraId - 1]!,
      inclinacaoGraus: ponto.inclinacaoGraus,
      perturbacaoMm: ponto.perturbacaoMm,
    },
    regras,
    rng,
  );
  // Fios estadimétricos a ±d/2C do fio médio, cada um com seu erro de estimativa.
  const meio = d / (2 * regras.constanteEstadimetrica);
  const estimativa = () =>
    regras.erro.sigmaEstimativaMm > 0 ? rng.normal(0, regras.erro.sigmaEstimativaMm) / 1000 : 0;
  const fmM = arredMm(valorM);
  const fsM = arredMm(valorM + meio + estimativa());
  const fiM = arredMm(valorM - meio + estimativa());
  return {
    fsM,
    fmM,
    fiM,
    distanciaM: distanciaEstadimetrica(fsM, fiM, regras.constanteEstadimetrica),
    distanciaVerdadeiraM: d,
    verificacaoFiosM: verificacaoFios(fsM, fmM, fiM),
    componentesErroMm,
  };
}

export function simularLance(
  n: number,
  perfil: Perfil,
  xNivel: number,
  pontoRe: PontoMudanca,
  pontoVante: PontoMudanca,
  instrumento: InstrumentoSecao,
  regras: Regras,
  rng: Rng,
): LanceGeometrico {
  const zNivel = perfil.z(xNivel);
  if (zNivel === null) throw new Error(`nível sobre lacuna em x = ${xNivel}`);
  const zVisada = zNivel + regras.alturaInstrumentoM;
  const re = ler(zVisada, xNivel, pontoRe, instrumento, regras, rng);
  const vante = ler(zVisada, xNivel, pontoVante, instrumento, regras, rng);
  const difVisadasM = arredMm(Math.abs(re.distanciaM - vante.distanciaM));
  const alertas: AlertaLance[] = [];
  if (difVisadasM > regras.difVisadasMaxM) alertas.push('difVisadas');
  const tol = regras.tolFioMedioM;
  if (!fiosConferem(re.fsM, re.fmM, re.fiM, tol) || !fiosConferem(vante.fsM, vante.fmM, vante.fiM, tol))
    alertas.push('fios');
  if (pontoRe.inclinacaoGraus > 0 || pontoVante.inclinacaoGraus > 0) alertas.push('inclinada');
  if (pontoRe.perturbacaoMm !== 0 || pontoVante.perturbacaoMm !== 0) alertas.push('perturbado');
  return {
    tipo: 'geometrico',
    n,
    re,
    vante,
    pontoRe,
    pontoVante,
    xNivel,
    hiM: regras.alturaInstrumentoM,
    desnivelM: arredMm(re.fmM - vante.fmM),
    desnivelVerdadeiroM: pontoVante.cotaVerdadeiraM - pontoRe.cotaVerdadeiraM,
    difVisadasM,
    alertas,
  };
}
