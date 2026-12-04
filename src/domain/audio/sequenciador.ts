/**
 * Sequenciador (spec 008, FR-014): expande a partitura em eventos de nota com tempo em segundos, aplica
 * transposição, variação determinística por semente e laço sem emenda. Sem Web Audio nem Phaser: o sintetizador
 * só toca o que sai daqui.
 */
import { criarRng } from '../rng.ts';
import { hzDeMidi, notaNaEscala } from './escala.ts';
import type { Instrumento, Partitura, Voz } from './partitura.ts';
import { acordeCebolao, cordasDoCurso, cursoDaNota, rasquear } from './viola.ts';

export interface EventoNota {
  /** Início absoluto (s) no relógio de quem agenda. */
  readonly tS: number;
  readonly durS: number;
  readonly instrumento: Instrumento;
  readonly hz: number;
  readonly ganho: number;
  /** Dessintonia da corda (viola). */
  readonly cents: number;
  readonly duty: number;
  readonly ataque: 'ponteado' | 'rasqueado' | 'nota';
}

export interface OpcoesExpansao {
  /** Semitons somados a todas as alturas. */
  readonly transposicao: number;
  readonly semente: number;
  /** Número da volta do laço (a variação muda de volta para volta, de forma reprodutível). */
  readonly volta: number;
}

/** Atraso máximo (s) por "humanização" e variação máxima de ganho. */
const JITTER_MAX_S = 0.012;
const VARIACAO_GANHO = 0.1;
const ESPALHAMENTO_RASQUEADO_S = 0.04;

const mistura = (semente: number, volta: number) =>
  (Math.imul(semente | 0, 2654435761) ^ Math.imul(volta + 1, 40503)) >>> 0;

/** Eventos de uma volta, com `tS` relativo ao início da volta, em ordem de tempo. */
export function expandir(p: Partitura, op: OpcoesExpansao): EventoNota[] {
  const rng = criarRng(mistura(op.semente, op.volta));
  const segPorTempo = 60 / p.andamento;
  const eventos: EventoNota[] = [];

  const sorteio = () => ({
    atraso: rng.proximo() * JITTER_MAX_S,
    fator: 1 + rng.uniforme(-VARIACAO_GANHO, VARIACAO_GANHO),
  });

  const nota = (voz: Voz, t: number, d: number, midi: number, ataque: EventoNota['ataque']) => {
    const { atraso, fator } = sorteio();
    const tS = t * segPorTempo + atraso;
    const durS = d * segPorTempo;
    const ganho = voz.ganho * fator;
    const m = midi + op.transposicao;
    if (voz.instrumento === 'viola') {
      const curso = cursoDaNota(midi);
      for (const c of cordasDoCurso(curso, m)) {
        eventos.push({
          tS,
          durS,
          instrumento: 'viola',
          hz: hzDeMidi(c.midi),
          ganho: ganho / 2,
          cents: c.cents,
          duty: 0,
          ataque: 'ponteado',
        });
      }
    } else {
      eventos.push({
        tS,
        durS,
        instrumento: voz.instrumento,
        hz: hzDeMidi(m),
        ganho,
        cents: 0,
        duty: voz.duty ?? 0.25,
        ataque,
      });
    }
  };

  for (const voz of p.vozes) {
    for (const [t, d, midi] of voz.notas) {
      nota(voz, t, d, midi, 'nota');
      if (voz.harmonia) {
        const alvo = notaNaEscala(midi, p.tonica, p.escala, voz.harmonia === 'terca' ? -2 : -5);
        nota(voz, t, d, alvo, 'nota');
      }
    }
    for (const [t, d, raiz, qualidade, direcao] of voz.rasqueados ?? []) {
      const { atraso, fator } = sorteio();
      const ganho = (voz.ganho * fator) / 2;
      const acorde = acordeCebolao(raiz + op.transposicao, qualidade);
      for (const c of rasquear(acorde, direcao ?? 'baixo', ESPALHAMENTO_RASQUEADO_S)) {
        for (const corda of cordasDoCurso(c.curso, c.midi)) {
          eventos.push({
            tS: t * segPorTempo + atraso + c.atrasoS,
            durS: d * segPorTempo,
            instrumento: 'viola',
            hz: hzDeMidi(corda.midi),
            ganho,
            cents: corda.cents,
            duty: 0,
            ataque: 'rasqueado',
          });
        }
      }
    }
  }
  return eventos.sort((a, b) => a.tS - b.tS);
}

export interface OpcoesSequenciador {
  readonly semente: number;
  /** Instante (relógio de áudio, s) em que a faixa começa. */
  readonly inicioS: number;
  readonly transposicao?: number;
}

export class Sequenciador {
  private readonly p: Partitura;
  private readonly op: OpcoesSequenciador;
  private volta = 0;
  private fila: EventoNota[] = [];
  private i = 0;
  terminou = false;

  constructor(partitura: Partitura, op: OpcoesSequenciador) {
    this.p = partitura;
    this.op = op;
    this.carregarVolta();
  }

  get duracaoDaVoltaS(): number {
    return (this.p.compasso * this.p.compassos * 60) / this.p.andamento;
  }

  private carregarVolta(): void {
    const base = this.op.inicioS + this.volta * this.duracaoDaVoltaS;
    this.fila = expandir(this.p, {
      transposicao: this.op.transposicao ?? 0,
      semente: this.op.semente,
      volta: this.volta,
    }).map((e) => ({ ...e, tS: e.tS + base }));
    this.i = 0;
  }

  /** Eventos que começam antes de `ateS` e ainda não foram entregues, em ordem. */
  coletar(ateS: number): EventoNota[] {
    const saida: EventoNota[] = [];
    while (!this.terminou) {
      while (this.i < this.fila.length && this.fila[this.i]!.tS < ateS) saida.push(this.fila[this.i++]!);
      if (this.i < this.fila.length) break;
      // Volta esgotada: só passa para a próxima quando a janela já alcançou o seu início.
      const inicioProxima = this.op.inicioS + (this.volta + 1) * this.duracaoDaVoltaS;
      if (!this.p.laco) {
        this.terminou = true;
        break;
      }
      if (inicioProxima >= ateS) break;
      this.volta++;
      this.carregarVolta();
    }
    return saida;
  }
}
