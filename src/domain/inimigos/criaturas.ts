/**
 * Máquina de estados e simulação determinística das 8 criaturas do bestiário (spec 005, US1–US4, FR-001..FR-004).
 * Princípio VII e SC-001: nenhum animal morre — pisão e interações apenas enrolam ou afugentam (`fugindo`).
 */
import { SUB_POR_METRO, type Mundo } from '../terreno/mundo.ts';
import type { Perfil } from '../terreno/perfil.ts';
import { ehTipoCriatura, METADADOS_CRIATURA, type FichaCriaturaMeta, type TipoCriatura } from './catalogo.ts';
import { sofrerDano, type EntidadeComProps, type EstadoEpi } from './epi.ts';
import type { ParametrosInimigos } from './parametros.ts';

export const ESTADOS_CRIATURA = ['ativa', 'enrolada', 'rolando', 'carregada', 'fugindo', 'inativa'] as const;

export type EstadoCriatura = (typeof ESTADOS_CRIATURA)[number];
export type SubestadoCriatura =
  'patrulha' | 'pousado' | 'rasante' | 'voltando' | 'espreita' | 'investindo' | 'pausa';

export type CausaFuga = 'pisao' | 'tatu' | 'repelente' | 'disparada' | 'sobreviveu' | 'borda';

export interface Criatura {
  readonly id: string;
  readonly tipo: TipoCriatura;
  x: number;
  z: number;
  vx: number;
  vz: number;
  direcao: 1 | -1;
  estado: EstadoCriatura;
  subestado: SubestadoCriatura;
  readonly xOrigem: number;
  readonly zOrigem: number;
  readonly xMin: number | null;
  readonly xMax: number | null;
  tempoEstadoS: number;
  gracaToqueS: number;
  investidasRestantes: number;
  encontrada: boolean;
  readonly mirasPerturbadas: Set<number>;
}

export interface JogadorCriaturas {
  readonly xM: number;
  readonly zM: number;
  readonly vyPxQ: number;
  readonly noChao: boolean;
  readonly direcao: 1 | -1;
  readonly correndo: boolean;
  readonly emDisparada: boolean;
}

export interface ContextoPassoCriaturas {
  readonly dtS: number;
  readonly mundo: Mundo;
  readonly perfil: Perfil;
  readonly jogador: JogadorCriaturas;
  readonly epi: EstadoEpi;
  readonly xMiraRe: number | null;
  readonly xFrenteColapso: number | null;
}

export type EventoInimigos =
  | { readonly tipo: 'pisao'; readonly criaturaId: string; readonly especie: TipoCriatura }
  | { readonly tipo: 'chuteTatu'; readonly criaturaId: string; readonly direcao: 1 | -1 }
  | { readonly tipo: 'pegouTatu'; readonly criaturaId: string }
  | { readonly tipo: 'arremessouTatu'; readonly criaturaId: string; readonly direcao: 1 | -1 }
  | {
      readonly tipo: 'afugentou';
      readonly criaturaId: string;
      readonly especie: TipoCriatura;
      readonly causa: CausaFuga;
    }
  | {
      readonly tipo: 'perturbouPm';
      readonly criaturaId: string;
      readonly causa: 'tatu-bola' | 'saci';
      readonly xMira: number;
    }
  | {
      readonly tipo: 'dano';
      readonly criaturaId: string;
      readonly especie: TipoCriatura;
      readonly resultado: 'absorvido' | 'derrota';
    }
  | { readonly tipo: 'encontro'; readonly especie: TipoCriatura };

const MEIA_LARGURA_ROMARIO_M = 6 / 16;
const ALTURA_ROMARIO_M = 28 / 16;
const DURACAO_FUGA_S = 1.2;

export function criaturasDaFase(
  entidades: readonly EntidadeComProps[],
  perfil: Perfil,
  p: ParametrosInimigos,
): Criatura[] {
  const lista: Criatura[] = [];
  for (const e of entidades) {
    if (!ehTipoCriatura(e.tipo)) continue;
    const chao = perfil.z(e.x);
    const base = e.z ?? chao;
    if (base === null) continue;
    const zInicial =
      e.z !== undefined
        ? base
        : e.tipo === 'pernilongos'
          ? base + p.criaturas.pernilongos.alturaBaseM
          : e.tipo === 'marimbondos'
            ? base + p.criaturas.marimbondos.alturaCasaM
            : e.tipo === 'boitata'
              ? base + p.criaturas.boitata.alturaBaseM
              : base;
    const dirProp = e.props?.direcao;
    const direcao: 1 | -1 = dirProp === 1 || dirProp === -1 ? dirProp : -1;
    const xMin = typeof e.props?.xMin === 'number' ? e.props.xMin : null;
    const xMax = typeof e.props?.xMax === 'number' ? e.props.xMax : null;
    const subestado: SubestadoCriatura =
      e.tipo === 'quero-quero'
        ? 'pousado'
        : e.tipo === 'marimbondos' || e.tipo === 'mula-sem-cabeca'
          ? 'espreita'
          : 'patrulha';
    lista.push({
      id: `criatura-${lista.length}`,
      tipo: e.tipo,
      x: e.x,
      z: zInicial,
      vx: 0,
      vz: 0,
      direcao,
      estado: 'ativa',
      subestado,
      xOrigem: e.x,
      zOrigem: base,
      xMin,
      xMax,
      tempoEstadoS: 0,
      gracaToqueS: 0,
      investidasRestantes: e.tipo === 'mula-sem-cabeca' ? p.criaturas.mulaSemCabeca.investidas : 0,
      encontrada: false,
      mirasPerturbadas: new Set<number>(),
    });
  }
  return lista;
}

function fugir(c: Criatura, direcao?: 1 | -1): void {
  c.estado = 'fugindo';
  c.tempoEstadoS = 0;
  if (direcao !== undefined) c.direcao = direcao;
  c.vx = c.direcao * 4.5;
  c.vz = c.tipo === 'quero-quero' || c.tipo === 'pernilongos' || c.tipo === 'marimbondos' ? 4.2 : 2.6;
}

function sobrepoe(
  ax: number,
  az: number,
  aMeia: number,
  aAlt: number,
  bx: number,
  bz: number,
  bMeia: number,
  bAlt: number,
): boolean {
  return Math.abs(ax - bx) <= aMeia + bMeia && az < bz + bAlt && az + aAlt > bz;
}

/** Verifica bloqueio por parede sólida, barreira ativa, limite do mundo ou degrau íngreme. */
function bateParede(
  mundo: Mundo,
  xAtual: number,
  xNovo: number,
  zAtual: number,
  meta: FichaCriaturaMeta,
): boolean {
  const sentido = Math.sign(xNovo - xAtual);
  if (sentido === 0) return false;
  const xMinM = mundo.metrosDeX(mundo.xMin) + meta.meiaLarguraM;
  const xMaxM = mundo.metrosDeX(mundo.xMax) - meta.meiaLarguraM;
  if (xNovo < xMinM || xNovo > xMaxM) return true;

  const bordaAntes = (xAtual + sentido * meta.meiaLarguraM) * SUB_POR_METRO;
  const bordaDepois = (xNovo + sentido * meta.meiaLarguraM) * SUB_POR_METRO;
  const yPe = mundo.yDeZ(zAtual);
  const yTopo = mundo.yDeZ(zAtual + meta.alturaM);

  for (const pl of mundo.plataformas) {
    if (pl.atravessavel) continue;
    if (yTopo >= pl.yBase || yPe <= pl.yTopo) continue;
    if (sentido > 0 && bordaAntes <= pl.x0 + 1 && bordaDepois > pl.x0) return true;
    if (sentido < 0 && bordaAntes >= pl.x1 - 1 && bordaDepois < pl.x1) return true;
  }
  for (const b of mundo.barreiras) {
    if (!b.ativa) continue;
    if (sentido > 0 && bordaAntes <= b.x + 1 && bordaDepois > b.x) return true;
    if (sentido < 0 && bordaAntes >= b.x - 1 && bordaDepois < b.x) return true;
  }
  const zAdiante = mundo.perfil.z(xNovo + sentido * meta.meiaLarguraM);
  if (zAdiante !== null && zAdiante - zAtual > 0.45) return true;
  return false;
}

function avancarTatuRolando(
  c: Criatura,
  todas: readonly Criatura[],
  ctx: ContextoPassoCriaturas,
  p: ParametrosInimigos,
  eventos: EventoInimigos[],
): void {
  const meta = METADADOS_CRIATURA['tatu-bola'];
  const distTotal = p.criaturas.tatuBola.rolandoMS * ctx.dtS;
  const passos = Math.max(1, Math.ceil(distTotal / 0.25));
  const passoM = distTotal / passos;

  for (let i = 0; i < passos; i++) {
    if (c.estado !== 'rolando') break;
    const xCand = c.x + c.direcao * passoM;
    if (bateParede(ctx.mundo, c.x, xCand, c.z, meta)) {
      c.direcao = (c.direcao * -1) as 1 | -1;
      c.vx = c.direcao * p.criaturas.tatuBola.rolandoMS;
      continue;
    }
    const zChao = ctx.perfil.z(xCand);
    if (zChao === null) {
      // Edge case 2: empurrado para o abismo -> foge, nunca cai morto.
      fugir(c, (c.direcao * -1) as 1 | -1);
      eventos.push({ tipo: 'afugentou', criaturaId: c.id, especie: c.tipo, causa: 'borda' });
      break;
    }
    c.x = xCand;
    c.z = zChao;
    c.vx = c.direcao * p.criaturas.tatuBola.rolandoMS;

    // Perturba mira de ré se passar por ela (US2.3, FR-004).
    if (ctx.xMiraRe !== null && Math.abs(c.x - ctx.xMiraRe) <= p.criaturas.tatuBola.alcanceMiraM) {
      const chave = Math.round(ctx.xMiraRe * 1000);
      if (!c.mirasPerturbadas.has(chave)) {
        c.mirasPerturbadas.add(chave);
        eventos.push({
          tipo: 'perturbouPm',
          criaturaId: c.id,
          causa: 'tatu-bola',
          xMira: ctx.xMiraRe,
        });
      }
    }

    // Afugenta outras criaturas no caminho (US2.2, FR-003).
    for (const outra of todas) {
      if (outra === c || outra.estado !== 'ativa') continue;
      const mOutra = METADADOS_CRIATURA[outra.tipo];
      if (!mOutra.afugentadaPorTatu) continue;
      if (
        sobrepoe(
          c.x,
          c.z,
          meta.meiaLarguraM,
          meta.alturaM,
          outra.x,
          outra.z,
          mOutra.meiaLarguraM,
          mOutra.alturaM,
        )
      ) {
        fugir(outra, c.direcao);
        eventos.push({ tipo: 'afugentou', criaturaId: outra.id, especie: outra.tipo, causa: 'tatu' });
      }
    }
  }
}

function moverAtiva(
  c: Criatura,
  ctx: ContextoPassoCriaturas,
  p: ParametrosInimigos,
  eventos: EventoInimigos[],
): void {
  const { dtS, perfil, mundo, jogador, epi, xMiraRe } = ctx;
  const meta = METADADOS_CRIATURA[c.tipo];
  c.tempoEstadoS += dtS;

  switch (c.tipo) {
    case 'tatu-bola': {
      const xCand = c.x + c.direcao * p.criaturas.tatuBola.velocidadeMS * dtS;
      const xOlhar = xCand + c.direcao * meta.meiaLarguraM;
      const foraPatrulha = (c.xMin !== null && xCand < c.xMin) || (c.xMax !== null && xCand > c.xMax);
      const zOlhar = perfil.z(xOlhar);
      const zCand = perfil.z(xCand);
      if (foraPatrulha || zOlhar === null || zCand === null || bateParede(mundo, c.x, xCand, c.z, meta)) {
        c.direcao = (c.direcao * -1) as 1 | -1;
        c.vx = 0;
      } else {
        c.x = xCand;
        c.z = zCand;
        c.vx = c.direcao * p.criaturas.tatuBola.velocidadeMS;
      }
      break;
    }

    case 'quero-quero': {
      const cfg = p.criaturas.queroQuero;
      const distJog = Math.abs(jogador.xM - c.xOrigem);
      if (c.subestado === 'pousado') {
        c.x = c.xOrigem;
        c.z = c.zOrigem;
        if (distJog <= cfg.gatilhoM) {
          c.subestado = 'rasante';
          c.tempoEstadoS = 0;
          c.direcao = jogador.xM >= c.x ? 1 : -1;
        }
      } else if (c.subestado === 'rasante') {
        const alvoX = c.xOrigem + c.direcao * Math.min(cfg.gatilhoM, Math.max(3, distJog + 1.5));
        const dx = alvoX - c.x;
        const passo = cfg.rasanteMS * dtS;
        if (Math.abs(dx) <= passo) {
          c.x = alvoX;
          c.subestado = 'voltando';
          c.tempoEstadoS = 0;
        } else {
          c.x += Math.sign(dx) * passo;
        }
        const t = Math.min(1, c.tempoEstadoS / 0.8);
        const zSolo = perfil.z(c.x) ?? c.zOrigem;
        c.z = zSolo + 0.25 + Math.sin(t * Math.PI) * cfg.alturaVooM * 0.5;
      } else if (c.subestado === 'voltando') {
        const dx = c.xOrigem - c.x;
        const passo = cfg.rasanteMS * 0.85 * dtS;
        if (Math.abs(dx) <= passo) {
          c.x = c.xOrigem;
          c.z = c.zOrigem;
          c.subestado = 'pausa';
          c.tempoEstadoS = 0;
        } else {
          c.x += Math.sign(dx) * passo;
          c.direcao = dx >= 0 ? 1 : -1;
          const zSolo = perfil.z(c.x) ?? c.zOrigem;
          c.z = zSolo + cfg.alturaVooM * 0.65;
        }
      } else if (c.tempoEstadoS >= cfg.pausaS) {
        c.subestado = distJog <= cfg.gatilhoM ? 'rasante' : 'pousado';
        c.tempoEstadoS = 0;
        if (c.subestado === 'rasante') c.direcao = jogador.xM >= c.x ? 1 : -1;
      }
      break;
    }

    case 'formigueiro':
      break;

    case 'pernilongos': {
      const cfg = p.criaturas.pernilongos;
      const dist = Math.abs(jogador.xM - c.x);
      if (epi.repelenteRestanteS > 0 && dist <= cfg.gatilhoM) {
        const sentido: 1 | -1 = c.x >= jogador.xM ? 1 : -1;
        c.direcao = sentido;
        c.x += sentido * cfg.fugaMS * dtS;
        const zSolo = perfil.z(c.x) ?? c.zOrigem;
        c.z = zSolo + cfg.alturaBaseM + 0.6;
      } else if (dist <= cfg.gatilhoM) {
        const dx = jogador.xM - c.x;
        if (Math.abs(dx) > 0.05) {
          c.direcao = dx >= 0 ? 1 : -1;
          c.x += c.direcao * Math.min(Math.abs(dx), cfg.velocidadeMS * dtS);
        }
        const zSolo = perfil.z(c.x) ?? c.zOrigem;
        c.z =
          zSolo +
          cfg.alturaBaseM +
          cfg.amplitudeM * Math.sin(2 * Math.PI * cfg.frequenciaHz * c.tempoEstadoS);
      }
      break;
    }

    case 'marimbondos': {
      const cfg = p.criaturas.marimbondos;
      const distJog = Math.abs(jogador.xM - c.x);
      const distCasa = Math.abs(jogador.xM - c.xOrigem);
      if (epi.repelenteRestanteS > 0 && distJog <= cfg.gatilhoM + 2) {
        const sentido: 1 | -1 = c.x >= jogador.xM ? 1 : -1;
        c.direcao = sentido;
        c.x += sentido * cfg.fugaMS * dtS;
        c.z = (perfil.z(c.x) ?? c.zOrigem) + cfg.alturaCasaM;
        c.subestado = 'espreita';
      } else if (c.subestado === 'espreita') {
        if (distCasa <= cfg.gatilhoM) c.subestado = 'rasante';
      } else {
        if (distCasa > cfg.gatilhoM * 2) {
          const dx = c.xOrigem - c.x;
          const dz = c.zOrigem + cfg.alturaCasaM - c.z;
          const d = Math.hypot(dx, dz);
          if (d <= cfg.velocidadeMS * dtS) {
            c.x = c.xOrigem;
            c.z = c.zOrigem + cfg.alturaCasaM;
            c.subestado = 'espreita';
          } else {
            c.x += (dx / d) * cfg.velocidadeMS * dtS;
            c.z += (dz / d) * cfg.velocidadeMS * dtS;
          }
        } else {
          const alvoZ = jogador.zM + 0.8;
          const dx = jogador.xM - c.x;
          const dz = alvoZ - c.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.05) {
            c.direcao = dx >= 0 ? 1 : -1;
            const passo = Math.min(d, cfg.velocidadeMS * dtS);
            c.x += (dx / d) * passo;
            c.z += (dz / d) * passo;
          }
        }
      }
      break;
    }

    case 'saci': {
      const cfg = p.criaturas.saci;
      if (xMiraRe === null) break;
      const perto = Math.abs(jogador.xM - c.x) <= cfg.gatilhoM || Math.abs(xMiraRe - c.x) <= cfg.gatilhoM;
      if (!perto) break;
      const dx = xMiraRe - c.x;
      c.direcao = dx >= 0 ? 1 : -1;
      const passo = Math.min(Math.abs(dx), cfg.velocidadeMS * dtS);
      c.x += c.direcao * passo;
      const zSolo = perfil.z(c.x);
      if (zSolo !== null) c.z = zSolo;
      if (Math.abs(c.x - xMiraRe) <= cfg.alcanceMiraM) {
        eventos.push({
          tipo: 'perturbouPm',
          criaturaId: c.id,
          causa: 'saci',
          xMira: xMiraRe,
        });
        fugir(c, c.direcao);
      }
      break;
    }

    case 'boitata': {
      const cfg = p.criaturas.boitata;
      const limEsq = c.xMin ?? c.xOrigem - cfg.patrulhaM / 2;
      const limDir = c.xMax ?? c.xOrigem + cfg.patrulhaM / 2;
      const xCand = c.x + c.direcao * cfg.velocidadeMS * dtS;
      if (xCand < limEsq || xCand > limDir) c.direcao = (c.direcao * -1) as 1 | -1;
      else c.x = xCand;
      const zSolo = perfil.z(c.x) ?? c.zOrigem;
      c.z =
        zSolo + cfg.alturaBaseM + cfg.amplitudeM * Math.sin(2 * Math.PI * cfg.frequenciaHz * c.tempoEstadoS);
      break;
    }

    case 'mula-sem-cabeca': {
      const cfg = p.criaturas.mulaSemCabeca;
      const limEsq = c.xMin ?? c.xOrigem - cfg.arenaM / 2;
      const limDir = c.xMax ?? c.xOrigem + cfg.arenaM / 2;
      if (c.subestado === 'espreita') {
        if (Math.abs(jogador.xM - c.xOrigem) <= cfg.gatilhoM) {
          c.subestado = 'investindo';
          c.direcao = jogador.xM >= c.x ? 1 : -1;
          c.tempoEstadoS = 0;
        }
      } else if (c.subestado === 'investindo') {
        const xCand = c.x + c.direcao * cfg.velocidadeMS * dtS;
        const zCand = perfil.z(xCand);
        if (xCand <= limEsq || xCand >= limDir || zCand === null) {
          c.investidasRestantes--;
          if (c.investidasRestantes <= 0) {
            fugir(c, c.direcao);
            eventos.push({
              tipo: 'afugentou',
              criaturaId: c.id,
              especie: 'mula-sem-cabeca',
              causa: 'sobreviveu',
            });
          } else {
            c.direcao = (c.direcao * -1) as 1 | -1;
            c.subestado = 'pausa';
            c.tempoEstadoS = 0;
          }
        } else {
          c.x = xCand;
          c.z = zCand;
        }
      } else if (c.subestado === 'pausa' && c.tempoEstadoS >= cfg.pausaS) {
        c.subestado = 'investindo';
        c.tempoEstadoS = 0;
      }
      break;
    }
  }
}

export function passoCriaturas(
  criaturas: readonly Criatura[],
  ctx: ContextoPassoCriaturas,
  p: ParametrosInimigos,
): EventoInimigos[] {
  const eventos: EventoInimigos[] = [];
  const { dtS, jogador, epi, xFrenteColapso } = ctx;
  let jaCarregando = criaturas.some((c) => c.estado === 'carregada');

  for (const c of criaturas) {
    if (c.estado === 'inativa') continue;
    if (c.gracaToqueS > 0) c.gracaToqueS = Math.max(0, c.gracaToqueS - dtS);

    // Primeiro encontro desbloqueia a ficha no Bestiário (FR-009).
    if (!c.encontrada && Math.abs(jogador.xM - c.x) <= p.alcanceEncontroM) {
      c.encontrada = true;
      eventos.push({ tipo: 'encontro', especie: c.tipo });
    }

    // Alcançada pela frente de colapso: foge para frente/cima, nunca morre.
    if (
      c.estado !== 'fugindo' &&
      c.estado !== 'carregada' &&
      xFrenteColapso !== null &&
      c.x <= xFrenteColapso + 0.5
    ) {
      fugir(c, 1);
      eventos.push({ tipo: 'afugentou', criaturaId: c.id, especie: c.tipo, causa: 'borda' });
      continue;
    }

    if (c.estado === 'fugindo') {
      c.tempoEstadoS += dtS;
      c.x += c.vx * dtS;
      c.z += c.vz * dtS;
      if (c.tempoEstadoS >= DURACAO_FUGA_S) c.estado = 'inativa';
      continue;
    }

    if (c.estado === 'carregada') {
      if (!jogador.correndo || !epi.luvas) {
        c.estado = 'rolando';
        c.direcao = jogador.direcao;
        c.x = jogador.xM + jogador.direcao * 0.55;
        c.z = ctx.perfil.z(c.x) ?? jogador.zM;
        c.vx = c.direcao * p.criaturas.tatuBola.rolandoMS;
        c.gracaToqueS = p.criaturas.tatuBola.gracaChuteS;
        c.mirasPerturbadas.clear();
        jaCarregando = false;
        eventos.push({ tipo: 'arremessouTatu', criaturaId: c.id, direcao: c.direcao });
      } else {
        c.direcao = jogador.direcao;
        c.x = jogador.xM + jogador.direcao * 0.45;
        c.z = jogador.zM + 0.45;
        const meta = METADADOS_CRIATURA['tatu-bola'];
        for (const outra of criaturas) {
          if (outra === c || outra.estado !== 'ativa') continue;
          const mO = METADADOS_CRIATURA[outra.tipo];
          if (!mO.afugentadaPorTatu) continue;
          if (
            sobrepoe(c.x, c.z, meta.meiaLarguraM, meta.alturaM, outra.x, outra.z, mO.meiaLarguraM, mO.alturaM)
          ) {
            fugir(outra, jogador.direcao);
            fugir(c, (jogador.direcao * -1) as 1 | -1);
            jaCarregando = false;
            eventos.push({ tipo: 'afugentou', criaturaId: outra.id, especie: outra.tipo, causa: 'tatu' });
            break;
          }
        }
      }
      continue;
    }

    if (c.estado === 'enrolada') {
      c.tempoEstadoS += dtS;
      if (c.tempoEstadoS >= p.criaturas.tatuBola.enroladoS) {
        // Desenrola e corre para a toca sem causar dano (US2).
        fugir(c, c.direcao);
        continue;
      }
    } else if (c.estado === 'rolando') {
      avancarTatuRolando(c, criaturas, ctx, p, eventos);
      if (c.estado !== 'rolando') continue;
    } else {
      moverAtiva(c, ctx, p, eventos);
      if (c.estado !== 'ativa') continue;
    }

    // Colisão com Romário.
    const meta = METADADOS_CRIATURA[c.tipo];
    const tocou = sobrepoe(
      jogador.xM,
      jogador.zM,
      MEIA_LARGURA_ROMARIO_M,
      ALTURA_ROMARIO_M,
      c.x,
      c.z,
      meta.meiaLarguraM,
      meta.alturaM,
    );
    if (!tocou) continue;

    // Saci: nunca é pisável nem tira vida; dissipa em disparada (US3.2).
    if (c.tipo === 'saci') {
      if (jogador.emDisparada) {
        fugir(c, jogador.direcao);
        eventos.push({ tipo: 'afugentou', criaturaId: c.id, especie: 'saci', causa: 'disparada' });
      }
      continue;
    }

    // Tatu-bola enrolado parado: carregar com luvas + correr, ou chutar ao encostar (US2.2, US2.4).
    // Enquanto Romário ainda está subindo do quique do pisão (no ar com vy < 0), não chuta por acidente.
    if (c.tipo === 'tatu-bola' && c.estado === 'enrolada') {
      if (!jogador.noChao && jogador.vyPxQ < 0) continue;
      if (epi.luvas && jogador.correndo && !jaCarregando) {
        c.estado = 'carregada';
        c.tempoEstadoS = 0;
        jaCarregando = true;
        eventos.push({ tipo: 'pegouTatu', criaturaId: c.id });
      } else {
        const dirChute: 1 | -1 = c.x >= jogador.xM ? 1 : -1;
        c.estado = 'rolando';
        c.direcao = dirChute;
        c.vx = dirChute * p.criaturas.tatuBola.rolandoMS;
        c.gracaToqueS = p.criaturas.tatuBola.gracaChuteS;
        c.mirasPerturbadas.clear();
        eventos.push({ tipo: 'chuteTatu', criaturaId: c.id, direcao: dirChute });
      }
      continue;
    }

    // Pisão por cima em criaturas pisáveis (tatu-bola ativo/rolando ou quero-quero ativo).
    const podePisar =
      meta.pisavel &&
      (c.estado === 'ativa' || (c.tipo === 'tatu-bola' && c.estado === 'rolando' && c.gracaToqueS <= 0));
    const descendoPorCima = !jogador.noChao && jogador.vyPxQ > 0 && jogador.zM >= c.z + meta.alturaM * 0.3;
    if (podePisar && descendoPorCima) {
      eventos.push({ tipo: 'pisao', criaturaId: c.id, especie: c.tipo });
      if (c.tipo === 'tatu-bola') {
        c.estado = 'enrolada';
        c.vx = 0;
        c.tempoEstadoS = 0;
        c.gracaToqueS = 0;
      } else {
        fugir(c, c.x >= jogador.xM ? 1 : -1);
        eventos.push({ tipo: 'afugentou', criaturaId: c.id, especie: c.tipo, causa: 'pisao' });
      }
      continue;
    }

    // Durante a graça logo após chutar/arremessar, a bola não fere quem chutou.
    if (c.gracaToqueS > 0) continue;

    // Com repelente ativo, pernilongos e marimbondos fogem e não causam dano (US4.3).
    if (meta.afugentadaPorRepelente && epi.repelenteRestanteS > 0) continue;

    const resultado = sofrerDano(epi, p);
    if (resultado !== 'ignorado') {
      eventos.push({ tipo: 'dano', criaturaId: c.id, especie: c.tipo, resultado });
    }
  }

  return eventos;
}
