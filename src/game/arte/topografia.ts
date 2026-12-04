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

export const PALETA_TEIU: Paleta = {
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

/** Estilo do auxiliar: Lagartonho (escuro, colete laranja) ou Teiúzito (faixas pretas e brancas, limão, teodolito). */
export interface EstiloTeiu {
  readonly id: string;
  readonly paleta: Paleta;
  readonly teodolito: boolean;
}

export const ESTILO_LAGARTONHO: EstiloTeiu = { id: 'lagartonho', paleta: PALETA_TEIU, teodolito: false };

/** Teiúzito (spec 008 US5): corpo claro com faixas pretas, papo e colete amarelo-limão fluorescente. */
const PALETA_TEIUZITO: Paleta = {
  ...PALETA_TEIU,
  K: 0xd2d6df, // corpo claro
  k: 0x9aa0ad, // sombra
  L: 0xeef1f6, // brilho
  W: 0x1d1b25, // faixas pretas
  Y: 0xcbf400, // papo amarelo-limão
  y: 0x8fb300,
  P: 0xe6ff63, // colete (luz)
  O: 0xcdf51f, // colete amarelo-limão
  o: 0x8fb300, // colete (sombra)
};

export const ESTILO_TEIUZITO: EstiloTeiu = { id: 'teiuzito', paleta: PALETA_TEIUZITO, teodolito: true };

/** Teodolito em miniatura (o trocadilho do nome: teiú + teodolito) preso às costas. */
const TEODOLITO = ['.gg.', 'gBBg', 'BZZB', 'BZZB', '.bb.'];
const PALETA_TEODOLITO: Paleta = { g: 0x9aa4b4, B: 0x3a3f4c, b: 0x1d2028, Z: 0xcbf400 };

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

export const QUADROS_LAGARTONHO = [
  'correr1',
  'correr2',
  'lendo',
  'montar',
  'estacao',
  'saltar',
  'comemorar',
] as const;
export const LARGURA_LAGARTONHO = 40;
export const ALTURA_LAGARTONHO = 24;

const parte = (e: EstiloTeiu, linhas: readonly string[]) => contornar(deMatriz(linhas, e.paleta), CONTORNO);

function quadroCorrida(e: EstiloTeiu, fase: 0 | 1): Imagem {
  const q = criarImagem(LARGURA_LAGARTONHO, ALTURA_LAGARTONHO);
  const base = ALTURA_LAGARTONHO - 1; // linha do contorno inferior das patas
  const patasTras = fase === 0 ? 'frente' : 'tras';
  const patasFrente = fase === 0 ? 'tras' : 'frente';
  const dy = fase === 0 ? 0 : -1;
  colar(q, parte(e, PATAS[patasTras]!), 11, base - 5);
  colar(q, parte(e, PATAS[patasFrente]!), 23, base - 5);
  colar(q, parte(e, CAUDA), 0, base - 9 + dy);
  colar(q, parte(e, CORPO), 12, base - 11 + dy);
  colar(q, parte(e, PATAS[patasFrente === 'tras' ? 'frente' : 'tras']!), 21, base - 5);
  colar(q, parte(e, PATAS[patasTras === 'tras' ? 'frente' : 'tras']!), 14, base - 5);
  colar(q, parte(e, CABECA), 25, base - 14 + dy);
  colar(q, parte(e, CAPACETE), 26, base - 17 + dy);
  return q;
}

function quadroLendo(e: EstiloTeiu): Imagem {
  const q = criarImagem(LARGURA_LAGARTONHO, ALTURA_LAGARTONHO);
  colar(q, parte(e, CAUDA), 0, ALTURA_LAGARTONHO - 6);
  const corpo = parte(e, EM_PE);
  colar(q, corpo, 14, ALTURA_LAGARTONHO - corpo.altura);
  colar(q, parte(e, CAPACETE), 17, ALTURA_LAGARTONHO - corpo.altura - 2);
  return q;
}

/** Pernas do tripé do nível montado pelo teiú (FR-003: montar nível). */
const TRIPE_MINI = ['..M.M..', '..M.M..', '.M..M..', '.M...M.', 'M....M.', 'M.....M'];
/** Estação total carregada nas patas da frente (FR-003: montar estação total). */
const ESTACAO_MINI = ['.gg.', 'BBBB', 'BLlB', 'bbbb', '.gg.'];

/** Agachado, olhando para baixo, com o tripé à frente (montando o nível). */
function quadroMontar(e: EstiloTeiu): Imagem {
  const q = criarImagem(LARGURA_LAGARTONHO, ALTURA_LAGARTONHO);
  const base = ALTURA_LAGARTONHO - 1;
  colar(q, parte(e, PATAS.reta!), 13, base - 5);
  colar(q, parte(e, PATAS.reta!), 22, base - 5);
  colar(q, parte(e, CAUDA), 0, base - 8);
  colar(q, parte(e, CORPO), 12, base - 10);
  colar(q, parte(e, CABECA), 25, base - 10);
  colar(q, parte(e, CAPACETE), 26, base - 13);
  colar(q, parte(e, TRIPE_MINI), 33, base - 6);
  return q;
}

/** Em pé, segurando a estação total diante do corpo. */
function quadroEstacao(e: EstiloTeiu): Imagem {
  const q = quadroLendo(e);
  colar(q, contornar(deMatriz(ESTACAO_MINI, PALETA_NIVEL), CONTORNO), 26, ALTURA_LAGARTONHO - 14);
  return q;
}

/** Salto: corpo esticado e erguido, patas abertas para a frente e para trás. */
function quadroSaltar(e: EstiloTeiu): Imagem {
  const q = criarImagem(LARGURA_LAGARTONHO, ALTURA_LAGARTONHO);
  const base = ALTURA_LAGARTONHO - 1;
  colar(q, parte(e, PATAS.tras!), 9, base - 6);
  colar(q, parte(e, PATAS.tras!), 15, base - 6);
  colar(q, parte(e, CAUDA), 0, base - 12);
  colar(q, parte(e, CORPO), 12, base - 14);
  colar(q, parte(e, PATAS.frente!), 21, base - 8);
  colar(q, parte(e, PATAS.frente!), 27, base - 8);
  colar(q, parte(e, CABECA), 25, base - 18);
  colar(q, parte(e, CAPACETE), 26, base - 21);
  return q;
}

/** Comemoração: em pé, nas patas de trás, com a cauda erguida e faíscas amarelas ao redor. */
function quadroComemorar(e: EstiloTeiu): Imagem {
  const q = quadroLendo(e);
  for (const [x, y] of [
    [10, 3],
    [31, 2],
    [34, 8],
    [8, 9],
  ] as const) {
    pintar(q, x, y, 0xffd23a);
    pintar(q, x + 1, y, 0xfff0c0);
    pintar(q, x, y + 1, 0xfff0c0);
  }
  return q;
}

/** Posição (canto do contorno) do teodolito de Teiúzito nas costas, por quadro (spec 008 US5, FR-009). */
const POSICAO_TEODOLITO: Readonly<Record<(typeof QUADROS_LAGARTONHO)[number], readonly [number, number]>> = {
  correr1: [14, 8],
  correr2: [14, 7],
  lendo: [11, 9],
  montar: [14, 9],
  estacao: [11, 9],
  saltar: [14, 5],
  comemorar: [11, 9],
};

export function folhaLagartonho(e: EstiloTeiu = ESTILO_LAGARTONHO): Imagem {
  const folha = criarImagem(LARGURA_LAGARTONHO * QUADROS_LAGARTONHO.length, ALTURA_LAGARTONHO);
  const quadros = {
    correr1: quadroCorrida(e, 0),
    correr2: quadroCorrida(e, 1),
    lendo: quadroLendo(e),
    montar: quadroMontar(e),
    estacao: quadroEstacao(e),
    saltar: quadroSaltar(e),
    comemorar: quadroComemorar(e),
  } as const;
  QUADROS_LAGARTONHO.forEach((nome, i) => {
    const q = quadros[nome];
    if (e.teodolito) {
      const [x, y] = POSICAO_TEODOLITO[nome];
      colar(q, contornar(deMatriz(TEODOLITO, PALETA_TEODOLITO), CONTORNO), x, y);
    }
    colar(folha, q, i * LARGURA_LAGARTONHO, 0);
  });
  return folha;
}

const PRISMA = {
  haste: 0xe8392a,
  hasteClara: 0xffffff,
  prisma: 0xff9a2a,
  prismaLuz: 0xfff0c0,
  aro: 0x5c6678,
};
/** Altura do centro do prisma acima da ponta do bastão: hs = 1,60 m = 25,6 px (regras.alturaPrismaM). */
export const PRISMA_PX = 26;

/** Bastão com prisma: haste listrada (vermelho e branco) e prisma refletor redondo a hs = 1,60 m. */
export function bastao(): Imagem {
  const altura = PRISMA_PX + 5;
  const img = criarImagem(7, altura);
  for (let y = 4; y < altura; y++) {
    const listra = Math.floor((altura - 1 - y) / 4) % 2 === 0;
    pintar(img, 3, y, listra ? PRISMA.haste : PRISMA.hasteClara);
  }
  // Prisma (círculo de 5 px) centrado a PRISMA_PX da ponta.
  const cy = altura - 1 - PRISMA_PX;
  for (let y = cy - 2; y <= cy + 2; y++) {
    for (let x = 1; x <= 5; x++) {
      const d = Math.hypot(x - 3, y - cy);
      if (d > 2.6) continue;
      pintar(img, x, y, d > 1.8 ? PRISMA.aro : x <= 3 && y <= cy ? PRISMA.prismaLuz : PRISMA.prisma);
    }
  }
  pintar(img, 3, 0, PRISMA.aro);
  pintar(img, 3, 1, PRISMA.aro);
  return contornar(img, CONTORNO);
}

const PALETA_ESTACAO: Paleta = {
  ...PALETA_NIVEL,
  A: 0xffe08a, // corpo (luz)
  B: 0xf0b83a, // corpo amarelo
  b: 0xb07e1a,
  D: 0x2e3a5c, // visor
  d: 0x7ea6d8,
};

/** Estação total no tripé: corpo alto com visor e luneta; luneta a hi = 1,50 m (24 px). */
const ESTACAO = [
  '....AAAAA....',
  '...ABBBBBb...',
  'lLLBBDdBBbLl.',
  '...BBDDBBb...',
  '...bbbbbbb...',
  '....ggggg....',
  ...NIVEL.slice(5),
];

export function estacaoTotal(): Imagem {
  return contornar(deMatriz(ESTACAO, PALETA_ESTACAO), CONTORNO);
}

/** Altura da luneta da estação acima da base do sprite contornado (px). */
export const LUNETA_ESTACAO_PX = ESTACAO.length + 1 - 3;

const FITA = { poste: 0xff7d1f, posteClaro: 0xffffff, fitaA: 0xe8392a, fitaB: 0xfff4f0, base: 0x3a3a3a };

/** Fita zebrada entre dois postes (barreira de segurança na borda do abismo — spec 003 FR-002). */
export function fitaZebrada(): Imagem {
  const largura = 14;
  const altura = 18;
  const img = criarImagem(largura, altura);
  for (const xp of [0, largura - 2]) {
    for (let y = 2; y < altura; y++) {
      const c = Math.floor(y / 3) % 2 === 0 ? FITA.poste : FITA.posteClaro;
      pintar(img, xp, y, c);
      pintar(img, xp + 1, y, c);
    }
    pintar(img, xp, altura - 1, FITA.base);
    pintar(img, xp + 1, altura - 1, FITA.base);
  }
  for (const yf of [4, 10]) {
    for (let x = 2; x < largura - 2; x++) {
      for (let k = 0; k < 2; k++)
        pintar(img, x, yf + k, Math.floor((x + k) / 2) % 2 === 0 ? FITA.fitaA : FITA.fitaB);
    }
  }
  return contornar(img, CONTORNO);
}

/**
 * Piquete de madeira (estaca de demarcação) com a cabeça pintada de laranja: coletável, 100 = +1 vida (spec 004
 * US4.3; antecipado da 005 FR-008).
 */
export function piquete(): Imagem {
  return contornar(
    deMatriz(
      ['.oO.', 'oOOO', 'OOOR', 'RRRR', 'MlMm', 'MlMm', 'MlMm', 'MlMm', 'MlMm', 'MlMm', '.Mm.', '.M..'],
      { o: 0xffd08a, O: 0xff8a2a, R: 0xc4541c, M: 0xb07a44, l: 0xd6a466, m: 0x7a4e2a },
    ),
    CONTORNO,
  );
}
