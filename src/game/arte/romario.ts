/**
 * Romário em pixel art de 16 bits, gerado por código (MIT; ver ASSETS.md). Spec 008: capacete de segurança branco
 * com "S" laranja e jugular, camisa laranja de alta visibilidade de manga longa com faixas refletivas, calça de
 * campo azul-marinho com faixa refletiva, botina, bigode e pele morena. Sem boné e sem macacão.
 *
 * Cada parte do corpo é desenhada sem contorno, recebe contorno automático de 1 px e é composta na ordem
 * (braço de trás, perna de trás, perna da frente, tronco, cabeça, braço da frente), como nos sprites clássicos.
 */
import { colar, contornar, criarImagem, deMatriz, sombrear, type Imagem, type Paleta } from './pixel.ts';

export const CONTORNO = 0x1c1426;

export const PALETA_ROMARIO: Paleta = {
  W: 0xffffff, // capacete (luz)
  H: 0xdfe4ee, // capacete
  h: 0xa3abc2, // capacete (sombra) e aba
  S: 0xff7417, // emblema "S"
  A: 0x2a1a14, // cabelo
  J: 0x4a3f5c, // jugular
  L: 0xe2a273, // pele (luz)
  K: 0xc27e4e, // pele
  k: 0x8e5431, // pele (sombra)
  e: 0xffffff, // olho
  E: 0x1c1426, // pupila
  M: 0x3b2416, // bigode
  m: 0x6a4329, // bigode (luz)
  P: 0xffb04a, // camisa (luz)
  O: 0xff7d1f, // camisa laranja alta visibilidade
  o: 0xc9501a, // camisa (sombra)
  R: 0xf2f6fa, // faixa refletiva
  r: 0xa9b6c4, // faixa refletiva (sombra)
  Y: 0x3a2a20, // cinto
  y: 0xd9b24a, // fivela
  U: 0x5468a8, // calça (luz)
  N: 0x34457e, // calça azul-marinho
  n: 0x222c58, // calça (sombra)
  V: 0xb07440, // botina (luz)
  B: 0x7c4a24, // botina
  b: 0x4a2a14, // sola
  G: 0xc9a46a, // perneira de couro (spec 005)
  g: 0x8f6f3e, // perneira (sombra)
  Q: 0xe0cc9c, // luva de raspa (spec 005)
  q: 0x9c8656, // luva (sombra)
};

/**
 * Luizão (spec 008 US5, FR-008): contraponto humano de Romário na disputa. Camisa de manga longa no amarelo-limão
 * fluorescente "de marca-texto", calça de campo cinza-chumbo com faixa refletiva, botina preta, barba curta (sem o
 * bigode), pele em outro tom e capacete branco com emblema próprio — um nível de bolha dentro de um círculo, não uma
 * letra. Mesmas poses, partes e proporções do corpo (equivalência mecânica); a cabeça tem uma linha a mais (crista do
 * capacete), então a silhueta passa de ≈ 28 para ≈ 29–30 px.
 */
export const PALETA_LUIZAO: Paleta = {
  ...PALETA_ROMARIO,
  S: 0x1f5fa8, // aro do emblema (azul)
  Z: 0xc9ff1c, // bolha do nível (limão) e faixa refletiva da calça
  A: 0x14121a, // cabelo
  L: 0xc99063, // pele (luz)
  K: 0x9d6540, // pele
  k: 0x6c4124, // pele (sombra)
  M: 0x2a201b, // barba
  m: 0x4d3b30, // barba (luz)
  P: 0xe6ff63, // camisa (luz)
  O: 0xcdf51f, // camisa amarelo-limão fluorescente
  o: 0x8fb300, // camisa (sombra)
  U: 0x707a88, // calça (luz)
  N: 0x474f5c, // calça cinza-chumbo
  n: 0x2b313b, // calça (sombra)
  Y: 0x1c1b22, // cinto
  y: 0xb9bec8, // fivela
  V: 0x3e3e48, // botina preta (luz)
  B: 0x23232b, // botina preta
  b: 0x0c0c10, // sola
};

/** Cabeça do Luizão: crista no capacete, emblema (círculo com nível de bolha) e barba curta no lugar do bigode. */
const CABECA_LUIZAO = [
  '....hHHHHh....',
  '...WWWWWWHH...',
  '.WWWHSSSSHHH..',
  '.WHHHSWWZSHH..',
  '.HHHHSSSSSHh..',
  '.HHHHHHHHHhh..',
  'hhhhhhhhhhhhhh',
  '..AJkkkkkkk...',
  '..AJKLKKeEK...',
  '..AJkKKKeEKK..',
  '..AJkKMMMMMK..',
  '..AkKMMmMMMM..',
  '...kMMMMMMM...',
  '...kkMMMMk....',
];

export interface EstiloPersonagem {
  readonly id: string;
  readonly paleta: Paleta;
  readonly cabeca: readonly string[];
  /** Deslocamento vertical da cabeça (a cabeça mais alta sobe para manter o rosto no mesmo lugar). */
  readonly dyCabeca: number;
  /** Troca de caracteres por parte do corpo, aplicada depois dos EPIs (ex.: faixa refletiva de outra cor). */
  readonly trocas?: Readonly<Partial<Record<'tronco' | 'braco' | 'perna', Readonly<Record<string, string>>>>>;
}

export const ESTILO_ROMARIO: EstiloPersonagem = {
  id: 'romario',
  paleta: PALETA_ROMARIO,
  cabeca: [],
  dyCabeca: 0,
};

export const ESTILO_LUIZAO: EstiloPersonagem = {
  id: 'luizao',
  paleta: PALETA_LUIZAO,
  cabeca: CABECA_LUIZAO,
  dyCabeca: -1,
  trocas: { perna: { R: 'Z' } },
};

/** EPIs complementares visíveis no sprite (spec 005): perneira nas canelas e luvas de raspa nas mãos. */
export interface EquipamentoVisivel {
  readonly perneira: boolean;
  readonly luvas: boolean;
}
const SEM_EQUIPAMENTO: EquipamentoVisivel = { perneira: false, luvas: false };

/** Abaixo da faixa refletiva do joelho, a calça fica coberta pela perneira (a botina continua à mostra). */
function comPerneira(linhas: readonly string[]): string[] {
  const joelho = linhas.findIndex((l) => l.includes('R'));
  return linhas.map((l, i) =>
    i > joelho && !/[Bb]/.test(l) ? l.replace(/[NU]/g, 'G').replace(/n/g, 'g') : l,
  );
}

/** As mãos (pele nos braços) ganham luvas de raspa. */
const comLuvas = (linhas: readonly string[]) => linhas.map((l) => l.replace(/[LK]/g, 'Q').replace(/k/g, 'q'));

const CABECA = [
  '...WWWWWSSS...',
  '.WWWHHHSHHHH..',
  '.WHHHHHHSSHH..',
  '.HHHHHHHHHSh..',
  '.hHHHHHSSShh..',
  'hhhhhhhhhhhhhh',
  '..AJkkkkkkk...',
  '..AJKLKKeEK...',
  '..AJkKKKeEKK..',
  '..AJkKKKKKKK..',
  '..AkKKMMMMMMM.',
  '...kKKmMMMMM..',
  '...kkKKKKK....',
];

const TRONCO = [
  '.PPOOOOo.', //
  'PPOOOOOoo',
  'RRRRRRRrr',
  'POOOOOOoo',
  'POOOOOOoo',
  'RRRRRRRrr',
  'YYYYYYyYY',
];

const BRACOS: Readonly<Record<string, readonly string[]>> = {
  baixo: ['PO.', 'OOo', 'RRr', 'OOo', 'OOo', 'LK.', 'Kk.'],
  frente: ['PO..', 'OOo.', '.RRr', '.OOo', '..LK', '..Kk'],
  tras: ['..PO', '.OOo', '.RRr', 'OOo.', 'LK..', 'Kk..'],
  cima: ['..LK', '..Kk', '.OOo', '.RRr', 'OOo.', 'PO..'],
  diagonal: ['....LK', '...OOk', '..RRr.', '.OOo..', 'PO....'],
  atras: ['...POO', '..ORRo', '.OOo..', 'LKo...', 'Kk....'],
};

const PERNAS: Readonly<Record<string, readonly string[]>> = {
  reto: ['NNNn.', 'NNNn.', 'URRr.', 'NNNn.', 'NNnn.', 'BBBBV', 'bbbbb'],
  frente: ['NNNn...', '.NNNn..', '.URRr..', '..NNNn.', '..NNnn.', '..BBBBV', '..bbbbb'],
  tras: ['...NNNn', '..NNNn.', '..URRr.', '.NNNn..', 'NNnn...', 'BBBBV..', 'bbbb...'],
  dobrada: ['NNNNNn', 'NNNNNn', '...URr', '...NNn', '..BBBBV', '..bbbbb'],
  esticada: ['NNNn..', '.NNNn.', '..URRr', '...NNNn', '...BBBBV', '...bbbbb'],
};

type Parte = { forma: string; x: number; y: number };
interface Pose {
  cabeca: [number, number];
  tronco: [number, number];
  bracoFrente: Parte;
  bracoTras: Parte;
  pernaFrente: Parte;
  pernaTras: Parte;
}

const pose = (dy: number, p: Omit<Pose, 'cabeca' | 'tronco'>, dxCabeca = 0, dxTronco = 0): Pose => ({
  cabeca: [5 + dxCabeca, 2 + dy],
  tronco: [7 + dxTronco, 15 + dy],
  ...p,
});

/** Quadros de 24×32, olhando para a direita; o pé (sola) fica na linha 28 e o contorno na 29. */
const POSES: Readonly<Record<string, Pose>> = {
  parado: pose(0, {
    bracoFrente: { forma: 'baixo', x: 10, y: 15 },
    bracoTras: { forma: 'baixo', x: 8, y: 15 },
    pernaFrente: { forma: 'reto', x: 11, y: 22 },
    pernaTras: { forma: 'reto', x: 8, y: 22 },
  }),
  andar1: pose(0, {
    bracoFrente: { forma: 'baixo', x: 10, y: 15 },
    bracoTras: { forma: 'baixo', x: 8, y: 15 },
    pernaFrente: { forma: 'reto', x: 10, y: 22 },
    pernaTras: { forma: 'reto', x: 9, y: 22 },
  }),
  andar2: pose(1, {
    bracoFrente: { forma: 'tras', x: 8, y: 16 },
    bracoTras: { forma: 'frente', x: 11, y: 16 },
    pernaFrente: { forma: 'frente', x: 11, y: 22 },
    pernaTras: { forma: 'tras', x: 6, y: 22 },
  }),
  andar3: pose(1, {
    bracoFrente: { forma: 'frente', x: 11, y: 16 },
    bracoTras: { forma: 'tras', x: 8, y: 16 },
    pernaFrente: { forma: 'tras', x: 7, y: 22 },
    pernaTras: { forma: 'frente', x: 10, y: 22 },
  }),
  disparada1: pose(
    1,
    {
      bracoFrente: { forma: 'atras', x: 4, y: 16 },
      bracoTras: { forma: 'atras', x: 3, y: 15 },
      pernaFrente: { forma: 'esticada', x: 11, y: 22 },
      pernaTras: { forma: 'tras', x: 5, y: 22 },
    },
    1,
  ),
  disparada2: pose(
    0,
    {
      bracoFrente: { forma: 'atras', x: 4, y: 16 },
      bracoTras: { forma: 'atras', x: 3, y: 15 },
      pernaFrente: { forma: 'dobrada', x: 10, y: 22 },
      pernaTras: { forma: 'reto', x: 8, y: 22 },
    },
    1,
  ),
  disparada3: pose(
    1,
    {
      bracoFrente: { forma: 'atras', x: 4, y: 16 },
      bracoTras: { forma: 'atras', x: 3, y: 15 },
      pernaFrente: { forma: 'tras', x: 6, y: 22 },
      pernaTras: { forma: 'esticada', x: 10, y: 22 },
    },
    1,
  ),
  pular: pose(-1, {
    bracoFrente: { forma: 'diagonal', x: 14, y: 12 },
    bracoTras: { forma: 'tras', x: 6, y: 14 },
    pernaFrente: { forma: 'dobrada', x: 10, y: 21 },
    pernaTras: { forma: 'tras', x: 6, y: 22 },
  }),
  cair: pose(0, {
    bracoFrente: { forma: 'diagonal', x: 14, y: 13 },
    bracoTras: { forma: 'tras', x: 5, y: 14 },
    pernaFrente: { forma: 'esticada', x: 10, y: 22 },
    pernaTras: { forma: 'reto', x: 7, y: 21 },
  }),
  derrapar: pose(
    1,
    {
      bracoFrente: { forma: 'frente', x: 10, y: 16 },
      bracoTras: { forma: 'frente', x: 8, y: 16 },
      pernaFrente: { forma: 'esticada', x: 11, y: 23 },
      pernaTras: { forma: 'esticada', x: 8, y: 23 },
    },
    -2,
    -1,
  ),
  /** Finca a mira: braço da frente esticado à altura do peito, joelhos levemente flexionados (FR-002). */
  instalar: pose(1, {
    bracoFrente: { forma: 'frente', x: 11, y: 17 },
    bracoTras: { forma: 'baixo', x: 8, y: 16 },
    pernaFrente: { forma: 'frente', x: 11, y: 22 },
    pernaTras: { forma: 'tras', x: 6, y: 22 },
  }),
  /** Arremessa o bastão: braço da frente para o alto, o de trás recolhido, passada aberta. */
  arremessar: pose(
    0,
    {
      bracoFrente: { forma: 'cima', x: 12, y: 8 },
      bracoTras: { forma: 'tras', x: 6, y: 15 },
      pernaFrente: { forma: 'frente', x: 11, y: 22 },
      pernaTras: { forma: 'tras', x: 6, y: 22 },
    },
    1,
  ),
  /** Dano: cabeça para trás, braços para o alto, recuo (sem queda nem sangue). */
  dano: pose(
    0,
    {
      bracoFrente: { forma: 'cima', x: 12, y: 9 },
      bracoTras: { forma: 'cima', x: 4, y: 9 },
      pernaFrente: { forma: 'esticada', x: 10, y: 22 },
      pernaTras: { forma: 'reto', x: 8, y: 22 },
    },
    -2,
    -1,
  ),
  comemorar: pose(0, {
    bracoFrente: { forma: 'diagonal', x: 14, y: 11 },
    bracoTras: { forma: 'cima', x: 4, y: 9 },
    pernaFrente: { forma: 'reto', x: 11, y: 22 },
    pernaTras: { forma: 'reto', x: 8, y: 22 },
  }),
};

export const LARGURA_QUADRO = 24;
export const ALTURA_QUADRO = 32;
/** Origem vertical do sprite no pé: a linha 30 começa no chão. */
export const ORIGEM_Y_PE = 30 / 32;
export const NOMES_QUADROS = Object.keys(POSES);

const SOMBRA_TRAS = 0x1c1838;

function parte(linhas: readonly string[], tras: boolean, paleta: Paleta): Imagem {
  const img = deMatriz(linhas, paleta);
  return contornar(tras ? sombrear(img, SOMBRA_TRAS, 0.35) : img, CONTORNO);
}

const cache = new Map<string, Imagem>();
function parteCache(
  estilo: EstiloPersonagem,
  chave: string,
  linhas: readonly string[],
  tras = false,
): Imagem {
  const k = `${estilo.id}:${chave}:${tras}`;
  let img = cache.get(k);
  if (!img) cache.set(k, (img = parte(linhas, tras, estilo.paleta)));
  return img;
}

const trocar = (linhas: readonly string[], trocas: Readonly<Record<string, string>> | undefined) =>
  trocas ? linhas.map((l) => l.replace(/./g, (c) => trocas[c] ?? c)) : linhas;

export function montarQuadro(
  nome: string,
  eq: EquipamentoVisivel = SEM_EQUIPAMENTO,
  estilo: EstiloPersonagem = ESTILO_ROMARIO,
): Imagem {
  const p = POSES[nome];
  if (!p) throw new Error(`quadro desconhecido: ${nome}`);
  const q = criarImagem(LARGURA_QUADRO, ALTURA_QUADRO);
  const desenhar = (img: Imagem, x: number, y: number) => colar(q, img, x - 1, y - 1);
  const braco = (b: Parte, tras: boolean) => {
    const base = BRACOS[b.forma]!;
    const chave = `braco-${b.forma}${eq.luvas ? '-luvas' : ''}`;
    const linhas = trocar(eq.luvas ? comLuvas(base) : base, estilo.trocas?.braco);
    desenhar(parteCache(estilo, chave, linhas, tras), b.x, b.y);
  };
  const perna = (b: Parte, tras: boolean) => {
    const base = PERNAS[b.forma]!;
    const chave = `perna-${b.forma}${eq.perneira ? '-perneira' : ''}`;
    const linhas = trocar(eq.perneira ? comPerneira(base) : base, estilo.trocas?.perna);
    desenhar(parteCache(estilo, chave, linhas, tras), b.x, b.y);
  };
  braco(p.bracoTras, true);
  perna(p.pernaTras, true);
  perna(p.pernaFrente, false);
  desenhar(parteCache(estilo, 'tronco', trocar(TRONCO, estilo.trocas?.tronco)), p.tronco[0], p.tronco[1]);
  desenhar(
    parteCache(estilo, 'cabeca', estilo.cabeca.length ? estilo.cabeca : CABECA),
    p.cabeca[0],
    p.cabeca[1] + estilo.dyCabeca,
  );
  braco(p.bracoFrente, false);
  return q;
}

/** Folha horizontal com todos os quadros, na ordem de NOMES_QUADROS. */
export function folhaRomario(
  eq: EquipamentoVisivel = SEM_EQUIPAMENTO,
  estilo: EstiloPersonagem = ESTILO_ROMARIO,
): Imagem {
  const folha = criarImagem(LARGURA_QUADRO * NOMES_QUADROS.length, ALTURA_QUADRO);
  NOMES_QUADROS.forEach((nome, i) => colar(folha, montarQuadro(nome, eq, estilo), i * LARGURA_QUADRO, 0));
  return folha;
}
