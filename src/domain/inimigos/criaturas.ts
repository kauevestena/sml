/**
 * Criaturas do Mundo 1 (spec 005, FR-001–FR-003, research §3): criação a partir das entidades da fase e máquinas
 * de estado por tipo, em metros e segundos. Nenhum animal morre: quem é afugentado foge e sai de cena (SC-001).
 */
import type { Perfil } from '../terreno/perfil.ts';
import { ehTipoCriatura, type ParametrosBestiario, type TipoCriatura } from './parametros.ts';

export type EstadoCriatura =
  | 'ativa'
  | 'enrolada'
  | 'rolando'
  | 'carregada'
  | 'rasante'
  | 'voltando'
  | 'perseguindo'
  | 'afastada'
  | 'oculta'
  | 'fugindo'
  | 'dissipada'
  | 'investindo'
  | 'pausa'
  | 'fora';

export interface Criatura {
  readonly id: string;
  readonly tipo: TipoCriatura;
  estado: EstadoCriatura;
  /** Centro horizontal e base da caixa de colisão (m). */
  x: number;
  z: number;
  dir: 1 | -1;
  /** Tempo no estado atual (s). */
  t: number;
  /** Origem: ninho, casa, toca. */
  readonly x0: number;
  readonly z0: number;
  /** Fim da trilha (saúvas) ou ponto auxiliar do movimento (rasante). */
  x1: number;
  /** x da última mira perturbada (uma vez por mira). */
  perturbouEm: number | null;
  /** Tempo restante (s) em que a bola ignora o contato de Romário (após enrolar ou ser arremessada). */
  gracaS: number;
  /** Investidas que a Mula-sem-cabeça ainda fará antes de ir embora. */
  investidas: number;
}

export interface EntidadeCriatura {
  readonly tipo: string;
  readonly x: number;
  readonly z?: number;
  readonly props?: Readonly<Record<string, unknown>>;
}

export interface ContextoCriaturas {
  readonly perfil: Perfil;
  readonly xMin: number;
  readonly xMax: number;
  readonly romario: {
    readonly x: number;
    readonly z: number;
    readonly dir: 1 | -1;
    readonly disparada: boolean;
  };
  readonly repelente: boolean;
  /** Mira de ré que espera a próxima leitura (alvo do Saci, perturbável pela bola). */
  readonly xMiraEmEspera: number | null;
  /** Obstáculos sólidos (plataformas e barreiras ativas) que barram o tatu; ausente = só o perfil e os limites. */
  readonly obstaculos?: readonly Obstaculo[];
}

/** Retângulo sólido em metros; barreira = `x0 === x1` com `zBase = -Infinity` e `zTopo = Infinity`. */
export interface Obstaculo {
  readonly x0: number;
  readonly x1: number;
  readonly zBase: number;
  readonly zTopo: number;
}

export type EventoCriatura =
  | { readonly tipo: 'perturbou'; readonly id: string; readonly x: number }
  | { readonly tipo: 'afugentou'; readonly id: string; readonly alvo: string }
  | { readonly tipo: 'caiuNaLacuna'; readonly id: string }
  | { readonly tipo: 'sobreviveu'; readonly id: string };

export interface CaixaColisao {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

/** Altura de voo padrão de nuvens e enxames (acima do chão, m). */
const ALTURA_NUVEM_M = 1.2;
const ALTURA_CASA_M = 2.5;
const TEMPO_SAIR_S = 3;

export function criarCriaturas(
  entidades: readonly EntidadeCriatura[],
  perfil: Perfil,
  _p?: ParametrosBestiario,
): Criatura[] {
  const lista: Criatura[] = [];
  entidades.forEach((e, i) => {
    if (!ehTipoCriatura(e.tipo)) return;
    const chao = perfil.z(e.x) ?? 0;
    const voa = e.tipo === 'pernilongos' || e.tipo === 'marimbondos';
    const z = e.z ?? (voa ? chao + (e.tipo === 'marimbondos' ? ALTURA_CASA_M : ALTURA_NUVEM_M) : chao);
    const ate = typeof e.props?.ate === 'number' ? e.props.ate : e.x + 4;
    lista.push({
      id: `${e.tipo}-${i}`,
      tipo: e.tipo,
      estado: e.tipo === 'saci' ? 'oculta' : 'ativa',
      x: e.x,
      z,
      dir: -1,
      t: 0,
      x0: e.x,
      z0: z,
      x1: e.tipo === 'formigueiro' ? ate : e.x,
      perturbouEm: null,
      gracaS: 0,
      investidas: 0,
    });
  });
  return lista;
}

export function caixaColisao(c: Criatura, p: ParametrosBestiario): CaixaColisao {
  const q = p.criaturas[c.tipo];
  if (c.tipo === 'formigueiro') return { x0: c.x0, x1: c.x1, z0: c.z, z1: c.z + q.altura };
  return { x0: c.x - q.largura / 2, x1: c.x + q.largura / 2, z0: c.z, z1: c.z + q.altura };
}

export const ativaEmCena = (c: Criatura): boolean =>
  c.estado !== 'oculta' && c.estado !== 'fugindo' && c.estado !== 'dissipada' && c.estado !== 'fora';

const sinal = (v: number, padrao: 1 | -1): 1 | -1 => (v > 0 ? 1 : v < 0 ? -1 : padrao);
/** Degrau mais alto que isto (m) barra o tatu como se fosse parede. */
const DEGRAU_MAX_M = 0.45;
const sobrepoe = (a: CaixaColisao, b: CaixaColisao) =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;

/**
 * O tatu, ao ir de `xAtual` a `xNovo`, bate em obstáculo sólido (plataforma, barreira) ou em degrau íngreme?
 * Só conta o que cruza a borda da frente neste passo e se sobrepõe à altura do corpo.
 */
function bateEmObstaculo(
  ctx: ContextoCriaturas,
  c: Criatura,
  xAtual: number,
  xNovo: number,
  meia: number,
  altura: number,
): boolean {
  const sentido = Math.sign(xNovo - xAtual);
  if (sentido === 0) return false;
  const antes = xAtual + sentido * meia;
  const depois = xNovo + sentido * meia;
  for (const o of ctx.obstaculos ?? []) {
    if (c.z + altura <= o.zBase || c.z >= o.zTopo) continue;
    if (sentido > 0 && antes <= o.x0 && depois > o.x0) return true;
    if (sentido < 0 && antes >= o.x1 && depois < o.x1) return true;
  }
  const adiante = ctx.perfil.z(depois);
  return adiante !== null && adiante - c.z > DEGRAU_MAX_M;
}

function mudar(c: Criatura, estado: EstadoCriatura): void {
  c.estado = estado;
  c.t = 0;
}

/** Afugenta (nunca mata): foge para longe de `xDe`. */
export function afugentar(c: Criatura, xDe: number): void {
  c.dir = sinal(c.x - xDe, c.dir);
  mudar(c, 'fugindo');
}

/** Chuta a bola do tatu na direção `dir`. */
export function chutar(c: Criatura, dir: 1 | -1): void {
  c.dir = dir;
  c.perturbouEm = null;
  mudar(c, 'rolando');
}

function tatu(
  c: Criatura,
  ctx: ContextoCriaturas,
  todas: readonly Criatura[],
  p: ParametrosBestiario,
  dt: number,
) {
  const q = p.criaturas.tatu;
  const eventos: EventoCriatura[] = [];
  const meia = q.largura / 2;
  if (c.gracaS > 0) c.gracaS = Math.max(0, c.gracaS - dt);
  switch (c.estado) {
    case 'ativa': {
      const nx = c.x + c.dir * q.velocidadeMS * dt;
      const frente = nx + c.dir * meia;
      const bloqueado =
        ctx.perfil.z(frente) === null ||
        frente <= ctx.xMin + 0.1 ||
        frente >= ctx.xMax - 0.1 ||
        Math.abs(nx - c.x0) > q.raioPatrulhaM ||
        bateEmObstaculo(ctx, c, c.x, nx, meia, q.altura);
      if (bloqueado) c.dir = c.dir === 1 ? -1 : 1;
      else {
        c.x = nx;
        c.z = ctx.perfil.z(nx) ?? c.z;
      }
      break;
    }
    case 'enrolada':
      if (c.t >= q.enroladoS) afugentar(c, ctx.romario.x);
      break;
    case 'rolando': {
      if (c.t >= q.rolarS) {
        mudar(c, 'enrolada');
        break;
      }
      const antes = c.x;
      let nx = c.x + c.dir * q.rolarMS * dt;
      if (nx - meia <= ctx.xMin || nx + meia >= ctx.xMax) {
        c.dir = c.dir === 1 ? -1 : 1;
        nx = Math.min(ctx.xMax - meia, Math.max(ctx.xMin + meia, nx));
      } else if (bateEmObstaculo(ctx, c, c.x, nx, meia, q.altura)) {
        c.dir = c.dir === 1 ? -1 : 1;
        nx = c.x;
      }
      const chao = ctx.perfil.z(nx);
      if (chao === null) {
        c.x = nx;
        mudar(c, 'fugindo');
        eventos.push({ tipo: 'caiuNaLacuna', id: c.id });
        break;
      }
      c.x = nx;
      c.z = chao;
      // Afugenta os animais de chão no caminho.
      const minha = caixaColisao(c, p);
      for (const o of todas) {
        if (o === c || !ativaEmCena(o) || o.estado === 'carregada') continue;
        if (o.tipo !== 'tatu' && o.tipo !== 'queroquero') continue;
        if (o.tipo === 'queroquero' && o.estado !== 'ativa') continue;
        if (sobrepoe(minha, caixaColisao(o, p))) {
          afugentar(o, c.x);
          eventos.push({ tipo: 'afugentou', id: c.id, alvo: o.id });
        }
      }
      const m = ctx.xMiraEmEspera;
      if (
        m !== null &&
        c.perturbouEm !== m &&
        Math.min(antes, c.x) - meia <= m &&
        Math.max(antes, c.x) + meia >= m
      ) {
        c.perturbouEm = m;
        eventos.push({ tipo: 'perturbou', id: c.id, x: m });
      }
      break;
    }
    case 'carregada':
      c.x = ctx.romario.x + ctx.romario.dir * 0.5;
      c.z = ctx.romario.z + 0.7;
      break;
    case 'fugindo':
      c.x += c.dir * q.fugirMS * dt;
      c.z = ctx.perfil.z(c.x) ?? c.z - 2 * dt;
      if (c.t >= TEMPO_SAIR_S) mudar(c, 'fora');
      break;
  }
  return eventos;
}

function queroquero(c: Criatura, ctx: ContextoCriaturas, p: ParametrosBestiario, dt: number) {
  const q = p.criaturas.queroquero;
  const chao = (x: number) => ctx.perfil.z(x) ?? c.z0;
  switch (c.estado) {
    case 'ativa':
      c.x = c.x0;
      c.z = chao(c.x0);
      if (c.t >= q.descansoS && Math.abs(ctx.romario.x - c.x0) <= q.alertaM) {
        c.dir = sinal(ctx.romario.x - c.x0, c.dir);
        c.x1 = ctx.romario.x + c.dir * 3;
        mudar(c, 'rasante');
      }
      break;
    case 'rasante': {
      // Sobe do ninho, mergulha até a altura de Romário sobre onde ele estava e sobe de novo.
      const s = Math.min(1, c.t / q.rasanteS);
      if (s < 0.25) {
        c.x = c.x0;
        c.z = chao(c.x0) + q.alturaVooM * (s / 0.25);
      } else {
        const u = (s - 0.25) / 0.75;
        c.x = c.x0 + (c.x1 - c.x0) * u;
        c.z = chao(c.x) + q.alturaVooM - (q.alturaVooM - 0.4) * Math.sin(Math.PI * u);
      }
      if (s >= 1) mudar(c, 'voltando');
      break;
    }
    case 'voltando': {
      const s = Math.min(1, c.t / q.voltaS);
      c.x = c.x1 + (c.x0 - c.x1) * s;
      c.z = chao(c.x) + q.alturaVooM * (1 - s);
      if (s >= 1) {
        c.x = c.x0;
        mudar(c, 'ativa');
      }
      break;
    }
    case 'fugindo':
      c.x += c.dir * q.fugirMS * dt;
      c.z += 3 * dt;
      if (c.t >= TEMPO_SAIR_S) mudar(c, 'fora');
      break;
  }
}
/** Fuga comum a quem não tem animação própria: afasta-se, sobe um pouco e sai de cena (nunca morre — SC-001). */
function fugir(c: Criatura, ctx: ContextoCriaturas, velocidadeMS: number, dt: number, voa = false): void {
  c.x += c.dir * velocidadeMS * dt;
  c.z = voa ? c.z + 1.5 * dt : (ctx.perfil.z(c.x) ?? c.z + 1.5 * dt);
  if (c.t >= TEMPO_SAIR_S) mudar(c, 'fora');
}

function boitata(c: Criatura, ctx: ContextoCriaturas, p: ParametrosBestiario, dt: number) {
  const q = p.criaturas.boitata;
  if (c.estado === 'fugindo') {
    fugir(c, ctx, q.fugirMS, dt, true);
    return;
  }
  const meia = q.patrulhaM / 2;
  const nx = c.x + c.dir * q.velocidadeMS * dt;
  if (nx < c.x0 - meia || nx > c.x0 + meia) c.dir = c.dir === 1 ? -1 : 1;
  else c.x = nx;
  // Serpente de fogo: trajetória ondulada acima do chão.
  const chao = ctx.perfil.z(c.x) ?? c.z0;
  c.z = chao + q.alturaBaseM + q.amplitudeM * Math.sin(2 * Math.PI * q.frequenciaHz * c.t);
}

function mula(c: Criatura, ctx: ContextoCriaturas, p: ParametrosBestiario, dt: number): EventoCriatura[] {
  const q = p.criaturas.mula;
  const eventos: EventoCriatura[] = [];
  const r = ctx.romario;
  switch (c.estado) {
    case 'ativa': // espreita
      if (Math.abs(r.x - c.x0) <= q.gatilhoM) {
        c.investidas = q.investidas;
        c.dir = sinal(r.x - c.x, c.dir);
        mudar(c, 'investindo');
      }
      break;
    case 'investindo': {
      const nx = c.x + c.dir * q.velocidadeMS * dt;
      const zc = ctx.perfil.z(nx);
      const lim = q.arenaM / 2;
      if (nx <= c.x0 - lim || nx >= c.x0 + lim || zc === null) {
        c.x = Math.min(c.x0 + lim, Math.max(c.x0 - lim, c.x));
        c.investidas -= 1;
        if (c.investidas <= 0) {
          c.dir = sinal(c.x - r.x, c.dir);
          mudar(c, 'fugindo');
          eventos.push({ tipo: 'sobreviveu', id: c.id });
        } else {
          c.dir = c.dir === 1 ? -1 : 1;
          mudar(c, 'pausa');
        }
      } else {
        c.x = nx;
        c.z = zc;
      }
      break;
    }
    case 'pausa':
      if (c.t >= q.pausaS) mudar(c, 'investindo');
      break;
    case 'fugindo':
      fugir(c, ctx, q.fugirMS, dt);
      break;
  }
  return eventos;
}

function nuvem(c: Criatura, ctx: ContextoCriaturas, p: ParametrosBestiario, dt: number) {
  const ehPernilongo = c.tipo === 'pernilongos';
  const q = ehPernilongo ? p.criaturas.pernilongos : p.criaturas.marimbondos;
  const gatilho = ehPernilongo ? p.criaturas.pernilongos.alcanceM : p.criaturas.marimbondos.gatilhoM;
  const r = ctx.romario;
  const mover = (xa: number, za: number, v: number) => {
    const dx = xa - c.x;
    const dz = za - c.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-6) return d;
    const passo = Math.min(d, v * dt);
    c.x += (dx / d) * passo;
    c.z += (dz / d) * passo;
    return d;
  };
  switch (c.estado) {
    case 'ativa':
      c.x = c.x0 + 0.4 * Math.sin(c.t * 2);
      c.z = c.z0 + 0.15 * Math.sin(c.t * 3);
      if (!ctx.repelente && Math.abs(r.x - c.x0) <= gatilho) mudar(c, 'perseguindo');
      break;
    case 'perseguindo':
      if (ctx.repelente) {
        mudar(c, 'afastada');
        break;
      }
      if (Math.abs(r.x - c.x0) > q.desistirM) {
        mudar(c, 'voltando');
        break;
      }
      // Voo lento e ondulado em direção ao tronco de Romário.
      mover(r.x, r.z + 0.4 + 0.3 * Math.sin(c.t * 5), q.velocidadeMS);
      break;
    case 'afastada':
      c.x += sinal(c.x - r.x, 1) * q.fugirMS * dt;
      c.z = Math.min(c.z + 0.5 * dt, c.z0 + 2);
      if (!ctx.repelente) mudar(c, Math.abs(r.x - c.x0) <= gatilho ? 'perseguindo' : 'voltando');
      break;
    case 'fugindo':
      fugir(c, ctx, q.fugirMS, dt, true);
      break;
    case 'voltando':
      if (mover(c.x0, c.z0, q.velocidadeMS) <= 0.05) mudar(c, 'ativa');
      else if (!ctx.repelente && Math.abs(r.x - c.x0) <= gatilho) mudar(c, 'perseguindo');
      break;
  }
}

function saci(c: Criatura, ctx: ContextoCriaturas, p: ParametrosBestiario, dt: number) {
  const q = p.criaturas.saci;
  const eventos: EventoCriatura[] = [];
  switch (c.estado) {
    case 'oculta':
      if (ctx.romario.x > c.x0) mudar(c, 'ativa');
      break;
    case 'ativa': {
      const alvo = ctx.xMiraEmEspera;
      if (alvo === null) break;
      const d = alvo - c.x;
      c.dir = sinal(d, c.dir);
      c.x += c.dir * Math.min(Math.abs(d), q.velocidadeMS * dt);
      c.z = ctx.perfil.z(c.x) ?? c.z;
      if (Math.abs(alvo - c.x) <= 0.3) {
        eventos.push({ tipo: 'perturbou', id: c.id, x: alvo });
        mudar(c, 'dissipada');
      }
      break;
    }
    case 'dissipada':
      if (c.t >= 1.5) mudar(c, 'fora');
      break;
  }
  return eventos;
}

/** Avança todas as criaturas um passo de `dt` s; devolve os eventos. */
export function atualizarCriaturas(
  criaturas: Criatura[],
  ctx: ContextoCriaturas,
  p: ParametrosBestiario,
  dt: number,
): EventoCriatura[] {
  const eventos: EventoCriatura[] = [];
  for (const c of criaturas) {
    if (c.estado === 'fora') continue;
    c.t += dt;
    switch (c.tipo) {
      case 'tatu':
        eventos.push(...tatu(c, ctx, criaturas, p, dt));
        break;
      case 'queroquero':
        queroquero(c, ctx, p, dt);
        break;
      case 'pernilongos':
      case 'marimbondos':
        nuvem(c, ctx, p, dt);
        break;
      case 'saci':
        eventos.push(...saci(c, ctx, p, dt));
        break;
      case 'boitata':
        boitata(c, ctx, p, dt);
        break;
      case 'mula':
        eventos.push(...mula(c, ctx, p, dt));
        break;
      case 'formigueiro':
        break;
    }
  }
  return eventos;
}

/** Tipos de criatura em cena a até `raio` m de Romário (primeiro encontro — FR-009). */
export function encontradas(
  criaturas: readonly Criatura[],
  romario: { readonly x: number; readonly z: number },
  raio: number,
): TipoCriatura[] {
  const tipos = new Set<TipoCriatura>();
  for (const c of criaturas) {
    if (!ativaEmCena(c)) continue;
    const xc = c.tipo === 'formigueiro' ? Math.min(c.x1, Math.max(c.x0, romario.x)) : c.x;
    if (Math.abs(xc - romario.x) <= raio) tipos.add(c.tipo);
  }
  return [...tipos];
}
