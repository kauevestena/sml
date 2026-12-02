/**
 * Arte provisória gerada por código (MIT, registrada em ASSETS.md). Romário segue a spec 008:
 * capacete de segurança branco com "S" laranja e jugular, camisa laranja de alta visibilidade com faixas
 * refletivas, calça azul-marinho com faixa, botina, bigode e pele morena. Sem boné e sem macacão.
 */
import type Phaser from 'phaser';

const PALETA: Readonly<Record<string, string>> = {
  W: '#f4f4f4', // capacete
  w: '#c3cad3', // aba/sombra do capacete
  S: '#ff7a1a', // emblema "S"
  J: '#3a3a3a', // jugular
  K: '#a8683f', // pele
  k: '#7f4b2a', // sombra da pele
  E: '#1b1b1b', // olho
  M: '#2b1a10', // bigode
  O: '#ff7a1a', // camisa laranja alta visibilidade
  o: '#d4570c', // sombra da camisa
  R: '#dfe5ea', // faixa refletiva
  N: '#22305a', // calça azul-marinho
  n: '#16203f', // sombra da calça
  B: '#5a3a1e', // botina
  b: '#3b2512', // sola
};

// Quadros de 16×32 px, olhando para a direita; o pé fica na linha 28.
const CABECA = [
  '................',
  '................',
  '................',
  '......WWWW......',
  '.....WWSSWW.....',
  '....WWWSWWWW....',
  '...wwwwwwwwwww..',
  '....JKKKKKKK....',
  '....JKKEKKEK....',
  '....JKKKKKKKK...',
  '....JKMMMMMKk...',
  '.....JKKKKKk....',
  '......kKKKk.....',
];

const TRONCO = [
  '....OOOOOOOO....',
  '...OOOOOOOOOO...',
  '...RRRRRRRRRR...',
  '...OOOOOOOOOO...',
  '..KOOOOOOOOOOK..',
  '..KoRRRRRRRRoK..',
  '...oOOOOOOOOo...',
];

const PERNAS_PARADO = [
  '....NNNNNNNN....',
  '....NNNNNNNN....',
  '....NNN..NNN....',
  '....RRR..RRR....',
  '....NNN..NNN....',
  '....nNN..NNn....',
  '....nNN..NNn....',
  '...BBBB..BBBB...',
  '...bbbb..bbbb...',
];

const PERNAS_PASSO = [
  '....NNNNNNNN....',
  '...NNNN..NNNN...',
  '...NNN....NNN...',
  '..RRR......RRR..',
  '..NNN......NNN..',
  '..nNN......NNn..',
  '.nNN........NNn.',
  'BBBB........BBBB',
  'bbbb........bbbb',
];

const PERNAS_JUNTAS = [
  '....NNNNNNNN....',
  '.....NNNNNN.....',
  '.....NNNNNN.....',
  '.....RRRRRR.....',
  '.....NNNNNN.....',
  '.....nNNNNn.....',
  '.....nNNNNn.....',
  '....BBBBBBBB....',
  '....bbbbbbbb....',
];

const PERNAS_PULO = [
  '....NNNNNNNN....',
  '...NNNN..NNNN...',
  '..NNN......NNN..',
  '..RRR.....RRR...',
  '...NNN...NNN....',
  '...BBBB.BBBB....',
  '...bbbb.bbbb....',
  '................',
  '................',
];

const TRONCO_BRACOS_ACIMA = [
  '..K.OOOOOOOO.K..',
  '..KOOOOOOOOOOK..',
  '...RRRRRRRRRR...',
  '...OOOOOOOOOO...',
  '...OOOOOOOOOO...',
  '...oRRRRRRRRo...',
  '...oOOOOOOOOo...',
];

const RODAPE = ['................', '................', '................'];

const montar = (...partes: string[][]) => partes.flat();

export const QUADROS_ROMARIO: Readonly<Record<string, readonly string[]>> = {
  parado: montar(CABECA, TRONCO, PERNAS_PARADO, RODAPE),
  andar1: montar(CABECA, TRONCO, PERNAS_PASSO, RODAPE),
  andar2: montar(CABECA, TRONCO, PERNAS_JUNTAS, RODAPE),
  pular: montar(CABECA, TRONCO_BRACOS_ACIMA, PERNAS_PULO, RODAPE),
  cair: montar(CABECA, TRONCO_BRACOS_ACIMA, PERNAS_PASSO, RODAPE),
  derrapar: montar(CABECA, TRONCO, PERNAS_PASSO, RODAPE).map((linha, i) =>
    i < 13 ? linha.slice(1) + '.' : linha,
  ),
};

export const LARGURA_QUADRO = 16;
export const ALTURA_QUADRO = 32;
/** Origem vertical do sprite no pé (linha 29 de 32). */
export const ORIGEM_Y_PE = 29 / 32;

const MARCO_RN = [
  '....SSSS....',
  '...SSbbSS...',
  '..wwwwwwww..',
  '..wWWWWWWw..',
  '..wWWWWWWw..',
  '..wWWWWWWw..',
  '..wWWWWWWw..',
  '..wWWWWWWw..',
  '..wwwwwwww..',
  '.wwwwwwwwww.',
];

function desenhar(ctx: CanvasRenderingContext2D, linhas: readonly string[], ox: number, oy: number): void {
  linhas.forEach((linha, y) => {
    for (let x = 0; x < linha.length; x++) {
      const cor = PALETA[linha[x]!];
      if (!cor) continue;
      ctx.fillStyle = cor;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}

/** Gera as texturas provisórias no TextureManager (chamado no Boot). */
export function gerarTexturas(cena: Phaser.Scene): void {
  const nomes = Object.keys(QUADROS_ROMARIO);
  const folha = document.createElement('canvas');
  folha.width = LARGURA_QUADRO * nomes.length;
  folha.height = ALTURA_QUADRO;
  const ctx = folha.getContext('2d')!;
  nomes.forEach((nome, i) => desenhar(ctx, QUADROS_ROMARIO[nome]!, i * LARGURA_QUADRO, 0));
  const textura = cena.textures.addCanvas('romario', folha);
  nomes.forEach((nome, i) => textura?.add(nome, 0, i * LARGURA_QUADRO, 0, LARGURA_QUADRO, ALTURA_QUADRO));

  const marco = document.createElement('canvas');
  marco.width = 12;
  marco.height = MARCO_RN.length;
  desenhar(marco.getContext('2d')!, MARCO_RN, 0, 0);
  cena.textures.addCanvas('marco-rn', marco);
}
