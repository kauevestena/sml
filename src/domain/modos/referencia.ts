/**
 * Corrida de referência — o "fantasma" calculado da SC-002 (spec 004, research §10). Simula um jogador
 * experiente: corre a `vCorrerMS`, finca a vante mais distante da faixa que ainda deixe a folga pedida sobre a
 * frente de colapso e atravessa abismos pelo trigonométrico, com os mesmos tempos de animação do jogo
 * (`tempos.ts`). A margem é o mínimo, entre os lances, de t_frente(ré) / t_leitura(ré) − 1.
 */
import { RECUO_FITA_M, type FaseCarregada } from '../fase/carregarFase.ts';
import { avaliarVante } from '../nivelamento/faixaValida.ts';
import type { Regras } from '../nivelamento/regras.ts';
import { TOLERANCIA_RN_M } from '../nivelamento/levantamento.ts';
import { NivelamentoFase } from '../nivelamento/secoes.ts';
import { duracaoLagartoS, TEMPOS_LANCE as T } from './tempos.ts';

const PX_POR_M = 16;
/** Lagartonho segue Romário a ~26 px atrás e lê o nível a 9 px dele (ControleLevantamento). */
const LAGARTO_ATRAS_M = 26 / PX_POR_M;
const LAGARTO_NIVEL_M = 9 / PX_POR_M;
const PASSO_M = 0.5;

export interface ConfigReferencia {
  readonly fase: FaseCarregada;
  readonly regras: Regras;
  readonly colapso: { readonly gracaS: number; readonly velocidadeMS: number };
  readonly vCorrerMS: number;
  readonly margemAlvo: number;
}

export interface EventoReferencia {
  /** Ponto protegido (ré) e quando a frente o alcança × quando o levantamento deixa de depender dele. */
  readonly x: number;
  readonly tFrente: number;
  readonly tEvento: number;
  readonly tipo: 'geometrico' | 'trigonometrico';
}

export interface ResultadoReferencia {
  readonly margem: number;
  readonly lances: number;
  readonly trigonometricos: number;
  readonly secoes: number;
  readonly tempoS: number;
  readonly eventos: readonly EventoReferencia[];
}

export function corridaReferencia(cfg: ConfigReferencia): ResultadoReferencia {
  const { fase, regras, colapso, vCorrerMS: V, margemAlvo } = cfg;
  const { def, perfil } = fase;
  const terreno = { perfil, obstaculos: def.obstaculos ?? [], obstrucoes: def.obstrucoesVisada ?? [] };
  const nf = new NivelamentoFase({
    terreno,
    regras,
    rns: def.rns,
    abismos: def.abismos ?? [],
    semente: 1,
    vCorrerPxQ: (V * PX_POR_M) / 60,
  });
  const x0 = def.limites.xMin;
  const tFrente = (x: number) => colapso.gracaS + (x - x0) / colapso.velocidadeMS;
  const eventos: EventoReferencia[] = [];
  let p = def.inicio.xRomario;
  let t = 0;
  let tAljava = 0;
  let tFim = 0;
  let trigonometricos = 0;

  for (;;) {
    const lev = nf.atual;
    if (lev.resultado) {
      if (nf.concluirSecao() === 'fim') break;
      continue;
    }
    if (eventos.length > 200) throw new Error('corrida de referência não termina');
    const re = lev.re.x;
    const fim = lev.cfg.rnFinal.x;
    const { intervalos } = lev.faixa;

    if (intervalos.length === 0) {
      // Abismo: Romário para junto à fita, troca para o prisma e arremessa; a estação vai à ré.
      const ab = lev.abismoAFrente();
      if (!ab) throw new Error(`referência sem saída a partir de x = ${re} m`);
      const xa = ab.x0 - RECUO_FITA_M - 0.3;
      t = Math.max(t + Math.abs(xa - p) / V, tAljava);
      p = xa;
      if (!lev.trocarEquipamento(p).ok) throw new Error(`troca recusada em x = ${p} m`);
      const zona = lev.zonaAlvo?.intervalos ?? [];
      if (zona.length === 0) throw new Error(`zona-alvo vazia a partir de x = ${re} m`);
      const ultima = zona.at(-1)!;
      const xPouso = ultima.x1 >= fim - 1e-6 ? fim : ultima.x1;
      const estacao = duracaoLagartoS(Math.abs(p - re) * PX_POR_M);
      const fimMedicao = t + Math.max(estacao, T.miraMinS + T.vooS) + T.medicaoS;
      eventos.push({ x: re, tFrente: tFrente(re), tEvento: fimMedicao, tipo: 'trigonometrico' });
      const m = lev.medirTrigonometrico(xPouso);
      if (!m.ok) throw new Error(`medição recusada: ${m.regra}`);
      trigonometricos++;
      t = fimMedicao;
      tAljava = fimMedicao + T.devolverS;
      tFim = fimMedicao + T.fechamentoS;
      continue;
    }

    // Lance geométrico: a vante mais distante com folga ≥ margemAlvo (ou a de maior folga).
    const candidatos: number[] = [];
    if (intervalos.at(-1)!.x1 >= fim - 1e-6) candidatos.push(fim);
    for (let i = intervalos.length - 1; i >= 0; i--) {
      const { x0: a, x1: b } = intervalos[i]!;
      // Perto da RN final o jogo finca sobre ela (TOLERANCIA_RN_M): esses pontos não são vantes distintas.
      for (let x = Math.min(b, fim); x >= a - 1e-9; x -= PASSO_M)
        if (Math.abs(x - fim) > TOLERANCIA_RN_M) candidatos.push(x);
    }
    let melhor: { v: number; tInstalar: number; tL: number; razao: number } | null = null;
    for (const v of candidatos) {
      const av = avaliarVante(terreno, regras, re, v, fim);
      if (!av.ok) continue;
      const tInstalar = Math.max(t + Math.abs(v - p) / V, tAljava);
      const tL = duracaoLagartoS(Math.abs(v - LAGARTO_ATRAS_M - (av.xNivel - LAGARTO_NIVEL_M)) * PX_POR_M);
      const razao = tFrente(re) / (tInstalar + tL + T.leituraVanteS);
      if (!melhor || razao > melhor.razao) melhor = { v, tInstalar, tL, razao };
      if (razao >= 1 + margemAlvo) {
        melhor = { v, tInstalar, tL, razao };
        break;
      }
    }
    if (!melhor) throw new Error(`nenhuma vante válida a partir de x = ${re} m`);
    const r = lev.instalar(melhor.v, 0, true);
    if (!r.ok) throw new Error(`instalação recusada em x = ${melhor.v} m: ${r.regra}`);
    const leitura = melhor.tInstalar + melhor.tL;
    eventos.push({ x: re, tFrente: tFrente(re), tEvento: leitura + T.leituraVanteS, tipo: 'geometrico' });
    t = melhor.tInstalar;
    p = melhor.v;
    tAljava = leitura + T.fimLeituraS + T.devolverS;
    tFim = leitura + T.fimLeituraS + T.fechamentoS;
  }

  return {
    margem: Math.min(...eventos.map((e) => e.tFrente / e.tEvento)) - 1,
    lances: nf.lancesTodos.length,
    trigonometricos,
    secoes: nf.secoes.length,
    tempoS: tFim,
    eventos,
  };
}

/**
 * Maior folga que a estratégia de referência consegue manter em todos os lances (bissecção sobre `margemAlvo`):
 * é a margem da fase para a SC-002. Devolve também a corrida correspondente.
 */
export function margemMaxima(cfg: Omit<ConfigReferencia, 'margemAlvo'>): ResultadoReferencia {
  const rodar = (alvo: number) => corridaReferencia({ ...cfg, margemAlvo: alvo });
  const cumpre = (r: ResultadoReferencia, alvo: number) => r.margem >= alvo - 1e-9;
  let lo = -0.95;
  let melhor = rodar(lo);
  if (!cumpre(melhor, lo)) return melhor;
  let hi = 5;
  for (let i = 0; i < 20; i++) {
    const meio = (lo + hi) / 2;
    const r = rodar(meio);
    if (cumpre(r, meio)) {
      lo = meio;
      melhor = r;
    } else hi = meio;
  }
  return melhor;
}
