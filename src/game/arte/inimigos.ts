/**
 * Arte em pixel art de 16 bits das criaturas do bestiário, caixas de equipamento e ícones de EPIs (spec 005;
 * MIT, registrado em ASSETS.md).
 *
 * Princípio III e VII / SC-001:
 * - 100 % original: tatu-bola naturalista (tons terrosos/ocres da carapaça de Tolypeutes tricinctus, sem cores ou
 *   traços de mascotes esportivos); caixa de equipamento de obra no chão (não bloco flutuante com "?").
 * - 0 quadros de morte: todas as criaturas usam apenas poses ativas, enroladas ou de voo/fuga.
 */
import {
  EPIS_BASICOS,
  EPIS_COMPLEMENTARES,
  TIPOS_CRIATURA,
  TODOS_EPIS,
  type TipoCriatura,
  type TipoEpi,
} from '../../domain/inimigos/catalogo.ts';
import { colar, contornar, criarImagem, deMatriz, pintar, type Imagem, type Paleta } from './pixel.ts';
import { CONTORNO } from './romario.ts';

// ——— 1. Tatu-bola (Tolypeutes tricinctus): 4 quadros 20×16 ———
export const QUADROS_TATU = ['andar1', 'andar2', 'bola1', 'bola2'] as const;
export const LARGURA_TATU = 20;
export const ALTURA_TATU = 16;

const PALETA_TATU: Paleta = {
  C: 0xd8b07a, // carapaça clara (queratina ocre-areia)
  c: 0xa67946, // carapaça média
  s: 0x6e4a28, // sombra e cintas móveis
  B: 0xecd0a2, // brilho dorsal
  p: 0x8c6239, // patas/focinho
  e: 0x1c1426, // olho
  u: 0x4a311c, // unhas
};

const TATU_CORPO_1 = [
  '.....BBBBBB......',
  '...BBCCCCCCc.....',
  '..BCCsCsCsCCc.cc.',
  '.BCCCsCsCsCCCcpcc',
  '.ccccsCsCsccccpepc',
  '..ccccccccccccppp',
  '...pp....pp......',
  '...uu....uu......',
];

const TATU_CORPO_2 = [
  '.....BBBBBB......',
  '...BBCCCCCCc.....',
  '..BCCsCsCsCCc.cc.',
  '.BCCCsCsCsCCCcpcc',
  '.ccccsCsCsccccpepc',
  '..ccccccccccccppp',
  '..pp......pp.....',
  '..uu......uu.....',
];

const TATU_BOLA_1 = [
  '...BBBBBB...',
  '.BBCCCCCCc..',
  'BCCsCsCsCCc.',
  'BCCsCsCsCCC.',
  'cccsCsCsccc.',
  'ccccccccccc.',
  '.ccssssscc..',
  '...ccccc....',
];

const TATU_BOLA_2 = [
  '...BBBBBB...',
  '.BBCCCCCCc..',
  'BCCCCCCCCcc.',
  'sssssssssss.',
  'CCCCCCCCCCC.',
  'sssssssssss.',
  '.ccccCCCCC..',
  '...ccccc....',
];

function centrarBase(
  quadroW: number,
  quadroH: number,
  matriz: readonly string[],
  paleta: Paleta,
  dy = 0,
): Imagem {
  const q = criarImagem(quadroW, quadroH);
  const sp = contornar(deMatriz(matriz, paleta), CONTORNO);
  colar(q, sp, Math.floor((quadroW - sp.largura) / 2), quadroH - sp.altura + dy);
  return q;
}

export function folhaTatuBola(): Imagem {
  const folha = criarImagem(LARGURA_TATU * QUADROS_TATU.length, ALTURA_TATU);
  [
    centrarBase(LARGURA_TATU, ALTURA_TATU, TATU_CORPO_1, PALETA_TATU),
    centrarBase(LARGURA_TATU, ALTURA_TATU, TATU_CORPO_2, PALETA_TATU),
    centrarBase(LARGURA_TATU, ALTURA_TATU, TATU_BOLA_1, PALETA_TATU),
    centrarBase(LARGURA_TATU, ALTURA_TATU, TATU_BOLA_2, PALETA_TATU),
  ].forEach((q, i) => colar(folha, q, i * LARGURA_TATU, 0));
  return folha;
}

// ——— 2. Quero-quero (Vanellus chilensis): 3 quadros 20×18 ———
export const QUADROS_QUERO = ['pousado', 'voo1', 'voo2'] as const;
export const LARGURA_QUERO = 20;
export const ALTURA_QUERO = 18;

const PALETA_QUERO: Paleta = {
  G: 0xaeb6c4, // dorso cinza
  g: 0x7a8292, // asa sombra
  N: 0x262433, // peito/penacho preto
  W: 0xf5f7fa, // ventre branco
  R: 0xe03c3c, // olho vermelho / esporão
  b: 0xd9738c, // bico e pernas rosadas
};

const QUERO_POUSADO = [
  'NN......GGGG....',
  '..NNNN.GGGRWG...',
  '....GGGGGGNNb...',
  '....GGGGgNNN....',
  '.....WWWWWW.....',
  '......b..b......',
  '......b..b......',
  '.....bb..bb.....',
];

const QUERO_VOO_1 = [
  '....GGGG........',
  '...GGGGGG..NN...',
  '..GGGGGGGGGRWb..',
  '...WWWWWWNNN....',
  '.....bb..bb.....',
];

const QUERO_VOO_2 = [
  '..........NN....',
  '...GGGGGGGRWb...',
  '..WWWWWWWWNNN...',
  '...gggggggg.....',
  '....ggggg.......',
];

export function folhaQueroQuero(): Imagem {
  const folha = criarImagem(LARGURA_QUERO * QUADROS_QUERO.length, ALTURA_QUERO);
  [
    centrarBase(LARGURA_QUERO, ALTURA_QUERO, QUERO_POUSADO, PALETA_QUERO),
    centrarBase(LARGURA_QUERO, ALTURA_QUERO, QUERO_VOO_1, PALETA_QUERO, -3),
    centrarBase(LARGURA_QUERO, ALTURA_QUERO, QUERO_VOO_2, PALETA_QUERO, -3),
  ].forEach((q, i) => colar(folha, q, i * LARGURA_QUERO, 0));
  return folha;
}

// ——— 3. Formigueiro de saúvas (24×12) ———
const PALETA_FORMIGUEIRO: Paleta = {
  T: 0xd47642, // terra solta clara
  t: 0xa85228, // latossolo
  s: 0x6e3218, // entrada/sombra
  f: 0x3b1d12, // saúvas
  v: 0x74c442, // folha cortada
};

export function formigueiro(): Imagem {
  return contornar(
    deMatriz(
      [
        '........TTTT........',
        '......TTTssTTT......',
        '....TTTTssssTTTT....',
        '..v..TTTTTTTTtt..v..',
        '.ffTTTTTTTTTTTTttff.',
        'tttttttttttttttttttt',
      ],
      PALETA_FORMIGUEIRO,
    ),
    CONTORNO,
  );
}

// ——— 4. Pernilongos: 2 quadros 18×16 ———
export const QUADROS_INSETOS = ['0', '1'] as const;
export const LARGURA_INSETOS = 18;
export const ALTURA_INSETOS = 16;

export function folhaPernilongos(): Imagem {
  const folha = criarImagem(LARGURA_INSETOS * 2, ALTURA_INSETOS);
  const pts0: readonly [number, number][] = [
    [4, 4],
    [11, 3],
    [7, 8],
    [13, 9],
    [5, 12],
    [10, 13],
  ];
  const pts1: readonly [number, number][] = [
    [5, 3],
    [12, 5],
    [6, 9],
    [12, 8],
    [4, 11],
    [11, 12],
  ];
  [pts0, pts1].forEach((pts, q) => {
    const ox = q * LARGURA_INSETOS;
    for (const [x, y] of pts) {
      pintar(folha, ox + x - 1, y - 1, 0xdbe8ff);
      pintar(folha, ox + x + 1, y - 1, 0xdbe8ff);
      pintar(folha, ox + x, y, 0x2c2438);
      pintar(folha, ox + x + 1, y + 1, 0x564868);
    }
  });
  return folha;
}

// ——— 5. Marimbondos: casa (12×14) + enxame em 2 quadros 18×16 ———
export function casaMarimbondos(): Imagem {
  return contornar(
    deMatriz(['....ss....', '..CCCCCC..', '.CCCCCCCC.', 'CCCCCCCCcc', '.CCCCCCcc.', '..cossoc..'], {
      C: 0xc9b48c,
      c: 0x94805e,
      s: 0x4f422e,
      o: 0x1c1426,
    }),
    CONTORNO,
  );
}

export function folhaMarimbondos(): Imagem {
  const folha = criarImagem(LARGURA_INSETOS * 2, ALTURA_INSETOS);
  const pts0: readonly [number, number][] = [
    [4, 5],
    [11, 4],
    [8, 9],
    [13, 11],
    [5, 12],
  ];
  const pts1: readonly [number, number][] = [
    [5, 4],
    [12, 6],
    [7, 8],
    [12, 10],
    [6, 13],
  ];
  [pts0, pts1].forEach((pts, q) => {
    const ox = q * LARGURA_INSETOS;
    for (const [x, y] of pts) {
      pintar(folha, ox + x, y - 1, 0xf2f7ff);
      pintar(folha, ox + x - 1, y, 0x1c1426);
      pintar(folha, ox + x, y, 0xffc82e);
      pintar(folha, ox + x + 1, y, 0xc4431d);
    }
  });
  return folha;
}

// ——— 6. Redemoinho do Saci: 3 quadros 20×24 (nunca humanoide pisável — Princípio VII) ———
export const QUADROS_SACI = ['0', '1', '2'] as const;
export const LARGURA_SACI = 20;
export const ALTURA_SACI = 24;

export function folhaSaci(): Imagem {
  const folha = criarImagem(LARGURA_SACI * QUADROS_SACI.length, ALTURA_SACI);
  for (let q = 0; q < 3; q++) {
    const sub = criarImagem(LARGURA_SACI - 2, ALTURA_SACI - 2);
    for (let y = 1; y < sub.altura - 1; y++) {
      const t = 1 - y / sub.altura;
      const raio = 2 + t * 6.2;
      const centro = sub.largura / 2 + Math.sin(y * 0.55 + q * 2.1) * 1.8;
      const x0 = Math.max(0, Math.floor(centro - raio));
      const x1 = Math.min(sub.largura - 1, Math.ceil(centro + raio));
      for (let x = x0; x <= x1; x++) {
        if ((x + y + q) % 2 !== 0) continue;
        const folhaSeca = (x * 3 + y + q * 2) % 9 === 0;
        const gorro = y < 5 && Math.abs(x - centro) < 1.6 && q === y % 3;
        const cor = gorro ? 0xd93829 : folhaSeca ? 0x7ea644 : y % 3 === 0 ? 0xe6c295 : 0xc48b58;
        pintar(sub, x, y, cor);
      }
    }
    colar(folha, contornar(sub, CONTORNO), q * LARGURA_SACI, 0);
  }
  return folha;
}

// ——— 7. Boitatá (serpente de fogo, Mundo 2): 2 quadros 26×16 ———
export const QUADROS_BOITATA = ['0', '1'] as const;
export const LARGURA_BOITATA = 26;
export const ALTURA_BOITATA = 16;

const PALETA_FOGO: Paleta = {
  W: 0xfff6b8, // núcleo incandescente
  Y: 0xffcc33, // chama amarela
  O: 0xff7417, // chama laranja
  R: 0xd93226, // brasa vermelha
  C: 0x362a38, // carvão/crina escura
  e: 0x64f0ff, // olho luminoso
};

const BOITATA_0 = [
  '................OOOOOO..',
  '...OOOO.......OOYYYYeYO.',
  '.OOYYYYOO...OOYYWWWWYYOO',
  'OYYWWWWYYOOOYYWWOOOOYYO.',
  '.OORRRRYYYYYRRRR....RR..',
  '...RRRRROOOOR...........',
];

const BOITATA_1 = [
  '....OOOO........OOOOOO..',
  '..OOYYYYOO....OOYYYYeYO.',
  'OOYYWWWWYYOOOOYYWWWWYYOO',
  '.OORRRRYYYYYYYWWOOOOYYO.',
  '....RRRROOOOOORR....RR..',
  '........RRRRR...........',
];

export function folhaBoitata(): Imagem {
  const folha = criarImagem(LARGURA_BOITATA * 2, ALTURA_BOITATA);
  [
    centrarBase(LARGURA_BOITATA, ALTURA_BOITATA, BOITATA_0, PALETA_FOGO, -2),
    centrarBase(LARGURA_BOITATA, ALTURA_BOITATA, BOITATA_1, PALETA_FOGO, -2),
  ].forEach((q, i) => colar(folha, q, i * LARGURA_BOITATA, 0));
  return folha;
}

// ——— 8. Mula-sem-cabeça (Mundo 2): 2 quadros 26×22 ———
export const QUADROS_MULA = ['0', '1'] as const;
export const LARGURA_MULA = 26;
export const ALTURA_MULA = 22;

const MULA_0 = [
  '..............YYWY....',
  '.............OYYYYO...',
  '............OOYWWYOO..',
  '...OO......CCCCCCCC...',
  '..OYYCCCCCCCCCCCCCC...',
  '...CCCCCCCCCCCCCCCC...',
  '....CCC........CCC....',
  '...CC..CC....CC..CC...',
  '..OO....OO..OO....OO..',
];

const MULA_1 = [
  '.............YYWY.....',
  '............OYYYYO....',
  '............OOYWWYOO..',
  '..OYY......CCCCCCCC...',
  '...OOCCCCCCCCCCCCCC...',
  '....CCCCCCCCCCCCCCC...',
  '.....CCC......CCC.....',
  '......CC.CC..CC.CC....',
  '......OO..OOOO..OO....',
];

export function folhaMula(): Imagem {
  const folha = criarImagem(LARGURA_MULA * 2, ALTURA_MULA);
  [
    centrarBase(LARGURA_MULA, ALTURA_MULA, MULA_0, PALETA_FOGO),
    centrarBase(LARGURA_MULA, ALTURA_MULA, MULA_1, PALETA_FOGO),
  ].forEach((q, i) => colar(folha, q, i * LARGURA_MULA, 0));
  return folha;
}

// ——— 9. Caixa de equipamento de campo (FR-007): 2 quadros 18×16 ———
export const QUADROS_CAIXA = ['fechada', 'aberta'] as const;
export const LARGURA_CAIXA = 18;
export const ALTURA_CAIXA = 16;

const PALETA_CAIXA: Paleta = {
  P: 0xffb04a, // tampa laranja luz
  O: 0xff7d1f, // corpo laranja obra
  o: 0xc9501a, // sombra
  R: 0xf2f6fa, // faixa refletiva / emblema EPI
  A: 0x8e9bb0, // fecho metálico
  I: 0x2c2640, // interior escuro
};

const CAIXA_FECHADA = [
  '..PPPPPPPPPP..',
  '.POOOOOOOOOOo.',
  '.PRRRRRRRRRRo.',
  '.POOOOAAOOOOo.',
  '.POORRRRROOOo.',
  '.POOOORROOOOo.',
  '.pooooooooooo.',
];

const CAIXA_ABERTA = [
  '.PPPPPPPPPPPP.',
  '.PIIIIIIIIIIo.',
  '.IIIIIIIIIIII.',
  '.POOOOAAOOOOo.',
  '.POORRRRROOOo.',
  '.POOOORROOOOo.',
  '.pooooooooooo.',
];

export function folhaCaixa(): Imagem {
  const folha = criarImagem(LARGURA_CAIXA * 2, ALTURA_CAIXA);
  [
    centrarBase(LARGURA_CAIXA, ALTURA_CAIXA, CAIXA_FECHADA, PALETA_CAIXA),
    centrarBase(LARGURA_CAIXA, ALTURA_CAIXA, CAIXA_ABERTA, PALETA_CAIXA),
  ].forEach((q, i) => colar(folha, q, i * LARGURA_CAIXA, 0));
  return folha;
}

// ——— 10. Ícones 16×16 dos 7 EPIs (HUD, coleta e enciclopédia) ———
const PALETA_EPI: Paleta = {
  W: 0xffffff,
  H: 0xdfe4ee,
  h: 0x9aa6b8,
  O: 0xff7d1f,
  o: 0xc9501a,
  N: 0x34457e,
  n: 0x222c58,
  B: 0x8c552b,
  b: 0x4a2a14,
  L: 0xd9a85b, // raspa de couro
  l: 0x9e6f32,
  G: 0x4dbf6b, // frasco repelente
  g: 0x2d8546,
};

const ICONES_EPI: Readonly<Record<TipoEpi, readonly string[]>> = {
  capacete: [
    '...WWWWWW...',
    '..WHHHHHOh..',
    '.WHHHHHHOHh.',
    '.HHHHHHHHHh.',
    'hhhhhhhhhhhh',
    '..h......h..',
    '...hhhhhh...',
  ],
  camisa: ['..OOOOOOOO..', '.OOOOOOOOOO.', 'OO.RRRRRR.OO', 'OO.OOOOOO.OO', 'OO.RRRRRR.OO', 'oo.oooooo.oo'],
  calca: ['..NNNNNNNN..', '..NNNNNNNN..', '..NNN..NNN..', '..WRR..RRW..', '..NNN..NNN..', '..nnn..nnn..'],
  botina: ['..BBBB....', '..BBBB....', '..BBBBB...', '..BBBBBBBB', '.BBBBBBBBB', '.bbbbbbbbb'],
  perneira: ['..LLLL..LLLL', '..LllL..LllL', '..LRRL..LRRL', '..LllL..LllL', '..LLLL..LLLL', '..llll..llll'],
  luvas: ['.LL.LL..LL..', 'LLLLLL.LLLLL', 'LLLLll.LLLll', '.LLLL...LLLL', '.RRRR...RRRR', '.llll...llll'],
  repelente: [
    '....WWWW....',
    '.....hh.....',
    '...GGGGGG...',
    '...GWWWWG...',
    '...GGOOGG...',
    '...GGGGgg...',
    '....gggg....',
  ],
};

export function iconeEpi(tipo: TipoEpi): Imagem {
  const q = criarImagem(16, 16);
  const sp = contornar(deMatriz(ICONES_EPI[tipo], PALETA_EPI), CONTORNO);
  colar(q, sp, Math.floor((16 - sp.largura) / 2), Math.floor((16 - sp.altura) / 2));
  return q;
}

/** Retrato compacto de cada criatura para a enciclopédia do Bestiário (FR-009). */
export function retratoCriatura(tipo: TipoCriatura): Imagem {
  switch (tipo) {
    case 'tatu-bola':
      return centrarBase(24, 20, TATU_CORPO_1, PALETA_TATU, -2);
    case 'quero-quero':
      return centrarBase(24, 20, QUERO_POUSADO, PALETA_QUERO, -1);
    case 'formigueiro':
      return formigueiro();
    case 'pernilongos': {
      const f = folhaPernilongos();
      const q = criarImagem(LARGURA_INSETOS, ALTURA_INSETOS);
      colar(q, f, 0, 0);
      return q;
    }
    case 'marimbondos':
      return casaMarimbondos();
    case 'saci': {
      const f = folhaSaci();
      const q = criarImagem(LARGURA_SACI, ALTURA_SACI);
      colar(q, f, 0, 0);
      return q;
    }
    case 'boitata':
      return centrarBase(LARGURA_BOITATA, ALTURA_BOITATA, BOITATA_0, PALETA_FOGO, -2);
    case 'mula-sem-cabeca':
      return centrarBase(LARGURA_MULA, ALTURA_MULA, MULA_0, PALETA_FOGO);
  }
}

export { EPIS_BASICOS, EPIS_COMPLEMENTARES, TIPOS_CRIATURA, TODOS_EPIS };
