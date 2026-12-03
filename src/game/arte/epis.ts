/**
 * Ícones dos 7 EPIs e retratos das criaturas para o Bestiário e para a coleta de caixas (spec 005, FR-005, FR-006,
 * FR-009; MIT, ver ASSETS.md). Ícones 16 × 16 em pixel art com contorno; os retratos reaproveitam o primeiro
 * quadro de cada folha de criatura. Nenhum retrato mostra animal ferido (SC-001).
 */
import type { TipoCriatura } from '../../domain/inimigos/parametros.ts';
import {
  casaMarimbondos,
  folhaBoitata,
  folhaMula,
  folhaPernilongos,
  folhaQueroQuero,
  folhaSaci,
  folhaTatu,
  formigueiro,
  LARGURA_BOITATA,
  LARGURA_MULA,
  LARGURA_NUVEM,
  LARGURA_QUERO,
  LARGURA_SACI,
  LARGURA_TATU,
} from './criaturas.ts';
import { colar, contornar, criarImagem, deMatriz, type Imagem, type Paleta } from './pixel.ts';
import { CONTORNO } from './romario.ts';

export const EPIS_BASICOS = ['capacete', 'camisa', 'calca', 'botina'] as const;
export const EPIS_COMPLEMENTARES = ['perneira', 'luvas', 'repelente'] as const;
export const TODOS_EPIS = [...EPIS_BASICOS, ...EPIS_COMPLEMENTARES] as const;
export type TipoEpi = (typeof TODOS_EPIS)[number];

const LADO_ICONE = 16;

const PALETA_EPI: Paleta = {
  W: 0xffffff,
  H: 0xdfe4ee, // casco
  h: 0x9aa6b8,
  O: 0xff7d1f, // camisa laranja de segurança
  o: 0xc9501a,
  R: 0xe4ee6a, // faixa refletiva
  N: 0x34457e, // calça
  n: 0x222c58,
  B: 0x8c552b, // botina
  b: 0x4a2a14,
  L: 0xd9a85b, // raspa de couro
  l: 0x9e6f32,
  G: 0x4dbf6b, // frasco do repelente
  g: 0x2d8546,
};

const ICONES: Readonly<Record<TipoEpi, readonly string[]>> = {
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
  calca: ['..NNNNNNNN..', '..NNNNNNNN..', '..NNN..NNN..', '..RRR..RRR..', '..NNN..NNN..', '..nnn..nnn..'],
  botina: ['..BBBB....', '..BBBB....', '..BBBBB...', '..BBBBBBBB', '.BBBBBBBBB', '.bbbbbbbbb'],
  perneira: ['..LLLL..LLLL', '..LllL..LllL', '..LRRL..LRRL', '..LllL..LllL', '..LLLL..LLLL', '..llll..llll'],
  luvas: ['.LL.LL..LL..', 'LLLLLL.LLLLL', 'LLLLll.LLLll', '.LLLL...LLLL', '.llll...llll', '.llll...llll'],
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

/** Ícone 16 × 16 do EPI (caixa de equipamento aberta, HUD e fichas). */
export function iconeEpi(tipo: TipoEpi): Imagem {
  const q = criarImagem(LADO_ICONE, LADO_ICONE);
  const sp = contornar(deMatriz(ICONES[tipo], PALETA_EPI), CONTORNO);
  colar(q, sp, Math.floor((LADO_ICONE - sp.largura) / 2), Math.floor((LADO_ICONE - sp.altura) / 2));
  return q;
}

/** Recorta `largura` colunas a partir de `x0` (um quadro de uma folha horizontal). */
function recortar(folha: Imagem, x0: number, largura: number): Imagem {
  const q = criarImagem(largura, folha.altura);
  for (let y = 0; y < folha.altura; y++)
    for (let x = 0; x < largura; x++) {
      const de = (y * folha.largura + x0 + x) * 4;
      const para = (y * largura + x) * 4;
      for (let k = 0; k < 4; k++) q.dados[para + k] = folha.dados[de + k]!;
    }
  return q;
}

/** Retrato da criatura para a ficha do Bestiário: primeiro quadro da folha, ou a imagem única. */
export function retratoCriatura(tipo: TipoCriatura): Imagem {
  switch (tipo) {
    case 'tatu':
      return recortar(folhaTatu(), 0, LARGURA_TATU);
    case 'queroquero':
      return recortar(folhaQueroQuero(), 0, LARGURA_QUERO);
    case 'formigueiro':
      return formigueiro();
    case 'pernilongos':
      return recortar(folhaPernilongos(), 0, LARGURA_NUVEM);
    case 'marimbondos':
      return casaMarimbondos();
    case 'saci':
      return recortar(folhaSaci(), 0, LARGURA_SACI);
    case 'boitata':
      return recortar(folhaBoitata(), 0, LARGURA_BOITATA);
    case 'mula':
      return recortar(folhaMula(), 0, LARGURA_MULA);
  }
}
