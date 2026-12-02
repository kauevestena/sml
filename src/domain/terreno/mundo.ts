/**
 * Mundo de colisão: converte o perfil (metros, z para cima) e as plataformas para o espaço da física
 * (subpixels de 1/256 px, y para baixo). 1 m = 16 px.
 */
import { PX_POR_METRO, SUB } from '../fisica/parametros.ts';
import type { Perfil } from './perfil.ts';

export const SUB_POR_METRO = PX_POR_METRO * SUB;

export interface PlataformaDef {
  readonly x: number;
  readonly zTopo: number;
  readonly largura: number;
  readonly altura: number;
  readonly tipo: 'solida' | 'atravessavel';
}

export interface PlataformaSub {
  readonly x0: number;
  readonly x1: number;
  readonly yTopo: number;
  readonly yBase: number;
  readonly atravessavel: boolean;
}

/** Barreira de segurança (fita zebrada) na borda de um abismo: parede de altura total enquanto ativa (spec 003). */
export interface Barreira {
  readonly id: string;
  /** Posição da parede (subpixels). */
  readonly x: number;
  ativa: boolean;
}

export interface LimitesDef {
  readonly xMin: number;
  readonly xMax: number;
  readonly zQueda: number;
}

export interface Mundo {
  readonly perfil: Perfil;
  readonly zRef: number;
  readonly plataformas: readonly PlataformaSub[];
  readonly barreiras: Barreira[];
  /** Limites horizontais (subpixels). */
  readonly xMin: number;
  readonly xMax: number;
  /** Abaixo deste y (subpixels) o personagem "caiu". */
  readonly yQueda: number;
  /** y do terreno (subpixels) em x (subpixels), ou null na lacuna/fora do perfil. */
  chaoY(xSub: number): number | null;
  /** Greide (m/m, z para cima) em x (subpixels), ou null na lacuna. */
  greide(xSub: number): number | null;
  yDeZ(zMetros: number): number;
  zDeY(ySub: number): number;
  xDeMetros(xMetros: number): number;
  metrosDeX(xSub: number): number;
}

export function criarMundo(def: {
  perfil: Perfil;
  plataformas: readonly PlataformaDef[];
  limites: LimitesDef;
  /** Cota que corresponde a y = 0 (topo do mundo). */
  zRef: number;
  /** Barreiras (fita zebrada), posição em metros. */
  barreiras?: readonly { id: string; x: number }[];
}): Mundo {
  const { perfil, zRef } = def;
  const yDeZ = (z: number) => Math.round((zRef - z) * SUB_POR_METRO);
  const xDeMetros = (x: number) => Math.round(x * SUB_POR_METRO);
  const metrosDeX = (x: number) => x / SUB_POR_METRO;

  const plataformas = def.plataformas.map((p) => ({
    x0: xDeMetros(p.x),
    x1: xDeMetros(p.x + p.largura),
    yTopo: yDeZ(p.zTopo),
    yBase: yDeZ(p.zTopo - p.altura),
    atravessavel: p.tipo === 'atravessavel',
  }));

  return {
    perfil,
    zRef,
    plataformas,
    barreiras: (def.barreiras ?? []).map((b) => ({ id: b.id, x: xDeMetros(b.x), ativa: true })),
    xMin: xDeMetros(def.limites.xMin),
    xMax: xDeMetros(def.limites.xMax),
    yQueda: yDeZ(def.limites.zQueda),
    chaoY(xSub) {
      const z = perfil.z(metrosDeX(xSub));
      return z === null ? null : yDeZ(z);
    },
    greide(xSub) {
      return perfil.greide(metrosDeX(xSub));
    },
    yDeZ,
    zDeY: (y) => zRef - y / SUB_POR_METRO,
    xDeMetros,
    metrosDeX,
  };
}
