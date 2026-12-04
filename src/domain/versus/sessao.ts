/**
 * Sessão de uma disputa (spec 009, FR-007, FR-008): contagem de largada, relógio, penalidades, janela final e
 * limite de segurança. Não conhece o jogo: quem joga informa as conclusões e as penalidades.
 */
import { decidir, type Desempenho, type ModoDisputa, type ResultadoDisputa } from './decisao.ts';
import type { ParametrosVersus } from './parametros.ts';

export type EstadoDisputa = 'contagem' | 'jogo' | 'janelaFinal' | 'resultado';
export type IndicePista = 0 | 1;

export interface ConfigDisputa {
  readonly modo: ModoDisputa;
  readonly params: ParametrosVersus;
  /** Tempo mínimo estimado da fase na dificuldade escolhida (s). */
  readonly tRefS: number;
}

interface Pista {
  concluiu: boolean;
  /** Relógio no instante da conclusão. */
  relogioConclusaoS: number;
  penalidades: number;
  ecMm: number;
  toleranciaMm: number;
}

const pistaVazia = (): Pista => ({
  concluiu: false,
  relogioConclusaoS: 0,
  penalidades: 0,
  ecMm: 0,
  toleranciaMm: 0,
});

export class Disputa {
  estado: EstadoDisputa = 'contagem';
  contagemRestanteS: number;
  relogioS = 0;
  janelaRestanteS: number | null = null;
  resultado: ResultadoDisputa | null = null;
  private readonly cfg: ConfigDisputa;
  private readonly pistas: [Pista, Pista] = [pistaVazia(), pistaVazia()];

  constructor(cfg: ConfigDisputa) {
    this.cfg = cfg;
    this.contagemRestanteS = cfg.params.contagemS;
  }

  avancar(dtS: number): void {
    if (this.estado === 'resultado' || dtS <= 0) return;
    let dt = dtS;
    if (this.estado === 'contagem') {
      const usado = Math.min(dt, this.contagemRestanteS);
      this.contagemRestanteS -= usado;
      dt -= usado;
      if (this.contagemRestanteS > 1e-12) return;
      this.contagemRestanteS = 0;
      this.estado = 'jogo';
      if (dt <= 0) return;
    }
    this.relogioS += dt;
    if (this.estado === 'janelaFinal' && this.janelaRestanteS !== null) {
      this.janelaRestanteS = Math.max(0, this.janelaRestanteS - dt);
      if (this.janelaRestanteS <= 1e-9) return this.encerrar();
    }
    // Limite de segurança: a Precisão não tem colapso, então não há outro fim garantido.
    if (this.cfg.modo === 'precisao' && this.relogioS >= this.cfg.params.limiteSegurancaS) this.encerrar();
  }

  /** Penalidade de tempo (queda, dano sem proteção, colapso, seção rejeitada). */
  penalizar(i: IndicePista): void {
    const p = this.pistas[i];
    if (this.estado === 'contagem' || this.estado === 'resultado' || p.concluiu) return;
    p.penalidades++;
  }

  concluir(i: IndicePista, f: { readonly ecMm: number; readonly toleranciaMm: number }): boolean {
    const p = this.pistas[i];
    if (this.estado === 'contagem' || this.estado === 'resultado' || p.concluiu) return false;
    p.concluiu = true;
    p.relogioConclusaoS = this.relogioS;
    p.ecMm = f.ecMm;
    p.toleranciaMm = f.toleranciaMm;
    if (this.pistas.every((x) => x.concluiu)) this.encerrar();
    else {
      this.estado = 'janelaFinal';
      this.janelaRestanteS =
        this.cfg.modo === 'precisao'
          ? Math.max(0, this.cfg.params.limiteSegurancaS - this.relogioS)
          : this.cfg.params.janelaFinalS;
      if (this.janelaRestanteS <= 0) this.encerrar();
    }
    return true;
  }

  penalidades(i: IndicePista): number {
    return this.pistas[i].penalidades;
  }

  jaConcluiu(i: IndicePista): boolean {
    return this.pistas[i].concluiu;
  }

  /** Relógio (até a conclusão, se houver) mais as penalidades, em segundos. */
  tempoFinalS(i: IndicePista): number {
    const p = this.pistas[i];
    return (p.concluiu ? p.relogioConclusaoS : this.relogioS) + p.penalidades * this.cfg.params.penalidadeS;
  }

  private encerrar(): void {
    this.estado = 'resultado';
    const d = (i: IndicePista): Desempenho => ({
      concluiu: this.pistas[i].concluiu,
      tempoS: this.tempoFinalS(i),
      ecMm: this.pistas[i].ecMm,
      toleranciaMm: this.pistas[i].toleranciaMm,
    });
    this.resultado = decidir(this.cfg.modo, d(0), d(1), this.cfg.params, this.cfg.tRefS);
  }
}
