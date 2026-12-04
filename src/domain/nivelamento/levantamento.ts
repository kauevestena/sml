/**
 * Estado do levantamento de uma seção (US1, US2): duas miras que se alternam (a de ré volta à aljava — NBR 13133,
 * 5.17.3), pontos de mudança, faixa válida, lances simulados e fechamento na RN final. Determinístico por semente.
 */
import { criarRng, misturarSementes, type Rng } from '../rng.ts';
import {
  avaliarVante,
  calcularFaixa,
  type Faixa,
  type RegraFaixa,
  type TerrenoNivelamento,
} from './faixaValida.ts';
import { fecharSecao, type ResultadoFechamento } from './fechamento.ts';
import { simularLance, type IdMira, type InstrumentoSecao, type Lance, type PontoMudanca } from './lance.ts';
import { simularLanceTrig } from './trigonometrico.ts';
import { avaliarAlvo, calcularZonaAlvo, type RegraZona, type ZonaAlvo } from './zonaAlvo.ts';
import { inclinacaoAoFincar, sortearErrosInstrumento } from './modeloErro.ts';
import type { Regras } from './regras.ts';
import { desnivelAcumuladoM, extensaoKm, paridadeOk, sigmaPropagadoMm } from './secao.ts';

/** Romário a até esta distância da RN final finca a mira sobre ela (parâmetro de jogo). */
export const TOLERANCIA_RN_M = 1;
/** A troca mira ↔ bastão com prisma só vale até esta distância antes de um abismo marcado (parâmetro de jogo). */
export const DIST_TROCA_M = 12;

export interface AbismoSecao {
  readonly id: string;
  readonly x0: number;
  readonly x1: number;
}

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
  /** Abismos marcados na fase: só se atravessam pelo nivelamento trigonométrico (spec 003). */
  readonly abismos?: readonly AbismoSecao[];
  readonly semente: number;
  /** Velocidade de corrida em px/quadro (referência para a inclinação ao fincar em movimento). */
  readonly vCorrerPxQ: number;
  /** Número da tentativa inicial (ao refazer a seção). */
  readonly tentativa?: number;
  /** Lances de seções anteriores da fase: a numeração de lances e PMs continua (spec 004, FR-007). */
  readonly lancesAnteriores?: number;
  /** Mira que já está sobre a RN inicial (a que ficou na RN intermediária); a outra vai para a aljava. */
  readonly miraInicial?: IdMira;
  /** Índice da seção na fase: entra na semente do sorteio (a seção 0 sorteia como antes). */
  readonly secao?: number;
  /**
   * Disputa (spec 009, FR-009): os erros de cada lance só dependem de (semente, tentativa, seção, nº do lance),
   * e não da ordem de consumo do RNG, para que os dois jogadores recebam o mesmo erro por lance.
   */
  readonly erroPorLance?: boolean;
  /** RN alternativa antes da RN final (saída secreta — spec 006 FR-003): fechar nela também termina a seção. */
  readonly rnAlternativa?: RNSecao;
}

export type MotivoRecusa = RegraFaixa | 'noAr' | 'semMira' | 'encerrado' | 'modoPrisma';

export type ResultadoTroca =
  | { readonly ok: true; readonly modo: 'mira' | 'prisma' }
  | { readonly ok: false; readonly regra: 'longeDoAbismo' | 'semMira' | 'encerrado' };

export type ResultadoMedicao =
  | { readonly ok: false; readonly regra: RegraZona | 'semPrisma' | 'encerrado' }
  | { readonly ok: true; readonly lance: Lance; readonly fechamento: ResultadoFechamento | null };

export type ResultadoInstalacao =
  | { readonly ok: false; readonly regra: MotivoRecusa }
  | { readonly ok: true; readonly lance: Lance; readonly fechamento: ResultadoFechamento | null };

export class Levantamento {
  readonly cfg: ConfigLevantamento;
  readonly instrumento: InstrumentoSecao;
  lances: Lance[] = [];
  re!: PontoMudanca;
  aljava: IdMira | null = 2;
  /** "mira" (nivelamento geométrico) ou "prisma" (bastão com prisma e estação total sobre a ré). */
  modo: 'mira' | 'prisma' = 'mira';
  resultado: ResultadoFechamento | null = null;
  tentativa = 0;
  private rng!: Rng;
  private faixaCache: Faixa | null = null;
  private zonaCache: ZonaAlvo | null = null;

  constructor(cfg: ConfigLevantamento) {
    this.cfg = cfg;
    // Os erros do instrumento (colimação, índice das miras) são do equipamento: os mesmos em toda a fase.
    this.instrumento = sortearErrosInstrumento(criarRng(cfg.semente), cfg.regras);
    this.tentativa = (cfg.tentativa ?? 1) - 1;
    this.reiniciarSecao();
  }

  /** RNG do sorteio de um lance (`tag` 0) ou da perturbação do PM seguinte (`tag` 1). */
  private rngDoLance(tag: 0 | 1): Rng {
    if (!this.cfg.erroPorLance) return this.rng;
    const base = misturarSementes(this.cfg.semente, (this.cfg.secao ?? 0) * 1000 + this.tentativa);
    return criarRng(misturarSementes(base, this.proximoNumero * 2 + tag));
  }

  /** Recomeça a seção na RN inicial (nova tentativa, novo sorteio dos erros aleatórios). */
  reiniciarSecao(): void {
    this.tentativa++;
    const secao = this.cfg.secao ?? 0;
    this.rng = criarRng((this.cfg.semente * 7919 + this.tentativa * 104729 + secao * 15485863) >>> 0);
    this.lances = [];
    this.resultado = null;
    this.rnFechamento = null;
    const mira = this.cfg.miraInicial ?? 1;
    this.aljava = mira === 1 ? 2 : 1;
    this.modo = 'mira';
    this.zonaCache = null;
    const { rnInicial } = this.cfg;
    this.re = {
      nome: rnInicial.id,
      x: rnInicial.x,
      cotaVerdadeiraM: rnInicial.cota,
      miraId: mira,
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
    if (this.modo === 'prisma') return { ok: false, regra: 'modoPrisma' };
    if (!noChao) return { ok: false, regra: 'noAr' };
    if (this.aljava === null) return { ok: false, regra: 'semMira' };
    const { cfg } = this;
    const rn = this.rnPerto(x);
    const naRn = rn !== null;
    const xv = rn ? rn.x : x;
    const av = avaliarVante(cfg.terreno, cfg.regras, this.re.x, xv, cfg.rnFinal.x);
    if (!av.ok) return { ok: false, regra: av.regra };

    const vante: PontoMudanca = {
      nome: rn ? rn.id : `PM${this.proximoNumero}`,
      x: xv,
      cotaVerdadeiraM: rn ? rn.cota : cfg.terreno.perfil.z(xv)!,
      miraId: this.aljava,
      inclinacaoGraus: inclinacaoAoFincar(vxPxQ, cfg.vCorrerPxQ, cfg.regras),
      perturbacaoMm: 0,
    };
    const lance = simularLance(
      this.proximoNumero,
      cfg.terreno.perfil,
      av.xNivel,
      this.re,
      vante,
      this.instrumento,
      cfg.regras,
      this.rngDoLance(0),
    );
    this.lances.push(lance);
    // A mira de ré volta "magicamente" à aljava; a vante vira a ré do próximo lance, sem sair do lugar.
    this.aljava = this.re.miraId;
    this.re = vante;
    this.faixaCache = null;
    return { ok: true, lance, fechamento: naRn ? this.fechar(rn) : null };
  }

  /** RN de fechamento (final ou alternativa) a até TOLERANCIA_RN_M de x. */
  private rnPerto(x: number): RNSecao | null {
    const { rnFinal, rnAlternativa } = this.cfg;
    if (Math.abs(x - rnFinal.x) <= TOLERANCIA_RN_M) return rnFinal;
    if (rnAlternativa && Math.abs(x - rnAlternativa.x) <= TOLERANCIA_RN_M) return rnAlternativa;
    return null;
  }

  /** RN em que a seção fechou (spec 006: a final ou a alternativa). */
  rnFechamento: RNSecao | null = null;

  /** Saída pela qual a seção fechou: a RN final ou a alternativa (null se ainda aberta). */
  get saida(): 'final' | 'alternativa' | null {
    if (!this.rnFechamento) return null;
    return this.rnFechamento === this.cfg.rnFinal ? 'final' : 'alternativa';
  }

  private fechar(rn: RNSecao = this.cfg.rnFinal): ResultadoFechamento {
    const { cfg } = this;
    this.rnFechamento = rn;
    this.resultado = fecharSecao(
      {
        cotaCalculadaM: cfg.rnInicial.cota + this.desnivelAcumuladoM,
        cotaConhecidaM: rn.cota,
        extensaoKm: this.extensaoKm,
        sigmaPropagadoMm: this.sigmaPropagadoMm,
      },
      cfg.regras,
    );
    this.aljava = null;
    return this.resultado;
  }

  /**
   * PM perturbado (spec 005, FR-004): a bola do tatu ou o Saci moveram a mira que espera a leitura de ré. Soma um
   * erro sorteado (`erro.perturbacaoPmMm`, sinal aleatório) a esse ponto; o lance seguinte o carrega e é marcado
   * na caderneta. Sobre uma RN não há erro (o marco é fixo e a mira é recolocada). Uma vez por PM.
   */
  perturbarRe():
    | { readonly ok: true; readonly mm: number }
    | { readonly ok: false; readonly motivo: 'rn' | 'jaPerturbado' | 'encerrado' } {
    if (this.resultado) return { ok: false, motivo: 'encerrado' };
    if (this.lances.length === 0) return { ok: false, motivo: 'rn' };
    if (this.re.perturbacaoMm !== 0) return { ok: false, motivo: 'jaPerturbado' };
    const [min, max] = this.cfg.regras.erro.perturbacaoPmMm;
    const rng = this.rngDoLance(1);
    const sinal = rng.proximo() < 0.5 ? -1 : 1;
    const mm = Math.round(sinal * rng.uniforme(min, max) * 10) / 10;
    // Novo objeto: o lance anterior (em que este ponto foi vante) não muda.
    this.re = { ...this.re, perturbacaoMm: mm };
    return { ok: true, mm };
  }

  // ——— Nivelamento trigonométrico (spec 003) ———

  /** Próximo abismo marcado à frente da ré atual (antes da RN final). */
  abismoAFrente(): AbismoSecao | null {
    const ab = (this.cfg.abismos ?? [])
      .filter((a) => a.x0 >= this.re.x - 1e-9 && a.x0 < this.cfg.rnFinal.x)
      .sort((a, b) => a.x0 - b.x0);
    return ab[0] ?? null;
  }

  /** A troca para o bastão com prisma só vale perto (até DIST_TROCA_M antes) de um abismo marcado. */
  podeTrocar(xRomario: number): boolean {
    const ab = this.abismoAFrente();
    return ab !== null && xRomario <= ab.x0 + 1e-9 && xRomario >= ab.x0 - DIST_TROCA_M;
  }

  /** Alterna mira ↔ bastão com prisma (FR-003). A estação total vai para a ré atual (último PM). */
  trocarEquipamento(xRomario: number): ResultadoTroca {
    if (this.resultado) return { ok: false, regra: 'encerrado' };
    if (this.modo === 'prisma') {
      this.modo = 'mira';
      this.zonaCache = null;
      return { ok: true, modo: 'mira' };
    }
    if (this.aljava === null) return { ok: false, regra: 'semMira' };
    if (!this.podeTrocar(xRomario)) return { ok: false, regra: 'longeDoAbismo' };
    this.modo = 'prisma';
    return { ok: true, modo: 'prisma' };
  }

  /** Zona-alvo do prisma do outro lado do abismo (só no modo prisma). */
  get zonaAlvo(): ZonaAlvo | null {
    if (this.modo !== 'prisma') return null;
    const ab = this.abismoAFrente();
    if (!ab) return null;
    this.zonaCache ??= calcularZonaAlvo(this.cfg.terreno, this.cfg.regras, this.re.x, ab, this.cfg.rnFinal.x);
    return this.zonaCache;
  }

  /** Regra violada pelo pouso do prisma em `xPouso` (null = válido), sem registrar a medição. */
  avaliarPrisma(xPouso: number): RegraZona | null {
    const ab = this.abismoAFrente();
    if (!ab) return 'abismo';
    const { cfg } = this;
    const x = Math.abs(xPouso - cfg.rnFinal.x) <= TOLERANCIA_RN_M ? cfg.rnFinal.x : xPouso;
    return avaliarAlvo(cfg.terreno, cfg.regras, this.re.x, ab, x, cfg.rnFinal.x);
  }

  /**
   * O bastão cravou em `xPouso`: se estiver na zona-alvo, Lagartonho mede Z e Di com a estação sobre a ré e o
   * ponto vira o novo PM; o bastão volta a ser mira (de ré) e a mira do PM antigo vai para a aljava (FR-008).
   */
  medirTrigonometrico(xPouso: number): ResultadoMedicao {
    if (this.resultado) return { ok: false, regra: 'encerrado' };
    const ab = this.abismoAFrente();
    if (this.modo !== 'prisma' || this.aljava === null || !ab) return { ok: false, regra: 'semPrisma' };
    const { cfg } = this;
    const naRn = Math.abs(xPouso - cfg.rnFinal.x) <= TOLERANCIA_RN_M;
    const x = naRn ? cfg.rnFinal.x : xPouso;
    const regra = avaliarAlvo(cfg.terreno, cfg.regras, this.re.x, ab, x, cfg.rnFinal.x);
    if (regra) return { ok: false, regra };
    const vante: PontoMudanca = {
      nome: naRn ? cfg.rnFinal.id : `PM${this.proximoNumero}`,
      x,
      cotaVerdadeiraM: naRn ? cfg.rnFinal.cota : cfg.terreno.perfil.z(x)!,
      miraId: this.aljava,
      inclinacaoGraus: 0,
      perturbacaoMm: 0,
    };
    const lance = simularLanceTrig(this.proximoNumero, this.re, vante, cfg.regras, this.rngDoLance(0));
    this.lances.push(lance);
    this.aljava = this.re.miraId;
    this.re = vante;
    this.modo = 'mira';
    this.faixaCache = null;
    this.zonaCache = null;
    return { ok: true, lance, fechamento: naRn ? this.fechar() : null };
  }

  /** Número do próximo lance (e do próximo PM), contínuo entre as seções da fase. */
  private get proximoNumero(): number {
    return (this.cfg.lancesAnteriores ?? 0) + this.lances.length + 1;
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
