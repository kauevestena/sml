/**
 * Arte do bestiário do Mundo 1 e das caixas de equipamento (spec 005; MIT, ver ASSETS.md): tatu-bola (andando e
 * enrolado), quero-quero (no ninho e voando), formigueiro de saúvas e trilha de formigas carregando folhas, nuvem
 * de pernilongos, casa e enxame de marimbondos, redemoinho do Saci (só o gorro vermelho aparece), caixa de
 * equipamento e névoa do repelente; e, do Mundo 2, o Boitatá e a Mula-sem-cabeça (criaturas de fogo). Nenhum quadro
 * de morte (SC-001).
 */
import {
  contornar,
  contornarNoLugar,
  criarImagem,
  deMatriz,
  pintar,
  ruido,
  type Imagem,
  type Paleta,
} from './pixel.ts';
import { CONTORNO } from './romario.ts';

const TATU: Paleta = {
  C: 0xe0bc7c, // carapaça (luz)
  c: 0xb8894c, // carapaça
  d: 0x7c5a32, // carapaça (sombra) e cintas
  P: 0xd8a888, // pele
  p: 0x9a6c54,
  E: 0x1c1426,
};

/** Tatu-bola andando (2 quadros), virado para a esquerda: carapaça com três cintas, cabeça com escudo. */
const TATU_ANDAR = [
  [
    '....cCCCCCCc...',
    '..cCCdCCdCCdCc.',
    '.PcCCdCCdCCdCCc',
    'PEPcCdCCdCCdCcc',
    'PPPccdccdccdccd',
    '.p.dddddddddddd',
    '...p.p....p.p..',
  ],
  [
    '....cCCCCCCc...',
    '..cCCdCCdCCdCc.',
    '.PcCCdCCdCCdCCc',
    'PEPcCdCCdCCdCcc',
    'PPPccdccdccdccd',
    '.p.dddddddddddd',
    '....p.p..p.p...',
  ],
];

/** Bola (enrolado): a carapaça fecha a cabeça e a cauda, como a defesa natural da espécie. */
const TATU_BOLA = [
  '...cCCCc...',
  '.cCCdCCdCc.',
  '.CCdCCdCCc.',
  'cCdCCdCCdCc',
  'cCdCCdCCdcc',
  'cCdCCdCCdcc',
  'ccdccdccdcd',
  '.cdccdccdd.',
  '.ddddddddd.',
  '...ddddd...',
];

export const LARGURA_TATU = 17;
export function folhaTatu(): Imagem {
  const quadros = [...TATU_ANDAR.map((q) => contornar(deMatriz(q, TATU), CONTORNO))];
  const bola = contornar(deMatriz(TATU_BOLA, TATU), CONTORNO);
  const folha = criarImagem(LARGURA_TATU * 3, 12);
  quadros.forEach((q, i) => colarBase(folha, q, i * LARGURA_TATU, LARGURA_TATU, 12));
  colarBase(folha, bola, 2 * LARGURA_TATU, LARGURA_TATU, 12);
  return folha;
}
export const QUADROS_TATU = ['andar1', 'andar2', 'bola'] as const;

/** Cola centrado na horizontal e alinhado pela base dentro de um quadro. */
function colarBase(folha: Imagem, img: Imagem, x0: number, largura: number, altura: number): void {
  const dx = x0 + Math.floor((largura - img.largura) / 2);
  const dy = altura - img.altura;
  for (let y = 0; y < img.altura; y++)
    for (let x = 0; x < img.largura; x++) {
      const i = (y * img.largura + x) * 4;
      if (img.dados[i + 3]! === 0) continue;
      const cor = (img.dados[i]! << 16) | (img.dados[i + 1]! << 8) | img.dados[i + 2]!;
      pintar(folha, dx + x, dy + y, cor);
    }
}

const QUERO: Paleta = {
  P: 0x1c1c20, // fronte, topete e peito pretos
  G: 0xb4b4ac, // cabeça cinza
  g: 0x84847c,
  B: 0xf6f6f0, // barriga branca
  M: 0x9c8460, // dorso pardo
  m: 0x6c5a3c,
  V: 0xe0303c, // olho e bico vermelhos
  L: 0xd86868, // pernas
  W: 0xffffff,
};

const QUERO_PARADO = [
  '.PP.......',
  '..PP......',
  '..PGGG....',
  '.VPVGG....',
  'VVGGGG....',
  '..GGGgMM..',
  '..PPPMMMMm',
  '..PPBMMMMm',
  '...BBBMMmm',
  '...BBBBmm.',
  '....BBB...',
  '....L.L...',
  '....L.L...',
  '...LL.LL..',
];
const QUERO_VOO = [
  [
    '......WMm.......',
    '.....MWMMm......',
    '..PP.MMMMMm.....',
    'VGGGPMMMMMMMMm..',
    '..GGBBBBMMMmm...',
    '....BBBBB.......',
    '................',
  ],
  [
    '................',
    '..PP............',
    'VGGGPMMMMMMMm...',
    '..GGBBBMMMMMMMm.',
    '....BBMWWMBBm...',
    '.....MWWm.......',
    '......mm........',
  ],
];
export const LARGURA_QUERO = 18;
export const QUADROS_QUERO = ['parado', 'voo1', 'voo2'] as const;
export function folhaQueroQuero(): Imagem {
  const folha = criarImagem(LARGURA_QUERO * 3, 16);
  colarBase(folha, contornar(deMatriz(QUERO_PARADO, QUERO), CONTORNO), 0, LARGURA_QUERO, 16);
  QUERO_VOO.forEach((q, i) =>
    colarBase(folha, contornar(deMatriz(q, QUERO), CONTORNO), (i + 1) * LARGURA_QUERO, LARGURA_QUERO, 12),
  );
  return folha;
}

const TERRA = { a: 0xd27a44, b: 0xa85a30, c: 0x6e3820, buraco: 0x2a1410 };

/** Monte do formigueiro de saúvas (latossolo revolvido) com a boca do ninho. */
export function formigueiro(): Imagem {
  const img = criarImagem(18, 7);
  for (let x = 0; x < 18; x++) {
    const h = Math.round(6 * Math.sin((Math.PI * (x + 0.5)) / 18));
    for (let y = 7 - h; y < 7; y++) {
      const r = ruido(x, y, 5);
      pintar(img, x, y, r < 0.25 ? TERRA.c : y < 7 - h + 1 ? TERRA.a : r < 0.6 ? TERRA.b : TERRA.a);
    }
  }
  for (const [x, y] of [
    [8, 1],
    [9, 1],
    [8, 2],
    [9, 2],
  ] as const)
    pintar(img, x, y, TERRA.buraco);
  return contornar(img, CONTORNO);
}

/** Ladrilho da trilha de formigas (16 × 4): formigas escuras, algumas carregando pedaços de folha. */
export function trilhaFormigas(): Imagem {
  const img = criarImagem(16, 4);
  for (const [x, folha] of [
    [1, true],
    [5, false],
    [8, true],
    [12, false],
    [14, true],
  ] as const) {
    pintar(img, x, 3, 0x5a1a10);
    pintar(img, x + 1, 3, 0x7a2a18);
    if (folha) {
      pintar(img, x, 1, 0x58b03c);
      pintar(img, x + 1, 1, 0x3a8a2c);
      pintar(img, x, 2, 0x58b03c);
    }
  }
  return img;
}

/** Nuvem de pernilongos (2 quadros): corpinhos escuros com asas claras em posições que mudam. */
export const LARGURA_NUVEM = 18;
function enxame(pos: readonly [number, number][], corpo: number, asa: number, listra?: number): Imagem {
  const img = criarImagem(LARGURA_NUVEM, 14);
  for (const [x, y] of pos) {
    pintar(img, x, y, corpo);
    pintar(img, x + 1, y, listra ?? corpo);
    pintar(img, x, y - 1, asa);
  }
  return img;
}
const POS_A: [number, number][] = [
  [2, 4],
  [7, 2],
  [12, 5],
  [4, 9],
  [10, 10],
  [15, 8],
  [8, 6],
];
const POS_B: [number, number][] = [
  [3, 6],
  [8, 3],
  [13, 3],
  [2, 11],
  [9, 9],
  [14, 11],
  [6, 7],
];
export function folhaPernilongos(): Imagem {
  const folha = criarImagem(LARGURA_NUVEM * 2, 14);
  [POS_A, POS_B].forEach((pos, i) => {
    const q = enxame(pos, 0x2a2030, 0xc8d8e8);
    colarBase(folha, q, i * LARGURA_NUVEM, LARGURA_NUVEM, 14);
  });
  return folha;
}
export function folhaMarimbondos(): Imagem {
  const folha = criarImagem(LARGURA_NUVEM * 2, 14);
  [POS_B, POS_A].forEach((pos, i) => {
    const q = enxame(pos, 0x1c1426, 0xe8f0ff, 0xf0c020);
    colarBase(folha, q, i * LARGURA_NUVEM, LARGURA_NUVEM, 14);
  });
  return folha;
}

/** Casa de marimbondos: ninho de "papel" (fibra vegetal mastigada) em camadas, pendurado. */
export function casaMarimbondos(): Imagem {
  return contornar(
    deMatriz(
      [
        '....m....',
        '....m....',
        '..BBBBB..',
        '.BbbbbbB.',
        'BBBBBBBBB',
        'BbbbbbbbB',
        'BBBBBBBBB',
        'BbbbbbbbB',
        '.BBBBBBB.',
        '.BbbObbB.',
        '..BBOBB..',
        '...BBB...',
      ],
      { m: 0x5a4030, B: 0xc8b89c, b: 0x9a8a70, O: 0x2a2018 },
    ),
    CONTORNO,
  );
}

// ——— Mundo 2: Boitatá (serpente de fogo) e Mula-sem-cabeça (criatura de fogo que investe) ———
// Originais, sem referência a personagens de terceiros; sem quadros de morte (SC-001).
const PALETA_FOGO: Paleta = {
  W: 0xfff6b8, // núcleo incandescente
  Y: 0xffcc33, // chama amarela
  O: 0xff7417, // chama laranja
  R: 0xd93226, // brasa vermelha
  C: 0x362a38, // carvão
  e: 0x64f0ff, // olho luminoso
};

export const LARGURA_BOITATA = 26;
export const ALTURA_BOITATA = 10;
export const QUADROS_BOITATA = ['0', '1'] as const;

const BOITATA = [
  [
    '................OOOOOO..',
    '...OOOO.......OOYYYYeYO.',
    '.OOYYYYOO...OOYYWWWWYYOO',
    'OYYWWWWYYOOOYYWWOOOOYYO.',
    '.OORRRRYYYYYRRRR....RR..',
    '...RRRRROOOOR...........',
  ],
  [
    '....OOOO........OOOOOO..',
    '..OOYYYYOO....OOYYYYeYO.',
    'OOYYWWWWYYOOOOYYWWWWYYOO',
    '.OORRRRYYYYYYYWWOOOOYYO.',
    '....RRRROOOOOORR....RR..',
    '........RRRRR...........',
  ],
];

export function folhaBoitata(): Imagem {
  const folha = criarImagem(LARGURA_BOITATA * 2, ALTURA_BOITATA);
  BOITATA.forEach((q, i) =>
    colarBase(
      folha,
      contornar(deMatriz(q, PALETA_FOGO), CONTORNO),
      i * LARGURA_BOITATA,
      LARGURA_BOITATA,
      ALTURA_BOITATA,
    ),
  );
  return folha;
}

export const LARGURA_MULA = 26;
export const ALTURA_MULA = 11;
export const QUADROS_MULA = ['0', '1'] as const;

const MULA = [
  [
    '..............YYWY....',
    '.............OYYYYO...',
    '............OOYWWYOO..',
    '...OO......CCCCCCCC...',
    '..OYYCCCCCCCCCCCCCC...',
    '...CCCCCCCCCCCCCCCC...',
    '....CCC........CCC....',
    '...CC..CC....CC..CC...',
    '..OO....OO..OO....OO..',
  ],
  [
    '.............YYWY.....',
    '............OYYYYO....',
    '............OOYWWYOO..',
    '..OYY......CCCCCCCC...',
    '...OOCCCCCCCCCCCCCC...',
    '....CCCCCCCCCCCCCCC...',
    '.....CCC......CCC.....',
    '......CC.CC..CC.CC....',
    '......OO..OOOO..OO....',
  ],
];

export function folhaMula(): Imagem {
  const folha = criarImagem(LARGURA_MULA * 2, ALTURA_MULA);
  MULA.forEach((q, i) =>
    colarBase(
      folha,
      contornar(deMatriz(q, PALETA_FOGO), CONTORNO),
      i * LARGURA_MULA,
      LARGURA_MULA,
      ALTURA_MULA,
    ),
  );
  return folha;
}

/** Redemoinho do Saci (3 quadros): funil de poeira e folhas; só o gorro vermelho aparece no alto. */
export const LARGURA_SACI = 18;
export const ALTURA_SACI = 32;
export function folhaSaci(): Imagem {
  const folha = criarImagem(LARGURA_SACI * 3, ALTURA_SACI);
  for (let q = 0; q < 3; q++) {
    const img = criarImagem(LARGURA_SACI, ALTURA_SACI);
    for (let y = 4; y < ALTURA_SACI; y++) {
      const raio = 1.5 + ((ALTURA_SACI - y) / ALTURA_SACI) * 7;
      for (let k = 0; k < 3; k++) {
        const fase = (y * 0.55 + q * 2.1 + (k * Math.PI * 2) / 3) % (Math.PI * 2);
        const x = Math.round(LARGURA_SACI / 2 + Math.sin(fase) * raio);
        const frente = Math.cos(fase) > 0;
        pintar(img, x, y, frente ? 0xe8d4a8 : 0xb89c70, frente ? 230 : 150);
      }
      if (ruido(y, q, 9) < 0.12) {
        const x = Math.round(LARGURA_SACI / 2 + Math.sin(y + q) * raio);
        pintar(img, x, y, 0x58b03c);
      }
    }
    // Gorro vermelho girando no topo.
    const gx = 7 + (q % 2);
    for (const [dx, dy] of [
      [2, 0],
      [1, 1],
      [2, 1],
      [0, 2],
      [1, 2],
      [2, 2],
      [3, 2],
      [0, 3],
      [1, 3],
      [2, 3],
      [3, 3],
    ] as const)
      pintar(img, gx + dx, dy, dy === 0 ? 0xff8a8a : 0xd81e2a);
    colarBase(folha, contornarNoLugar(img, 0x6a5a40), q * LARGURA_SACI, LARGURA_SACI, ALTURA_SACI);
  }
  return folha;
}

const CAIXA: Paleta = {
  A: 0x9aa8bc, // metal (luz)
  a: 0x6e7c94, // metal
  s: 0x46506a, // sombra
  O: 0xff7d1f, // faixa laranja
  W: 0xffffff, // pictograma do capacete
  h: 0x2a2030, // alça e interior
};

/** Caixa de equipamento fechada (maleta metálica, faixa laranja, pictograma de capacete) e aberta. */
const CAIXA_FECHADA = [
  '.....hhhh.....',
  '.....h..h.....',
  'AAAAAAAAAAAAAa',
  'AaaaaaaaaaaaAs',
  'OOOOOWWWOOOOOs',
  'OOOOWWWWWOOOOs',
  'aaaWWWWWWWaaas',
  'aaaaaaaaaaaaas',
  'aaaaaaaaaaaaas',
  'ssssssssssssss',
];
const CAIXA_ABERTA = [
  'AAAAAAAAAAAAA.',
  'aaaaaaaaaaaaas',
  '..............',
  '..............',
  'AhhhhhhhhhhhhA',
  'OOOOOOOOOOOOOs',
  'aaaaaaaaaaaaas',
  'aaaaaaaaaaaaas',
  'aaaaaaaaaaaaas',
  'ssssssssssssss',
];
export const LARGURA_CAIXA = 16;
export const QUADROS_CAIXA = ['fechada', 'aberta'] as const;
export function folhaCaixa(): Imagem {
  const folha = criarImagem(LARGURA_CAIXA * 2, 12);
  [CAIXA_FECHADA, CAIXA_ABERTA].forEach((q, i) =>
    colarBase(folha, contornar(deMatriz(q, CAIXA), CONTORNO), i * LARGURA_CAIXA, LARGURA_CAIXA, 12),
  );
  return folha;
}

/** Caixa de disputa (spec 009, US4): mesma maleta, faixa ciano e anel branco no lugar do capacete. */
const CAIXA_DISPUTA: Paleta = { ...CAIXA, O: 0x2bb7d6 };
const CAIXA_DISPUTA_FECHADA = [
  ...CAIXA_FECHADA.slice(0, 4),
  'OOOOWWWWOOOOOs',
  'OOOWWOOWWOOOOs',
  'aaaWWaaWWaaaas',
  'aaaaWWWWaaaaas',
  ...CAIXA_FECHADA.slice(8),
];
export function folhaCaixaDisputa(): Imagem {
  const folha = criarImagem(LARGURA_CAIXA * 2, 12);
  [CAIXA_DISPUTA_FECHADA, CAIXA_ABERTA].forEach((q, i) =>
    colarBase(folha, contornar(deMatriz(q, CAIXA_DISPUTA), CONTORNO), i * LARGURA_CAIXA, LARGURA_CAIXA, 12),
  );
  return folha;
}

/** Névoa leve do repelente em volta de Romário (pontilhado claro). */
export function nevoaRepelente(): Imagem {
  const img = criarImagem(30, 36);
  for (let y = 0; y < 36; y++)
    for (let x = 0; x < 30; x++) {
      const d = Math.hypot((x - 14.5) / 15, (y - 17.5) / 18);
      if (d < 1 && d > 0.7 && (x + y) % 3 === 0) pintar(img, x, y, 0xd8f4ff, 150);
    }
  return img;
}
