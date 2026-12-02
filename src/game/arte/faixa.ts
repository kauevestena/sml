/**
 * Pintura da faixa válida (spec 002 FR-005; spec 008 US3): ciano com hachura diagonal sobre o terreno, legível
 * para daltônicos; trechos inválidos com hachura cruzada cinza. Também pinta poças, lama e rocha (obstáculos).
 */
import { criarImagem, pintar, ruido, type Imagem } from './pixel.ts';
import type { TopoDe } from './terreno.ts';

export interface RecorteFaixa {
  img: Imagem;
  x: number;
  y: number;
}

const CIANO = 0x3ce0ff;
const CIANO_CLARO = 0xc8f8ff;
/** Cores da zona-alvo do prisma (âmbar), distinta da faixa válida (ciano). */
export const COR_ZONA = { base: 0xffb020, clara: 0xfff0b8 } as const;
const CINZA = 0xa4aab4;
export const ALTURA_FAIXA_PX = 14;

/** Intervalos em px de mundo (x0 ≤ x ≤ x1). */
export function pintarFaixa(
  topoDe: TopoDe,
  validos: readonly { x0: number; x1: number }[],
  invalidos: readonly { x0: number; x1: number }[] = [],
  cores: { readonly base: number; readonly clara: number } = { base: CIANO, clara: CIANO_CLARO },
): RecorteFaixa | null {
  const [CIANO_B, CIANO_C] = [cores.base, cores.clara];
  const todos = [...validos, ...invalidos];
  if (todos.length === 0) return null;
  const xMin = Math.floor(Math.min(...todos.map((i) => i.x0)));
  const xMax = Math.ceil(Math.max(...todos.map((i) => i.x1)));
  let yMin = Infinity;
  let yMax = -Infinity;
  for (let x = xMin; x <= xMax; x++) {
    const t = topoDe(x);
    if (t === null) continue;
    yMin = Math.min(yMin, t);
    yMax = Math.max(yMax, t);
  }
  if (!Number.isFinite(yMin)) return null;
  const y0 = Math.floor(yMin) - ALTURA_FAIXA_PX;
  const img = criarImagem(xMax - xMin + 1, Math.ceil(yMax) - y0 + 1);
  const dentro = (lista: readonly { x0: number; x1: number }[], x: number) =>
    lista.some((i) => x >= Math.floor(i.x0) && x <= Math.ceil(i.x1));
  for (let x = xMin; x <= xMax; x++) {
    const topo = topoDe(x);
    if (topo === null) continue;
    const ys = Math.round(topo);
    if (dentro(validos, x)) {
      const borda = validos.some((i) => x === Math.floor(i.x0) || x === Math.ceil(i.x1));
      for (let k = 1; k <= ALTURA_FAIXA_PX; k++) {
        const y = ys - k;
        const t = 1 - k / ALTURA_FAIXA_PX;
        let alfa = Math.round(30 + 90 * t);
        let cor = CIANO_B;
        if ((((x + y) % 6) + 6) % 6 < 2) {
          cor = CIANO_C;
          alfa = Math.min(255, alfa + 70);
        }
        if (borda) {
          cor = CIANO_C;
          alfa = 230;
        }
        if (k === 1) {
          cor = CIANO_C;
          alfa = 240;
        }
        pintar(img, x - xMin, y - y0, cor, alfa);
      }
    } else if (dentro(invalidos, x)) {
      for (let k = 1; k <= 6; k++) {
        const y = ys - k;
        const xx = ((x % 6) + 6) % 6;
        const yy = ((y % 6) + 6) % 6;
        if (xx === yy || xx === (6 - yy) % 6) pintar(img, x - xMin, y - y0, CINZA, 150);
      }
    }
  }
  return { img, x: xMin, y: y0 };
}

const AGUA = { brilho: 0xe8f8ff, clara: 0x8fd0f8, base: 0x3a8fd8, funda: 0x2a6aaa };
const LAMA = { brilho: 0xc09060, clara: 0x7a5232, base: 0x5a3a22, escura: 0x3a2414 };

/** Poça, lama ou rocha solta sobre a superfície entre x0 e x1 (px de mundo). */
export function pintarObstaculo(
  tipo: 'agua' | 'lama' | 'rocha',
  topoDe: TopoDe,
  x0: number,
  x1: number,
): RecorteFaixa | null {
  const xa = Math.floor(x0);
  const xb = Math.ceil(x1);
  let yMin = Infinity;
  for (let x = xa; x <= xb; x++) yMin = Math.min(yMin, topoDe(x) ?? Infinity);
  if (!Number.isFinite(yMin)) return null;
  const y0 = Math.round(yMin) - 3;
  const img = criarImagem(xb - xa + 1, 10);
  for (let x = xa; x <= xb; x++) {
    const t = topoDe(x);
    if (t === null) continue;
    const ys = Math.round(t) - y0;
    const borda = x === xa || x === xb;
    if (tipo === 'agua') {
      for (let k = 0; k < 4; k++) {
        const cor = k === 0 ? AGUA.clara : k === 3 ? AGUA.funda : AGUA.base;
        pintar(img, x - xa, ys + k, borda ? AGUA.funda : cor, 235);
      }
      if (!borda && ruido(x >> 2, 0, 9) < 0.35 && x % 4 < 2) pintar(img, x - xa, ys, AGUA.brilho);
    } else if (tipo === 'lama') {
      // Bordas irregulares e brilho úmido.
      const recuo = x - xa < 2 || xb - x < 2 ? 1 : 0;
      for (let k = recuo; k < 4 - recuo; k++) {
        let cor = k === 0 ? LAMA.clara : k === 3 ? LAMA.escura : LAMA.base;
        if (k === 0 && ruido(x >> 1, 0, 4) < 0.25) cor = LAMA.brilho;
        if (k > 0 && ruido(x, k, 5) < 0.15) cor = LAMA.escura;
        pintar(img, x - xa, ys + k, cor);
      }
      if (!recuo && ruido(x, 9, 6) < 0.2) pintar(img, x - xa, ys - 1, LAMA.clara);
    } else {
      for (let k = -2; k < 2; k++) {
        if (k < 0 && ruido(x >> 1, 2, 5) < 0.5) continue;
        pintar(img, x - xa, ys + k, k === -2 ? 0xd8d2c4 : ruido(x, k, 6) < 0.3 ? 0x6e685e : 0xa8a090);
      }
    }
  }
  return { img, x: xa, y: y0 };
}
