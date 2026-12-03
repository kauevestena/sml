/**
 * Arte do mapa-múndi (spec 006, FR-004, FR-007; MIT, ver ASSETS.md), vista de cima e gerada por código:
 * - Mundo 1 "Campus e Cerrado": capim pontilhado, árvores de copa redonda, cupinzeiros e prédios do campus;
 * - Mundo 2 "Serra e Mata Atlântica": mata fechada, serra e rio;
 * - um rio separa os dois mundos;
 * - nós (marco aberto, concluído, em construção), barraca da base de campo, ponte e Romário visto de cima.
 */
import {
  contornar,
  criarImagem,
  deMatriz,
  misturar,
  pintar,
  pontilhado,
  ruido,
  type Imagem,
} from './pixel.ts';
import { CONTORNO } from './romario.ts';

const C = {
  capim: 0x9ccc5c,
  capimEscuro: 0x7cb04a,
  capimClaro: 0xc0e07a,
  copa: 0x3e8a3a,
  copaLuz: 0x64b048,
  copaSombra: 0x285e2c,
  tronco: 0x6a4329,
  terra: 0xc8763c,
  terraSombra: 0x8a4a28,
  mata: 0x2f6a34,
  mataEscura: 0x1f4d28,
  mataLuz: 0x4a8a3e,
  serra: 0x7c8aa8,
  serraLuz: 0xb4c0d8,
  serraSombra: 0x56627e,
  neve: 0xe8eef8,
  agua: 0x3c8ad8,
  aguaLuz: 0x8cc8f0,
  aguaEscura: 0x2a64a8,
  telhado: 0xb84a34,
  parede: 0xe8dcc0,
  paredeSombra: 0xb8a888,
};

function disco(
  img: Imagem,
  cx: number,
  cy: number,
  r: number,
  cor: (dx: number, dy: number) => number | null,
) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      if (dx * dx + dy * dy > r * r) continue;
      const c = cor(dx / r, dy / r);
      if (c !== null) pintar(img, x, y, c);
    }
}

function arvore(img: Imagem, x: number, y: number, r: number, luz: number, base: number, sombra: number) {
  disco(img, x + 1, y + 2, r, () => misturar(base, 0x000000, 0.45)); // sombra no chão
  disco(img, x, y, r, (dx, dy) => (dx + dy < -0.6 ? luz : dx + dy > 0.5 ? sombra : base));
  disco(img, x, y, r + 0.9, (dx, dy) => (dx * dx + dy * dy > 0.8 ? CONTORNO : null));
}

/** Fundo do mapa (largura × altura em px). `xRio` = divisa entre os mundos. */
export function fundoMapa(largura: number, altura: number, xRio: number): Imagem {
  const img = criarImagem(largura, altura);
  for (let y = 0; y < altura; y++)
    for (let x = 0; x < largura; x++) {
      const r = ruido(x, y, 61);
      if (x < xRio - 12) {
        const t = 0.35 + 0.3 * Math.sin(x / 37 + Math.sin(y / 23));
        let cor = pontilhado(x, y, t) ? C.capimEscuro : C.capim;
        if (r < 0.04) cor = C.capimClaro;
        pintar(img, x, y, cor);
      } else if (x > xRio + 12) {
        let cor = pontilhado(x, y, 0.5 + 0.2 * Math.sin(y / 11 + x / 29)) ? C.mata : C.mataEscura;
        if (r < 0.03) cor = C.mataLuz;
        pintar(img, x, y, cor);
      } else pintar(img, x, y, C.capimEscuro);
    }
  // Serra ao fundo (topo do Mundo 2).
  for (let k = 0; k < 7; k++) {
    const cx = xRio + 40 + k * 52 + Math.round(ruido(k, 1, 3) * 20);
    const h = 26 + Math.round(ruido(k, 2, 3) * 18);
    for (let y = 0; y < h; y++) {
      const meia = (y / h) * 34;
      for (let x = Math.round(cx - meia); x <= Math.round(cx + meia); x++) {
        const neve = y < h * 0.2;
        pintar(
          img,
          x,
          y,
          neve ? C.neve : x < cx ? C.serraLuz : x > cx + meia * 0.4 ? C.serraSombra : C.serra,
        );
      }
    }
  }
  // Rio entre os mundos, serpenteando.
  for (let y = 0; y < altura; y++) {
    const meio = xRio + Math.round(4 * Math.sin(y / 14));
    for (let x = meio - 6; x <= meio + 6; x++) {
      const borda = Math.abs(x - meio) >= 6;
      pintar(img, x, y, borda ? C.aguaEscura : (x + y * 2) % 11 === 0 ? C.aguaLuz : C.agua);
    }
  }
  // Árvores: esparsas no cerrado, densas na mata.
  for (let i = 0; i < 70; i++) {
    const x = Math.round(ruido(i, 7, 5) * (xRio - 30)) + 6;
    const y = Math.round(ruido(i, 8, 5) * (altura - 20)) + 10;
    arvore(img, x, y, 3 + Math.round(ruido(i, 9, 5) * 2), C.copaLuz, C.copa, C.copaSombra);
  }
  for (let i = 0; i < 120; i++) {
    const x = xRio + 18 + Math.round(ruido(i, 17, 5) * (largura - xRio - 26));
    const y = 46 + Math.round(ruido(i, 18, 5) * (altura - 52));
    arvore(img, x, y, 3 + Math.round(ruido(i, 19, 5) * 3), C.mataLuz, C.mata, C.mataEscura);
  }
  // Cupinzeiros no cerrado.
  for (let i = 0; i < 12; i++) {
    const x = 50 + Math.round(ruido(i, 27, 5) * (xRio - 80));
    const y = 20 + Math.round(ruido(i, 28, 5) * (altura - 40));
    for (let k = 0; k < 4; k++)
      for (let j = -1; j <= 1; j++) pintar(img, x + j, y - k, k === 3 ? C.terra : C.terraSombra);
  }
  // Prédios do campus perto da base de campo.
  for (const [x, y] of [
    [8, 96],
    [30, 84],
    [10, 186],
  ] as const) {
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 18; i++)
        pintar(
          img,
          x + i,
          y + j,
          j < 4 ? C.telhado : i % 5 === 2 && j > 6 ? 0x5a7aa8 : j > 9 ? C.paredeSombra : C.parede,
        );
  }
  return img;
}

/** Caminho de terra (3 px) entre dois pontos, desenhado num Imagem (usado na revelação). */
export const COR_CAMINHO = { terra: 0xe0b878, borda: 0x9a6a3a };

const MARCO = (anel: number, miolo: number) =>
  contornar(
    deMatriz(
      [
        '...aaaa...',
        '..aMMMMa..',
        '.aMMwwMMa.',
        'aMMwwwwMMa',
        'aMMwwwwMMa',
        '.aMMwwMMa.',
        '..aMMMMa..',
        '...aaaa...',
      ],
      { a: misturar(anel, 0x000000, 0.35), M: anel, w: miolo },
    ),
    CONTORNO,
  );

export const noAberto = () => MARCO(0xff8a2a, 0xfff2d8);
export const noConcluido = () => {
  const img = MARCO(0x58c03c, 0xe8ffd8);
  // Bandeirinha laranja.
  const out = criarImagem(img.largura, img.altura + 6);
  for (let y = 0; y < img.altura; y++)
    for (let x = 0; x < img.largura; x++) {
      const i = (y * img.largura + x) * 4;
      if (img.dados[i + 3])
        pintar(out, x, y + 6, (img.dados[i]! << 16) | (img.dados[i + 1]! << 8) | img.dados[i + 2]!);
    }
  for (let y = 0; y < 9; y++) pintar(out, 6, y, CONTORNO);
  for (let y = 0; y < 3; y++) for (let x = 7; x < 11 - y; x++) pintar(out, x, y, 0xff7d1f);
  return out;
};
export const noObras = () =>
  contornar(
    deMatriz(['....O....', '...OWO...', '...OOO...', '..OWWWO..', '..OOOOO..', '.ggggggg.', 'ggggggggg'], {
      O: 0xff7d1f,
      W: 0xffffff,
      g: 0x8a8a8a,
    }),
    CONTORNO,
  );

/** Barraca da base de campo (laranja e branca, com o emblema do capacete). */
export const noBase = () =>
  contornar(
    deMatriz(
      [
        '.......p.......',
        '......OWO......',
        '.....OOWOO.....',
        '....OOOWOOO....',
        '...OOOOWOOOO...',
        '..OOOOddOOOOO..',
        '.OOOOOddddOOOO.',
        'OOOOOOddddOOOOO',
        'ggggggggggggggg',
      ],
      { p: 0x6a4329, O: 0xff7d1f, W: 0xffffff, d: 0x3a2018, g: 0x7a5a3a },
    ),
    CONTORNO,
  );

/** Ponte de madeira sobre o rio entre os mundos. */
export const noPonte = () =>
  contornar(
    deMatriz(
      [
        'p..................p',
        'pMMMMMMMMMMMMMMMMMMp',
        'pmMmMmMmMmMmMmMmMmMp',
        'pMMMMMMMMMMMMMMMMMMp',
        'p..................p',
      ],
      { p: 0x5a3a22, M: 0xb88a52, m: 0x8a6a3a },
    ),
    CONTORNO,
  );

/** Piquete cravado ao longo do caminho revelado (3 × 5). */
export const piqueteMapa = () =>
  contornar(deMatriz(['O', 'O', 'M', 'M'], { O: 0xff7d1f, M: 0xb07a44 }), CONTORNO);

/** Romário visto de cima (2 quadros): capacete branco, camisa laranja com faixa, calça azul-marinho. */
export const LARGURA_ROMARIO_MAPA = 10;
export function folhaRomarioMapa(): Imagem {
  const P = {
    W: 0xffffff,
    H: 0xc8d0de,
    S: 0xff7417,
    K: 0xc27e4e,
    O: 0xff7d1f,
    R: 0xf2f6fa,
    N: 0x34457e,
    B: 0x4a2a14,
  };
  const quadros = [
    [
      '..WWWW..',
      '.WWSWWH.',
      '.HKKKKH.',
      '..KKKK..',
      '.OOOOOO.',
      'KORRRROK',
      '.OOOOOO.',
      '..NNNN..',
      '..N..N..',
      '..B..B..',
    ],
    [
      '..WWWW..',
      '.WWSWWH.',
      '.HKKKKH.',
      '..KKKK..',
      '.OOOOOO.',
      'KORRRROK',
      '.OOOOOO.',
      '..NNNN..',
      '..N..N..',
      '..B...B.',
    ],
  ].map((q) => contornar(deMatriz(q, P), CONTORNO));
  const folha = criarImagem(LARGURA_ROMARIO_MAPA * 2, quadros[0]!.altura);
  quadros.forEach((q, k) => {
    for (let y = 0; y < q.altura; y++)
      for (let x = 0; x < q.largura; x++) {
        const i = (y * q.largura + x) * 4;
        if (q.dados[i + 3])
          pintar(
            folha,
            k * LARGURA_ROMARIO_MAPA + x,
            y,
            (q.dados[i]! << 16) | (q.dados[i + 1]! << 8) | q.dados[i + 2]!,
          );
      }
  });
  return folha;
}
