/**
 * Controlador cinemático do personagem, estilo platformer clássico de 16 bits (spec 001, FR-002..FR-006).
 * Um chamado de `passo` = 1 quadro de 1/60 s. Estado em ponto fixo (1/256 px); determinístico.
 */
import { encontrarPiso, moverHorizontal, resolverTeto, type Corpo } from '../terreno/colisao.ts';
import type { Mundo } from '../terreno/mundo.ts';
import { SUB, type ParametrosFixos } from './parametros.ts';

export interface Entrada {
  readonly mover: -1 | 0 | 1;
  readonly baixo: boolean;
  /** Botão de pulo segurado neste quadro. */
  readonly pular: boolean;
  /** Botão de pulo apertado neste quadro (borda). */
  readonly pularPressionado: boolean;
  readonly correr: boolean;
}

export const ENTRADA_NEUTRA: Entrada = {
  mover: 0,
  baixo: false,
  pular: false,
  pularPressionado: false,
  correr: false,
};

export type EventoFisica = 'pulou' | 'aterrissou' | 'caiuNaLacuna' | 'bateuCabeca';

export type EstadoAnimacao =
  'parado' | 'andando' | 'correndo' | 'disparada' | 'derrapando' | 'subindo' | 'caindo';

export interface EstadoJogador {
  /** Centro horizontal (subpixels). */
  x: number;
  /** Pé (subpixels, y para baixo). */
  y: number;
  vx: number;
  vy: number;
  noChao: boolean;
  apoio: 'terreno' | 'plataforma' | null;
  apoioAtravessavel: boolean;
  direcao: 1 | -1;
  medidorDisparada: number;
  quadrosCoyote: number;
  quadrosBufferPulo: number;
  /** Subindo num pulo com o botão segurado (gravidade reduzida). */
  pulando: boolean;
  /** Quadros restantes ignorando plataformas atravessáveis (descida). */
  quadrosAtravessar: number;
  /** Já emitiu "caiuNaLacuna" (até reposicionar). */
  caiu: boolean;
  estado: EstadoAnimacao;
}

/** Cria o personagem em x (m). Sem z, fica de pé no terreno; com z (m), fica no ar nessa cota. */
export function criarEstado(mundo: Mundo, xMetros: number, zMetros?: number): EstadoJogador {
  const x = mundo.xDeMetros(xMetros);
  let y: number;
  let noChao: boolean;
  if (zMetros === undefined) {
    const chao = mundo.chaoY(x);
    if (chao === null) throw new Error(`Sem terreno em x = ${xMetros} m para posicionar o personagem.`);
    y = chao;
    noChao = true;
  } else {
    y = mundo.yDeZ(zMetros);
    noChao = false;
  }
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    noChao,
    apoio: noChao ? 'terreno' : null,
    apoioAtravessavel: false,
    direcao: 1,
    medidorDisparada: 0,
    quadrosCoyote: 0,
    quadrosBufferPulo: 0,
    pulando: false,
    quadrosAtravessar: 0,
    caiu: false,
    estado: noChao ? 'parado' : 'caindo',
  };
}

const aproximar = (valor: number, alvo: number, passoMax: number) =>
  valor < alvo ? Math.min(valor + passoMax, alvo) : Math.max(valor - passoMax, alvo);

function velocidadeDePulo(p: ParametrosFixos, velX: number): number {
  for (const faixa of p.puloVelInicial) if (velX <= faixa.velXAte) return faixa.vy;
  return p.puloVelInicial[p.puloVelInicial.length - 1]!.vy;
}

const QUADROS_ATRAVESSAR = 12;

/** Avança um quadro. Muta `e` e devolve os eventos do quadro. */
export function passo(e: EstadoJogador, ent: Entrada, p: ParametrosFixos, mundo: Mundo): EventoFisica[] {
  const eventos: EventoFisica[] = [];

  // Temporizadores de entrada.
  if (ent.pularPressionado) e.quadrosBufferPulo = p.bufferPuloQuadros;
  else if (e.quadrosBufferPulo > 0) e.quadrosBufferPulo--;
  if (e.quadrosAtravessar > 0) e.quadrosAtravessar--;

  // Velocidade horizontal.
  const dir = ent.mover;
  let vMax = ent.correr
    ? e.medidorDisparada >= p.disparadaQuadros
      ? p.disparadaVelMax
      : p.correrVelMax
    : p.andarVelMax;
  if (e.noChao && e.apoio === 'terreno' && dir !== 0) {
    const greide = mundo.greide(e.x) ?? 0;
    if (greide !== 0) {
      const subindo = Math.sign(greide) === dir;
      const fator = subindo ? 1 - p.fatorSubida * Math.abs(greide) : 1 + p.fatorDescida * Math.abs(greide);
      vMax = Math.max(1, Math.trunc(vMax * fator));
    }
  }

  let derrapando = false;
  if (dir !== 0) {
    e.direcao = dir;
    if (e.vx !== 0 && Math.sign(e.vx) !== dir) {
      e.vx = aproximar(e.vx, 0, e.noChao ? p.derrapagem : p.aceleracaoAr);
      derrapando = e.noChao;
    } else if (Math.abs(e.vx) < vMax) {
      e.vx = aproximar(e.vx, dir * vMax, e.noChao ? p.aceleracaoChao : p.aceleracaoAr);
    } else if (Math.abs(e.vx) > vMax && e.noChao) {
      e.vx = aproximar(e.vx, dir * vMax, p.atritoChao);
    }
  } else if (e.noChao) {
    e.vx = aproximar(e.vx, 0, p.atritoChao);
  }

  // Medidor de disparada: enche correndo no chão na velocidade de corrida; esvazia caso contrário.
  if (e.noChao) {
    const correndoNoMaximo =
      ent.correr && dir !== 0 && Math.sign(e.vx) === dir && Math.abs(e.vx) >= p.correrVelMax;
    e.medidorDisparada = correndoNoMaximo
      ? Math.min(p.disparadaQuadros, e.medidorDisparada + 1)
      : Math.max(0, e.medidorDisparada - 2);
  }

  // Pulo, coyote time, jump buffer e descida de plataforma atravessável.
  const podePular = e.noChao || e.quadrosCoyote > 0;
  if (!e.noChao && e.quadrosCoyote > 0) e.quadrosCoyote--;
  if (e.noChao && e.apoioAtravessavel && ent.baixo && ent.pularPressionado) {
    e.quadrosAtravessar = QUADROS_ATRAVESSAR;
    e.quadrosBufferPulo = 0;
    e.quadrosCoyote = 0;
    e.noChao = false;
    e.apoio = null;
  } else if (e.quadrosBufferPulo > 0 && podePular) {
    e.vy = velocidadeDePulo(p, Math.abs(e.vx));
    e.quadrosBufferPulo = 0;
    e.quadrosCoyote = 0;
    e.pulando = true;
    e.noChao = false;
    e.apoio = null;
    eventos.push('pulou');
  }
  if (!ent.pular || e.vy >= 0) e.pulando = false;

  // Gravidade (reduzida enquanto sobe segurando o pulo).
  if (!e.noChao) {
    const g = e.pulando && e.vy < 0 ? p.gravidadeSegurando : p.gravidade;
    e.vy = Math.min(e.vy + g, p.quedaMax);
  }

  // Movimento e colisão: primeiro X, depois Y.
  const corpo: Corpo = { x: e.x, y: e.y, meiaLargura: p.meiaLargura, altura: p.altura };
  const toleranciaDegrau = Math.ceil(p.meiaLargura * p.greideMaxCaminhavel) + SUB;
  if (moverHorizontal(mundo, corpo, e.vx, toleranciaDegrau)) e.vx = 0;

  const estavaNoChao = e.noChao;
  const yAnterior = corpo.y;
  let yNovo = corpo.y + e.vy;
  if (e.vy < 0) {
    const teto = resolverTeto(mundo, corpo, yAnterior, yNovo, p.correcaoCanto);
    yNovo = teto.y;
    if (teto.bateu) {
      e.vy = 0;
      e.pulando = false;
      eventos.push('bateuCabeca');
    }
  }

  const piso =
    e.vy >= 0
      ? encontrarPiso(mundo, corpo, yAnterior, yNovo, {
          snap: p.snapDescida,
          estavaNoChao,
          ignorarAtravessavel: e.quadrosAtravessar > 0,
        })
      : null;

  if (piso) {
    corpo.y = piso.y;
    e.vy = 0;
    if (!estavaNoChao) eventos.push('aterrissou');
    e.noChao = true;
    e.apoio = piso.tipo;
    e.apoioAtravessavel = piso.atravessavel;
  } else {
    corpo.y = yNovo;
    if (estavaNoChao) e.quadrosCoyote = p.coyoteQuadros;
    e.noChao = false;
    e.apoio = null;
    e.apoioAtravessavel = false;
  }
  e.x = corpo.x;
  e.y = corpo.y;

  if (!e.caiu && e.y > mundo.yQueda) {
    e.caiu = true;
    eventos.push('caiuNaLacuna');
  }

  e.estado = estadoDeAnimacao(e, p, derrapando);
  return eventos;
}

function estadoDeAnimacao(e: EstadoJogador, p: ParametrosFixos, derrapando: boolean): EstadoAnimacao {
  if (!e.noChao) return e.vy < 0 ? 'subindo' : 'caindo';
  if (derrapando) return 'derrapando';
  const v = Math.abs(e.vx);
  if (v === 0) return 'parado';
  if (v > p.correrVelMax) return 'disparada';
  if (v > p.andarVelMax) return 'correndo';
  return 'andando';
}

/** Reposiciona o personagem (respawn) em x (m), de pé no terreno. */
export function reposicionar(e: EstadoJogador, mundo: Mundo, xMetros: number): void {
  Object.assign(e, criarEstado(mundo, xMetros), { direcao: e.direcao });
}

/**
 * Quique ao pisar numa criatura (spec 005): segurando o pulo, sobe como num pulo inteiro; sem segurar, uma fração
 * (`fatorSemPulo`). Velocidade de pulo da física (FR-004 da 001).
 */
export function quicar(
  e: EstadoJogador,
  p: ParametrosFixos,
  segurandoPulo: boolean,
  fatorSemPulo: number,
): void {
  const v = velocidadeDePulo(p, Math.abs(e.vx));
  e.vy = segurandoPulo ? v : Math.round(v * fatorSemPulo);
  e.pulando = segurandoPulo;
  e.noChao = false;
  e.apoio = null;
  e.quadrosCoyote = 0;
  e.estado = 'subindo';
}
