/**
 * Arte do nivelamento gerada por código (MIT; ver ASSETS.md): mira de 4 m com graduação em "E", mira recolhida na
 * aljava, nível automático no tripé (luneta a 1,50 m) e Lagartonho, o teiú auxiliar (spec 008 US2: corpo escuro
 * com faixas claras, papo amarelo, colete laranja refletivo e capacete; não montável).
 */
import { colar, contornar, criarImagem, deMatriz, pintar, type Imagem, type Paleta } from './pixel.ts';
import { CONTORNO, PALETA_ROMARIO } from './romario.ts';

/** 1 m = 16 px; a mira tem 4,00 m (regras.comprimentoMiraM). */
export const ALTURA_MIRA_PX = 64;

const MIRA = { face: 0xfafafa, e: 0x1c1426, metro: 0xe8392a, lateral: 0xb9c2d0, base: 0x5c6678 };

/** Mira vertical: face branca com marcas em "E" a cada 0,25 m e faixa vermelha a cada metro. */
export function mira(): Imagem {
  const largura = 4;
  const img = criarImagem(largura, ALTURA_MIRA_PX);
  for (let y = 0; y < ALTURA_MIRA_PX; y++) {
    const doChao = ALTURA_MIRA_PX - 1 - y;
    for (let x = 0; x < largura; x++) {
      let cor = x === largura - 1 ? MIRA.lateral : MIRA.face;
      if (doChao % 16 === 15 && x < largura - 1) cor = MIRA.metro;
      else if (doChao % 4 === 1 && x < 2) cor = MIRA.e;
      else if (doChao % 4 === 2 && x === 0) cor = MIRA.e;
      pintar(img, x, y, cor);
    }
  }
  for (let x = 0; x < largura; x++) pintar(img, x, ALTURA_MIRA_PX - 1, MIRA.base);
  return contornar(img, CONTORNO);
}

/** Mira recolhida (telescópica) carregada nas costas. */
export function miraRecolhida(): Imagem {
  const img = criarImagem(3, 18);
  for (let y = 0; y < 18; y++) {
    for (let x = 0; x < 3; x++) {
      let cor = x === 2 ? MIRA.lateral : MIRA.face;
      if (y % 6 === 2 && x < 2) cor = MIRA.metro;
      if (y === 0 || y === 17) cor = MIRA.base;
      pintar(img, x, y, cor);
    }
  }
  return contornar(img, CONTORNO);
}

const PALETA_NIVEL: Paleta = {
  A: 0xf6e7a8, // corpo do nível (luz)
  B: 0xe2c25a, // corpo
  b: 0xa8862c, // corpo (sombra)
  L: 0x2a3550, // objetiva
  l: 0x7ea6d8, // reflexo da lente
  g: 0x9aa6b8, // base nivelante
  M: 0xd8a040, // perna do tripé (madeira)
  m: 0x9a6a24, // perna (sombra)
  P: 0x5c6678, // ponteira
};

const NIVEL = [
  '...AAAAAA....',
  'lLBBBBBBBBLl.',
  '.LBBBBBBBbL..',
  '...bbbbbbb...',
  '....ggggg....',
  '.....MmM.....',
  '....MmMmM....',
  '....M.m.M....',
  '....M.m.M....',
  '...M..m..M...',
  '...M..m..M...',
  '...M..m..M...',
  '..M...m...M..',
  '..M...m...M..',
  '..M...m...M..',
  '..M...m...M..',
  '.M....m....M.',
  '.M....m....M.',
  '.M....m....M.',
  '.M....m....M.',
  'M.....m.....M',
  'M.....m.....M',
  'M.....m.....M',
  'M.....m.....M',
  'P.....P.....P',
];

/** Altura da luneta acima da base do sprite contornado (px): a linha de visada fica a hi = 1,50 m = 24 px. */
export const LUNETA_PX = 24;

export function nivelTripe(): Imagem {
  return contornar(deMatriz(NIVEL, PALETA_NIVEL), CONTORNO);
}

const PALETA_TEIU: Paleta = {
  ...PALETA_ROMARIO,
  K: 0x3e3a48, // pele escura
  k: 0x2a2632, // sombra
  L: 0x625e74, // brilho
  W: 0xefe4c4, // faixas claras
  Y: 0xffd23a, // papo amarelo
  y: 0xd09a22,
  e: 0xffffff,
  E: 0x1c1426,
  T: 0xe8587a, // língua bífida
  H: 0xffffff, // capacete
  h: 0xc3cad9,
};

const CABECA = ['..LLKKKK...', '.LKKKKeEK..', 'KKKKKKKKKKK', 'KKKKKKKKKKT', 'YYYYYYYYk.T', '.yyYYYk....'];
const CAPACETE = ['..HHHH.', '.HHHHHH', 'hhhhhhh'];
const CORPO = [
  '..OOOOOOOOOO..',
  '.POOOOOOOOOOOo',
  'RRRRRRRRRRRRRr',
  'POOOOOOOOOOOoo',
  'KWKKWKKWKKWKKK',
  '.kkkkkkkkkkkk.',
];
const CAUDA = ['..........LKKKKK', '....KKWKKWKKWKKK', 'KKWKKWKKWKKWKKKk', '.......kkkkkkkkk'];
const PATAS: Readonly<Record<string, readonly string[]>> = {
  frente: ['.KK', 'KK.', 'K..', 'kk.'],
  tras: ['KK.', '.KK', '..K', '.kk'],
  reta: ['KK', 'KK', 'KK', 'kk'],
};

/** Corpo do teiú em pé (lendo o nível): cauda no chão, corpo vertical, cabeça olhando para a luneta. */
const EM_PE = [
  '....LLKKKK..',
  '...LKKKKeEK.',
  '...KKKKKKKKK',
  '...YYYYYYYk.',
  '....yYYYk...',
  '..OOOOOOO...',
  '.POOOOOOOo..',
  '.RRRRRRRRr..',
  '.POOOOOOoo.K',
  '.POOOOOOoo.K',
  '.RRRRRRRRr.K',
  '.POOOOOOoo..',
  '..KWKKWKK...',
  '..KKKKKKK...',
  '..KK...KK...',
  '..KK...KK...',
  'KKKKW..KKk..',
  'WKKkk..kkk..',
];

export const QUADROS_LAGARTONHO = ['correr1', 'correr2', 'lendo'] as const;
export const LARGURA_LAGARTONHO = 40;
export const ALTURA_LAGARTONHO = 24;

const parte = (linhas: readonly string[]) => contornar(deMatriz(linhas, PALETA_TEIU), CONTORNO);

function quadroCorrida(fase: 0 | 1): Imagem {
  const q = criarImagem(LARGURA_LAGARTONHO, ALTURA_LAGARTONHO);
  const base = ALTURA_LAGARTONHO - 1; // linha do contorno inferior das patas
  const patasTras = fase === 0 ? 'frente' : 'tras';
  const patasFrente = fase === 0 ? 'tras' : 'frente';
  const dy = fase === 0 ? 0 : -1;
  colar(q, parte(PATAS[patasTras]!), 11, base - 5);
  colar(q, parte(PATAS[patasFrente]!), 23, base - 5);
  colar(q, parte(CAUDA), 0, base - 9 + dy);
  colar(q, parte(CORPO), 12, base - 11 + dy);
  colar(q, parte(PATAS[patasFrente === 'tras' ? 'frente' : 'tras']!), 21, base - 5);
  colar(q, parte(PATAS[patasTras === 'tras' ? 'frente' : 'tras']!), 14, base - 5);
  colar(q, parte(CABECA), 25, base - 14 + dy);
  colar(q, parte(CAPACETE), 26, base - 17 + dy);
  return q;
}

function quadroLendo(): Imagem {
  const q = criarImagem(LARGURA_LAGARTONHO, ALTURA_LAGARTONHO);
  colar(q, parte(CAUDA), 0, ALTURA_LAGARTONHO - 6);
  const corpo = parte(EM_PE);
  colar(q, corpo, 14, ALTURA_LAGARTONHO - corpo.altura);
  colar(q, parte(CAPACETE), 17, ALTURA_LAGARTONHO - corpo.altura - 2);
  return q;
}

export function folhaLagartonho(): Imagem {
  const folha = criarImagem(LARGURA_LAGARTONHO * QUADROS_LAGARTONHO.length, ALTURA_LAGARTONHO);
  [quadroCorrida(0), quadroCorrida(1), quadroLendo()].forEach((q, i) =>
    colar(folha, q, i * LARGURA_LAGARTONHO, 0),
  );
  return folha;
}
