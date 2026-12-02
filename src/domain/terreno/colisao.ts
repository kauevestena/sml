/**
 * Colisão do personagem (AABB com o "pé" no centro inferior) contra o perfil do terreno e as plataformas.
 * Espaço em subpixels, y para baixo. Ver specs/001-fundacao-plataforma/plan.md (Key Design Notes).
 */
import type { Mundo, PlataformaSub } from './mundo.ts';

export interface Corpo {
  /** Centro horizontal (subpixels). */
  x: number;
  /** Pé (base) do corpo (subpixels). */
  y: number;
  readonly meiaLargura: number;
  readonly altura: number;
}

export interface Piso {
  readonly y: number;
  readonly tipo: 'terreno' | 'plataforma';
  readonly atravessavel: boolean;
}

export const sobrepoeHorizontal = (x: number, meiaLargura: number, p: PlataformaSub) =>
  x - meiaLargura < p.x1 && x + meiaLargura > p.x0;

export const sobrepoeVertical = (y: number, altura: number, p: PlataformaSub) =>
  y - altura < p.yBase && y > p.yTopo;

/**
 * O terreno à frente funciona como parede se, na borda dianteira do corpo, o chão estiver acima do pé
 * mais do que a tolerância de degrau (meia largura × greide máximo caminhável + 1 px).
 */
function paredeDoTerreno(
  mundo: Mundo,
  x: number,
  y: number,
  sentido: number,
  meiaLargura: number,
  tolerancia: number,
) {
  const chao = mundo.chaoY(x + sentido * meiaLargura);
  return chao !== null && chao < y - tolerancia;
}

/**
 * Move o corpo dx subpixels na horizontal, respeitando limites do mundo, plataformas sólidas e paredes do
 * terreno. Devolve true se houve bloqueio (a velocidade horizontal deve zerar).
 */
export function moverHorizontal(mundo: Mundo, corpo: Corpo, dx: number, toleranciaDegrau: number): boolean {
  if (dx === 0) return false;
  const { meiaLargura, altura } = corpo;
  const sentido = Math.sign(dx);
  let alvo = corpo.x + dx;
  let bloqueou = false;

  const minimo = mundo.xMin + meiaLargura;
  const maximo = mundo.xMax - meiaLargura;
  if (alvo < minimo) {
    alvo = minimo;
    bloqueou = true;
  } else if (alvo > maximo) {
    alvo = maximo;
    bloqueou = true;
  }

  for (const p of mundo.plataformas) {
    if (p.atravessavel || !sobrepoeVertical(corpo.y, altura, p)) continue;
    if (sentido > 0 && corpo.x + meiaLargura <= p.x0 && alvo + meiaLargura > p.x0) {
      alvo = p.x0 - meiaLargura;
      bloqueou = true;
    } else if (sentido < 0 && corpo.x - meiaLargura >= p.x1 && alvo - meiaLargura < p.x1) {
      alvo = p.x1 + meiaLargura;
      bloqueou = true;
    }
  }

  // Fita zebrada: parede de altura total enquanto ativa (spec 003 FR-002).
  for (const b of mundo.barreiras) {
    if (!b.ativa) continue;
    if (sentido > 0 && corpo.x + meiaLargura <= b.x && alvo + meiaLargura > b.x) {
      alvo = b.x - meiaLargura;
      bloqueou = true;
    } else if (sentido < 0 && corpo.x - meiaLargura >= b.x && alvo - meiaLargura < b.x) {
      alvo = b.x + meiaLargura;
      bloqueou = true;
    }
  }

  if (paredeDoTerreno(mundo, alvo, corpo.y, sentido, meiaLargura, toleranciaDegrau)) {
    // Busca binária do maior deslocamento livre.
    let livre = 0;
    let preso = Math.abs(alvo - corpo.x);
    while (preso - livre > 1) {
      const meio = (livre + preso) >> 1;
      if (paredeDoTerreno(mundo, corpo.x + sentido * meio, corpo.y, sentido, meiaLargura, toleranciaDegrau)) {
        preso = meio;
      } else {
        livre = meio;
      }
    }
    alvo = corpo.x + sentido * livre;
    bloqueou = true;
  }

  corpo.x = alvo;
  return bloqueou;
}

/**
 * Teto ao subir: plataformas sólidas cuja base foi cruzada pela cabeça. Com sobreposição horizontal pequena
 * (≤ correcaoCanto), desloca o corpo para fora da quina em vez de bater.
 * Devolve o novo y (pé) e se bateu.
 */
export function resolverTeto(
  mundo: Mundo,
  corpo: Corpo,
  yAnterior: number,
  yNovo: number,
  correcaoCanto: number,
): { y: number; bateu: boolean } {
  const { meiaLargura, altura } = corpo;
  for (const p of mundo.plataformas) {
    if (p.atravessavel || !sobrepoeHorizontal(corpo.x, meiaLargura, p)) continue;
    if (yAnterior - altura < p.yBase || yNovo - altura >= p.yBase) continue;
    const sobreposicaoEsq = corpo.x + meiaLargura - p.x0;
    const sobreposicaoDir = p.x1 - (corpo.x - meiaLargura);
    if (sobreposicaoEsq <= correcaoCanto) {
      corpo.x = p.x0 - meiaLargura;
    } else if (sobreposicaoDir <= correcaoCanto) {
      corpo.x = p.x1 + meiaLargura;
    } else {
      return { y: p.yBase + altura, bateu: true };
    }
  }
  return { y: yNovo, bateu: false };
}

/**
 * Piso ao descer/andar: terreno sob o centro (sólido por baixo) e topos de plataformas cruzados pelo pé.
 * Se o corpo estava no chão, também "gruda" em pisos até `snap` subpixels abaixo (descida de rampas).
 */
export function encontrarPiso(
  mundo: Mundo,
  corpo: Corpo,
  yAnterior: number,
  yNovo: number,
  opcoes: { snap: number; estavaNoChao: boolean; ignorarAtravessavel: boolean },
): Piso | null {
  let melhor: Piso | null = null;
  const considerar = (piso: Piso) => {
    if (melhor === null || piso.y < melhor.y) melhor = piso;
  };

  const terreno = mundo.chaoY(corpo.x);
  if (terreno !== null) {
    const grudar = opcoes.estavaNoChao && terreno > yNovo && terreno - yNovo <= opcoes.snap;
    if (yNovo >= terreno || grudar) considerar({ y: terreno, tipo: 'terreno', atravessavel: false });
  }

  for (const p of mundo.plataformas) {
    if (p.atravessavel && opcoes.ignorarAtravessavel) continue;
    if (!sobrepoeHorizontal(corpo.x, corpo.meiaLargura, p) || yAnterior > p.yTopo) continue;
    const cruzou = yNovo >= p.yTopo;
    const grudar = opcoes.estavaNoChao && p.yTopo - yNovo <= opcoes.snap;
    if (cruzou || grudar) considerar({ y: p.yTopo, tipo: 'plataforma', atravessavel: p.atravessavel });
  }
  return melhor;
}
