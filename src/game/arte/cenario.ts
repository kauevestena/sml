/**
 * Camadas de fundo do Mundo 1 (cerrado), geradas por código (MIT; ver ASSETS.md). Cada camada repete a cada
 * LARGURA_CENARIO px para rolar em parallax: céu em faixas pontilhadas, nuvens, chapadas ao longe, morros com
 * árvores e buritis, e uma fileira de arbustos próxima.
 */
import { criarRng } from '../../domain/rng.ts';
import { bolhas, type Bolha } from './objetos.ts';
import {
  colarCiclico,
  contornarNoLugar,
  criarImagem,
  misturar,
  pintar,
  pontilhado,
  ruido,
  type Cor,
  type Imagem,
} from './pixel.ts';

export const LARGURA_CENARIO = 512;
const W = LARGURA_CENARIO;

/** Degradê vertical do céu em faixas com pontilhado entre elas (estilo de 16 bits). */
export function ceu(altura: number, topo: Cor = 0x3f8fe6, horizonte: Cor = 0xc8ecff, faixas = 10): Imagem {
  const img = criarImagem(8, altura);
  for (let y = 0; y < altura; y++) {
    const t = (y / (altura - 1)) * (faixas - 1);
    const i = Math.floor(t);
    for (let x = 0; x < img.largura; x++) {
      const k = Math.min(faixas - 1, i + (pontilhado(x, y, t - i) ? 1 : 0));
      pintar(img, x, y, misturar(topo, horizonte, k / (faixas - 1)));
    }
  }
  return img;
}

const TONS_NUVEM = [0xffffff, 0xf4f9ff, 0xdcecfb, 0xbcd8f2] as const;

export function nuvens(semente = 1, altura = 96): Imagem {
  const rng = criarRng(semente);
  const img = criarImagem(W, altura);
  for (let n = 0; n < 5; n++) {
    const cx = n * (W / 5) + rng.uniforme(0, W / 8);
    const cy = rng.uniforme(28, altura - 8);
    const largura = rng.uniforme(40, 80);
    const circulos: Bolha[] = [];
    const k = Math.round(largura / 10);
    for (let i = 0; i < k; i++) {
      const t = i / (k - 1);
      const r = 7 + 7 * Math.sin(Math.PI * t) + rng.uniforme(-1, 2);
      circulos.push({ x: 10 + t * largura, y: 24 - r * 0.6, r });
    }
    circulos.push({ x: 10 + largura / 2, y: 26, r: largura / 2.4 });
    const nuvem = bolhas(Math.ceil(largura) + 22, 30, circulos, TONS_NUVEM);
    // Base achatada: corta a parte de baixo das bolhas.
    for (let y = 27; y < nuvem.altura; y++) for (let x = 0; x < nuvem.largura; x++) pintar(nuvem, x, y, 0, 0);
    colarCiclico(img, nuvem, cx, cy - 24);
  }
  return contornarNoLugar(img, 0x8ab4dc, true);
}

/** Chapadas (planaltos de topo plano com escarpas) em tons azulados de distância. */
export function chapadas(altura = 150): Imagem {
  const img = criarImagem(W, altura);
  const mesas = [
    { x0: 10, x1: 170, topo: 40 },
    { x0: 150, x1: 250, topo: 62 },
    { x0: 260, x1: 420, topo: 30 },
    { x0: 400, x1: 520, topo: 54 },
  ];
  const cor = { luz: 0xd6dcf6, base: 0xaeb8e8, sombra: 0x96a0dc, estria: 0xa0aae0, pe: 0xc0cbef };
  for (let x = 0; x < W; x++) {
    let topo = altura;
    for (const m of mesas) {
      for (const desloc of [-W, 0, W]) {
        const a = m.x0 + desloc;
        const b = m.x1 + desloc;
        const borda = Math.min(x - a, b - x);
        if (borda < -40) continue;
        // Escarpa íngreme (1,6 px por px) com recortes, e topo plano levemente ondulado.
        const ondulacao = Math.round(Math.sin(x / 9) * 0.8 + ruido(x >> 2, 0, 5) * 1.2);
        const y = borda >= 0 ? m.topo + ondulacao : m.topo - borda * 1.6 + Math.round(ruido(x, 1, 6) * 3);
        topo = Math.min(topo, y);
      }
    }
    for (let y = Math.max(0, Math.floor(topo)); y < altura; y++) {
      const d = y - topo;
      let c: Cor = d < 2 ? cor.luz : cor.base;
      if (d >= 2 && d < 8 + ruido(x, 2, 9) * 20 && ruido(x >> 1, 0, 9) < 0.18 && (x & 1) === 0)
        c = cor.estria;
      if (d >= 2 && d < 30 && ruido(x, y >> 2, 10) < 0.06) c = cor.sombra;
      if (y > altura - 60) c = pontilhado(x, y, (y - (altura - 60)) / 60) ? cor.pe : c;
      pintar(img, x, y, c);
    }
  }
  return contornarNoLugar(img, 0x8a94d0, true);
}

const TONS_MORRO = [0x9fd68a, 0x7cbf6e, 0x62a862, 0x4d905a];
const TONS_COPA_LONGE = [0x5f9f5f, 0x4e8c56, 0x3f7a4e, 0x336a46];

/** Buriti (palmeira de veredas) em silhueta de média distância. */
function buriti(img: Imagem, x: number, yBase: number, altura: number, cor: Cor, corFolha: Cor): void {
  const w = img.largura;
  for (let y = 0; y < altura; y++)
    pintar(img, (((x + (y > altura * 0.6 ? 0 : 0)) % w) + w) % w, yBase - y, cor);
  const topo = yBase - altura;
  for (const [dx, dy] of [
    [-6, 2],
    [-5, 0],
    [-4, -2],
    [-2, -3],
    [0, -4],
    [2, -3],
    [4, -2],
    [5, 0],
    [6, 2],
  ] as const) {
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const px = Math.round(x + (dx * i) / n);
      const py = Math.round(topo + (dy * i) / n + (i * i) / 18);
      pintar(img, ((px % w) + w) % w, py, corFolha);
    }
  }
}

/** Morros ondulados com árvores e buritis ao longe. */
export function morros(semente = 2, altura = 150): Imagem {
  const rng = criarRng(semente);
  const img = criarImagem(W, altura);
  const topoEm = (x: number) =>
    40 +
    14 * Math.sin((2 * Math.PI * x) / W) +
    10 * Math.sin((4 * Math.PI * x) / W + 1.3) +
    5 * Math.sin((10 * Math.PI * x) / W + 0.4);
  // Árvores atrás da linha do morro (desenhadas antes, o morro cobre a base).
  const enfeites = criarImagem(W, altura);
  for (let i = 0; i < 14; i++) {
    const x = rng.uniforme(0, W);
    const yb = topoEm(x) + 3;
    if (rng.proximo() < 0.3) {
      buriti(enfeites, Math.round(x), Math.round(yb), rng.inteiro(16, 22), 0x4a6a4a, 0x3f7a4e);
      continue;
    }
    const circulos: Bolha[] = [];
    for (let k = 0; k < 4; k++)
      circulos.push({
        x: 8 + k * 4 + rng.uniforme(-2, 2),
        y: 8 + rng.uniforme(-2, 2),
        r: rng.uniforme(4, 6),
      });
    const copa = bolhas(32, 18, circulos, TONS_COPA_LONGE);
    for (let y = 12; y < 18; y++) pintar(copa, 16, y, 0x4a3e36);
    colarCiclico(enfeites, copa, x - 16, yb - 16);
  }
  colarCiclico(img, contornarNoLugar(enfeites, 0x2e5a40, true), 0, 0);
  for (let x = 0; x < W; x++) {
    const topo = Math.round(topoEm(x));
    for (let y = Math.max(0, topo); y < altura; y++) {
      const d = y - topo;
      const t = Math.min(1, d / 50);
      const i = Math.min(
        TONS_MORRO.length - 1,
        Math.floor(t * (TONS_MORRO.length - 1) + (pontilhado(x, y, (t * 3) % 1) ? 1 : 0)),
      );
      let c = d === 0 ? 0x2e5a40 : d < 3 ? TONS_MORRO[0]! : TONS_MORRO[i]!;
      if (d > 4 && ruido(x >> 1, y >> 1, 12) < 0.05) c = 0x8ac878;
      pintar(img, x, y, c);
    }
  }
  return img;
}

const TONS_ARBUSTO = [0x8fd04e, 0x5aa83e, 0x3a7f34, 0x285e2c];

/** Fileira de arbustos próxima (logo atrás do terreno). */
export function arbustos(semente = 3, altura = 80): Imagem {
  const rng = criarRng(semente);
  const img = criarImagem(W, altura);
  for (let x = 0; x < W; x += rng.inteiro(18, 34)) {
    const circulos: Bolha[] = [];
    const n = rng.inteiro(2, 4);
    for (let k = 0; k < n; k++)
      circulos.push({
        x: 10 + k * 8 + rng.uniforme(-2, 2),
        y: 14 + rng.uniforme(-3, 2),
        r: rng.uniforme(7, 10),
      });
    colarCiclico(img, bolhas(n * 8 + 20, 24, circulos, TONS_ARBUSTO), x, 20);
  }
  for (let y = 40; y < altura; y++) for (let x = 0; x < W; x++) pintar(img, x, y, TONS_ARBUSTO[3]!);
  return contornarNoLugar(img, 0x1f4d24, true);
}
