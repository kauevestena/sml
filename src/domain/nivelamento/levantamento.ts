/**
 * Estado do levantamento de uma seção (US1, US2): duas miras que se alternam (a de ré volta à aljava — NBR 13133,
 * 5.17.3), pontos de mudança, faixa válida, lances simulados e fechamento na RN final. Determinístico por semente.
 */
import { criarRng, type Rng } from '../rng.ts';
import {
  avaliarVante,
  calcularFaixa,
  type Faixa,
  type RegraFaixa,
  type TerrenoNivelamento,
} from './faixaValida.ts';
import { fecharSecao, type ResultadoFechamento } from './fechamento.ts';
import { simularLance, type IdMira, type InstrumentoSecao, type Lance, type PontoMudanca } from './lance.ts';
import { inclinacaoAoFincar, sortearErrosInstrumento } from './modeloErro.ts';
import type { Regras } from './regras.ts';
import { desnivelAcumuladoM, extensaoKm, paridadeOk, sigmaPropagadoMm } from './secao.ts';

/** Romário a até esta distância da RN final finca a mira sobre ela (parâmetro de jogo). */
export const TOLERANCIA_RN_M = 1;

export interface RNSecao {
  readonly id: string;
  readonly x: number;
  readonly cota: number;
}

export interface ConfigLevantamento {
  readonly terreno: TerrenoNivelamento;
  readonly regras: Regras;
  readonly rnInicial: RNSecao;
  readonly rnFinal: RNSecao;
  readonly semente: number;
  /** Velocidade de corrida em px/quadro (referência para a inclinação ao fincar em movimento). */
  readonly vCorrerPxQ: number;
  /** Número da tentativa inicial (ao refazer a seção pela tela de resultado). */
  readonly tentativa?: number;
}

export type MotivoRecusa = RegraFaixa | 'noAr' | 'semMira' | 'encerrado';

export type ResultadoInstalacao =
  | { readonly ok: false; readonly regra: MotivoRecusa }
  | { readonly ok: true; readonly lance: Lance; readonly fechamento: ResultadoFechamento | null };

export class Levantamento {
  readonly cfg: ConfigLevantamento;
  readonly instrumento: InstrumentoSecao;
  lances: Lance[] = [];
  re!: PontoMudanca;
  aljava: IdMira | null = 2;
  resultado: ResultadoFechamento | null = null;
  tentativa = 0;
  private rng!: Rng;
  private faixaCache: Faixa | null = null;

  constructor(cfg: ConfigLevantamento) {
    this.cfg = cfg;
    // Os erros do instrumento (colimação, índice das miras) são do equipamento: os mesmos em toda a fase.
    this.instrumento = sortearErrosInstrumento(criarRng(cfg.semente), cfg.regras);
    this.tentativa = (cfg.tentativa ?? 1) - 1;
    this.reiniciarSecao();
  }

  /** Recomeça a seção na RN inicial (nova tentativa, novo sorteio dos erros aleatórios). */
  reiniciarSecao(): void {
    this.tentativa++;
    this.rng = criarRng((this.cfg.semente * 7919 + this.tentativa * 104729) >>> 0);
    this.lances = [];
    this.resultado = null;
    this.aljava = 2;
    const { rnInicial } = this.cfg;
    this.re = {
      nome: rnInicial.id,
      x: rnInicial.x,
      cotaVerdadeiraM: rnInicial.cota,
      miraId: 1,
      inclinacaoGraus: 0,
      perturbacaoMm: 0,
    };
    this.faixaCache = null;
  }

  /** Faixa válida a partir da ré atual (calculada sob demanda e guardada até o próximo ponto de mudança). */
  get faixa(): Faixa {
    this.faixaCache ??= calcularFaixa(this.cfg.terreno, this.cfg.regras, this.re.x, this.cfg.rnFinal.x);
    return this.faixaCache;
  }

  /** Tenta fincar a mira da aljava no x de Romário (checagem exata — FR-003, FR-013). */
  instalar(x: number, vxPxQ: number, noChao: boolean): ResultadoInstalacao {
    if (this.resultado) return { ok: false, regra: 'encerrado' };
    if (!noChao) return { ok: false, regra: 'noAr' };
    if (this.aljava === null) return { ok: false, regra: 'semMira' };
    const { cfg } = this;
    const naRn = Math.abs(x - cfg.rnFinal.x) <= TOLERANCIA_RN_M;
    const xv = naRn ? cfg.rnFinal.x : x;
    const av = avaliarVante(cfg.terreno, cfg.regras, this.re.x, xv, cfg.rnFinal.x);
    if (!av.ok) return { ok: false, regra: av.regra };

    const vante: PontoMudanca = {
      nome: naRn ? cfg.rnFinal.id : `PM${this.lances.length + 1}`,
      x: xv,
      cotaVerdadeiraM: naRn ? cfg.rnFinal.cota : cfg.terreno.perfil.z(xv)!,
      miraId: this.aljava,
      inclinacaoGraus: inclinacaoAoFincar(vxPxQ, cfg.vCorrerPxQ, cfg.regras),
      perturbacaoMm: 0,
    };
    const lance = simularLance(
      this.lances.length + 1,
      cfg.terreno.perfil,
      av.xNivel,
      this.re,
      vante,
      this.instrumento,
      cfg.regras,
      this.rng,
    );
    this.lances.push(lance);
    // A mira de ré volta "magicamente" à aljava; a vante vira a ré do próximo lance, sem sair do lugar.
    this.aljava = this.re.miraId;
    this.re = vante;
    this.faixaCache = null;
    let fechamento: ResultadoFechamento | null = null;
    if (naRn) {
      fechamento = fecharSecao(
        {
          cotaCalculadaM: cfg.rnInicial.cota + this.desnivelAcumuladoM,
          cotaConhecidaM: cfg.rnFinal.cota,
          extensaoKm: this.extensaoKm,
          sigmaPropagadoMm: this.sigmaPropagadoMm,
        },
        cfg.regras,
      );
      this.resultado = fechamento;
      this.aljava = null;
    }
    return { ok: true, lance, fechamento };
  }

  get desnivelAcumuladoM(): number {
    return desnivelAcumuladoM(this.lances);
  }

  get cotaAtualM(): number {
    return this.cfg.rnInicial.cota + this.desnivelAcumuladoM;
  }

  get extensaoKm(): number {
    return extensaoKm(this.lances);
  }

  get paridadeOk(): boolean {
    return paridadeOk(this.lances);
  }

  get sigmaPropagadoMm(): number {
    return sigmaPropagadoMm(this.lances, this.cfg.regras);
  }
}
