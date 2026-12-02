/**
 * Objetos e decoração gerados por código (MIT; ver ASSETS.md): bloco de concreto aparente, tablado de andaime,
 * marco de RN com chapa de bronze, baliza listrada com bandeira, e flora do cerrado (tufos, flores,
 * canela-de-ema, arbustos, cupinzeiros e árvores de tronco retorcido).
 */
import {
  colar,
  contornar,
  criarImagem,
  deMatriz,
  misturar,
  opaco,
  pintar,
  ruido,
  type Cor,
  type Imagem,
  type Paleta,
} from './pixel.ts';
import { CONTORNO } from './romario.ts';

const CONCRETO = {
  luz: 0xe6e1d6,
  base: 0xbdb7ab,
  forma: 0xaea89b,
  sombra: 0x878176,
  junta: 0x6c665d,
  furo: 0x4a4440,
};

/** Bloco de concreto aparente (marcas horizontais das tábuas da fôrma, furos de tirante, juntas a cada 16 px). */
export function pintarBlocoConcreto(largura: number, altura: number): Imagem {
  const img = criarImagem(largura, altura);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const bx = x % 16;
      const by = y % 16;
      let cor: Cor = CONCRETO.base;
      if (y % 4 === 3 && ruido(x >> 2, y, 7) < 0.8) cor = CONCRETO.forma;
      if (ruido(x, y, 8) < 0.06) cor = CONCRETO.forma;
      if (ruido(x, y, 9) < 0.03) cor = CONCRETO.luz;
      const furo =
        (bx === 4 || bx === 11) && (altura >= 12 ? by === 4 || by === 11 : y === Math.floor(altura / 2));
      if (furo) cor = CONCRETO.furo;
      else if (
        (bx === 5 || bx === 12) &&
        (altura >= 12 ? by === 5 || by === 12 : y === Math.floor(altura / 2) + 1)
      )
        cor = CONCRETO.luz;
      if (bx === 15 && x < largura - 1) cor = CONCRETO.junta;
      if (bx === 0 && x > 0) cor = CONCRETO.luz;
      if (by === 15 && y < altura - 1) cor = CONCRETO.junta;
      if (y === 0 || x === 0) cor = CONCRETO.luz;
      if (y === altura - 1 || x === largura - 1) cor = CONCRETO.sombra;
      pintar(img, x, y, cor);
    }
  }
  return comBorda(img);
}

/** Envolve a imagem com contorno de 1 px por dentro (mantém o tamanho). */
function comBorda(img: Imagem): Imagem {
  for (let x = 0; x < img.largura; x++) {
    pintar(img, x, 0, CONTORNO);
    pintar(img, x, img.altura - 1, CONTORNO);
  }
  for (let y = 0; y < img.altura; y++) {
    pintar(img, 0, y, CONTORNO);
    pintar(img, img.largura - 1, y, CONTORNO);
  }
  return img;
}

const MADEIRA = { luz: 0xf0bf72, base: 0xcf8f45, veio: 0xa86a2e, sombra: 0x7a4a20 };
const TUBO = { luz: 0xdfe6f0, base: 0x9aa6b8, sombra: 0x5c6678 };

function linha(img: Imagem, x0: number, y0: number, x1: number, y1: number, cor: Cor): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++)
    pintar(img, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), cor);
}

/**
 * Tablado de andaime (plataforma atravessável): pranchas de madeira sobre tubos metálicos que descem até o chão.
 * `alturasApoio` = distância (px) do topo da prancha até o chão em cada um dos dois apoios (null = sem chão).
 */
export function pintarAndaime(
  largura: number,
  espessura: number,
  alturasApoio: [number | null, number | null],
): Imagem {
  const h = Math.max(espessura, ...alturasApoio.map((a) => a ?? 0));
  const img = criarImagem(largura, Math.ceil(h) + 1);
  const xs = [3, largura - 6];
  // Tubos e contraventamento (atrás da prancha).
  alturasApoio.forEach((alt, i) => {
    if (alt === null) return;
    const x = xs[i]!;
    for (let y = espessura; y < alt; y++) {
      pintar(img, x, y, CONTORNO);
      pintar(img, x + 1, y, TUBO.luz);
      pintar(img, x + 2, y, TUBO.sombra);
      pintar(img, x + 3, y, CONTORNO);
    }
  });
  const [a0, a1] = alturasApoio;
  if (a0 !== null && a1 !== null) {
    const fundo = Math.min(a0, a1) - 4;
    for (let y = espessura + 6; y + 10 < fundo + 1; y += 20) {
      const yb = Math.min(fundo, y + 18);
      linha(img, xs[0]! + 3, y, xs[1]!, yb, TUBO.base);
      linha(img, xs[0]! + 3, y + 1, xs[1]!, yb + 1, TUBO.sombra);
      linha(img, xs[1]!, y, xs[0]! + 3, yb, TUBO.base);
      linha(img, xs[1]!, y + 1, xs[0]! + 3, yb + 1, TUBO.sombra);
    }
  }
  // Prancha.
  const e = Math.max(4, espessura);
  for (let y = 0; y < e; y++) {
    for (let x = 0; x < largura; x++) {
      let cor: Cor = y === 1 ? MADEIRA.luz : y >= e - 2 ? MADEIRA.sombra : MADEIRA.base;
      if (y > 1 && y < e - 2 && ruido(x >> 3, y, 5) < 0.3) cor = MADEIRA.veio;
      if (x % 24 === 23) cor = MADEIRA.sombra; // emenda entre pranchas
      if (x % 24 === 2 && y === 2) cor = CONTORNO; // prego
      if (y === 0 || y === e - 1 || x === 0 || x === largura - 1) cor = CONTORNO;
      pintar(img, x, y, cor);
    }
  }
  return img;
}

const PALETA_OBJ: Paleta = {
  // concreto
  W: 0xf2eee6,
  H: 0xc9c3b7,
  h: 0x8f897e,
  // bronze
  Y: 0xf6d27a,
  y: 0xc8923a,
  u: 0x8a5a22,
  // grama e flores
  l: 0xc4ec6a,
  G: 0x8fd04e,
  g: 0x5aa83e,
  d: 0x3a7f34,
  D: 0x285e2c,
  a: 0xffd23a,
  A: 0xfff08a,
  p: 0xb65ad6,
  P: 0xe6a2f2,
  w: 0xffffff,
  // tronco
  T: 0xb09078,
  t: 0x8a6a52,
  v: 0x5a4434,
  // cupinzeiro
  C: 0xe09a68,
  c: 0xb8683e,
  k: 0x7e4028,
  o: 0x3e1e16,
  // pedra
  S: 0xdad4c6,
  s: 0xa8a090,
  x: 0x6e685e,
};

const MARCO_RN = [
  '...uyyyyu...',
  '..yYYYYYYy..',
  '..uyyyyyyu..',
  '.WWWWWWWWWh.',
  '.WHHHHHHHHh.',
  '..WHHHHHHh..',
  '..WHHHHHHh..',
  '..WHHhhHHh..',
  '..WHHHHHHh..',
  '..WHHHHHHh..',
  '.WHHHHHHHHh.',
  'WHHHHHHHHHhh',
];

const DECORACOES: Readonly<Record<string, readonly string[]>> = {
  tufo: ['.l...l.', '.G.lGG.', 'GgGGgGG', 'dgdgdgd'],
  flor: ['.aAa.', 'aAwAa', '.aAa.', '..g..', '.Gg..', '..gG.', '..g..'],
  florRoxa: ['.p.p.', 'pPpPp', '.pPp.', '..g.d', '.Gg.g', '..gG.', '..g..'],
  canela: [
    '..p..p.',
    '.pPp.P.',
    '..Gl.G.',
    '.G.gg..',
    '..ggG..',
    '...v...',
    '...t...',
    '...tv..',
    '..vt...',
    '...t...',
  ],
  pedra: ['..SSs..', '.SSsss.', 'SSssssx', 'sssssxx'],
  arbusto: [
    '.....GlG..........',
    '...GGllGgg...ggg..',
    '..GllGGGGggdgGlgg.',
    '.GGlGGGGgggdGlGggd',
    'GGGGGgggggddGGgggd',
    'GgGGgggdgddgggggdd',
    'ggggggddddgggddddd',
    'dgdgddddDdddddDdDd',
  ],
  cupinzeiro: [
    '....cCc.......',
    '...cCCcc......',
    '...cCcck......',
    '..ccCcock.....',
    '..cCCccck.....',
    '..cCcckcc.....',
    '.ccCcoccck....',
    '.cCCcccckk.cc.',
    '.cCccccock.Cck',
    'ccCCcckcckcCck',
    'cCCcccccckcCck',
    'cCccocccckcck.',
    'ccCcccccckkcck',
    'cCCcccckcckckk',
    'cCcccccccckkkk',
  ],
};

export const NOMES_DECORACOES = Object.keys(DECORACOES);

export function marcoRn(): Imagem {
  return contornar(deMatriz(MARCO_RN, PALETA_OBJ), CONTORNO);
}

export function decoracao(nome: string): Imagem {
  const linhas = DECORACOES[nome];
  if (!linhas) throw new Error(`decoração desconhecida: ${nome}`);
  return contornar(deMatriz(linhas, PALETA_OBJ), CONTORNO);
}

const BALIZA = { vermelho: 0xe8392a, vermelhoSombra: 0xa82418, branco: 0xffffff, brancoSombra: 0xc8ccd8 };
const BANDEIRA = { luz: 0xffb04a, base: 0xff7d1f, sombra: 0xc9501a };
export const ALTURA_BALIZA = 52;
export const QUADROS_BANDEIRA = 4;
const LARGURA_BANDEIRA = 18;
export const LARGURA_QUADRO_BALIZA = 4 + LARGURA_BANDEIRA;

/**
 * Baliza de topografia (listras vermelhas e brancas de 0,5 m = 8 px) com bandeira laranja tremulando; folha com
 * QUADROS_BANDEIRA quadros de (4 + LARGURA_BANDEIRA) × ALTURA_BALIZA.
 */
export function folhaBaliza(): Imagem {
  const lq = LARGURA_QUADRO_BALIZA;
  const folha = criarImagem(lq * QUADROS_BANDEIRA, ALTURA_BALIZA);
  for (let q = 0; q < QUADROS_BANDEIRA; q++) {
    const quadro = criarImagem(lq - 2, ALTURA_BALIZA - 2);
    for (let y = 2; y < quadro.altura; y++) {
      const vermelho = Math.floor((y - 2) / 8) % 2 === 0;
      pintar(quadro, 0, y, vermelho ? BALIZA.vermelho : BALIZA.branco);
      pintar(quadro, 1, y, vermelho ? BALIZA.vermelhoSombra : BALIZA.brancoSombra);
    }
    pintar(quadro, 0, 0, 0xdfe6f0);
    pintar(quadro, 0, 1, 0x9aa6b8);
    pintar(quadro, 1, 1, 0x5c6678);
    // Bandeira ondulando: deslocamento vertical senoidal que corre ao longo do pano.
    for (let x = 0; x < LARGURA_BANDEIRA - 2; x++) {
      const onda = Math.round(1.5 * Math.sin((x / 5) * Math.PI - (q * Math.PI) / 2));
      const altura = Math.round(11 - (x * 5) / (LARGURA_BANDEIRA - 2));
      const topo = 3 + onda + Math.round((x * 2.5) / LARGURA_BANDEIRA);
      for (let y = 0; y < altura; y++) {
        const borda = y === 0 ? BANDEIRA.luz : y === altura - 1 ? BANDEIRA.sombra : BANDEIRA.base;
        const dobra = Math.sin((x / 5) * Math.PI - (q * Math.PI) / 2) < -0.6 ? BANDEIRA.sombra : borda;
        pintar(quadro, 2 + x, topo + y, y === 0 || y === altura - 1 ? borda : dobra);
      }
    }
    colar(folha, contornar(quadro, CONTORNO), q * lq, 0);
  }
  return folha;
}

export interface Bolha {
  x: number;
  y: number;
  r: number;
}

/**
 * Silhueta arredondada feita de círculos (copas, nuvens, arbustos) com luz vinda do alto à esquerda: cada pixel
 * recebe uma das cores `tons` (do mais claro ao mais escuro) conforme a posição relativa ao círculo dominante.
 */
export function bolhas(
  largura: number,
  altura: number,
  circulos: readonly Bolha[],
  tons: readonly Cor[],
): Imagem {
  const img = criarImagem(largura, altura);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      let melhor = -Infinity;
      let luz = 0;
      for (const c of circulos) {
        const dx = (x + 0.5 - c.x) / c.r;
        const dy = (y + 0.5 - c.y) / c.r;
        const dentro = 1 - (dx * dx + dy * dy);
        if (dentro <= 0) continue;
        // O círculo "mais à frente" é o de centro mais baixo entre os que contêm o pixel.
        const prioridade = c.y + c.r * 0.2;
        if (prioridade > melhor) {
          melhor = prioridade;
          luz = -(dx * 0.6 + dy) * 0.5 + 0.5 * dentro;
        }
      }
      if (melhor === -Infinity) continue;
      const n = tons.length;
      const tom = Math.min(
        n - 1,
        Math.max(0, Math.floor((1 - (luz + 0.6) / 1.4) * n + (ruido(x, y, 3) - 0.5) * 0.6)),
      );
      pintar(img, x, y, tons[tom]!);
    }
  }
  return img;
}

/** Árvore do cerrado: tronco grosso e retorcido que se bifurca, copa larga e baixa. `semente` varia a forma. */
export function arvoreCerrado(
  semente: number,
  tons: readonly Cor[],
  tronco: readonly Cor[],
  contorno = true,
): Imagem {
  const largura = 48;
  const altura = 44;
  const img = criarImagem(largura, altura);
  const r = (i: number) => ruido(semente, i, 77);
  const [escuro, base, claro] = [tronco[0]!, tronco[1]!, tronco[2]!];
  const faixa = (x: number, y: number, w: number) => {
    for (let i = 0; i < w; i++) pintar(img, x + i, y, i === 0 ? claro : i === w - 1 ? escuro : base);
  };
  // Tronco em zigue-zague, mais largo na base.
  let x = 21 + Math.floor(r(0) * 4);
  const yGarfo = 24;
  for (let y = altura - 1; y >= yGarfo; y--) {
    if (y % 6 === 0) x += r(y) < 0.5 ? -1 : 1;
    faixa(y > altura - 3 ? x - 1 : x, y, y > altura - 3 ? 6 : 4);
  }
  // Dois galhos que sobem até a copa.
  for (let i = 0; i < 10; i++) {
    faixa(x - 1 - Math.floor(i * 0.9), yGarfo - i, 3);
    faixa(x + 2 + Math.floor(i * 0.8), yGarfo - i, 3);
  }
  const circulos: Bolha[] = [];
  for (let i = 0; i < 8; i++) {
    circulos.push({ x: 6 + r(10 + i) * 36, y: 9 + r(20 + i) * 6, r: 6 + r(30 + i) * 4 });
  }
  colar(img, bolhas(largura, 20, circulos, tons), 0, 0);
  return contorno ? contornar(img, CONTORNO) : img;
}

/** Verifica se a imagem tem pelo menos um pixel opaco (útil em testes). */
export function temConteudo(img: Imagem): boolean {
  for (let y = 0; y < img.altura; y++)
    for (let x = 0; x < img.largura; x++) if (opaco(img, x, y)) return true;
  return false;
}

export const TONS_COPA = [0xa8dc5a, 0x74bc44, 0x4f9a3a, 0x357838, 0x245a2e] as const;
export const TONS_TRONCO = [0x4a3628, 0x7a5c46, 0xa08268] as const;
export const misturarTons = (tons: readonly Cor[], alvo: Cor, t: number): Cor[] =>
  tons.map((c) => misturar(c, alvo, t));

/** Emblema do capacete em tamanho de logotipo: "S" dentro de um triângulo laranja (marco de vértice; spec 008). */
export function emblema(): Imagem {
  const largura = 23;
  const altura = 20;
  const img = criarImagem(largura, altura);
  for (let y = 0; y < altura; y++) {
    const meia = ((y + 1) / altura) * (largura / 2);
    for (let x = 0; x < largura; x++) {
      const dx = Math.abs(x + 0.5 - largura / 2);
      if (dx > meia) continue;
      const cor =
        y >= altura - 2 ? BANDEIRA.sombra : dx > meia - 1.5 && x < largura / 2 ? BANDEIRA.luz : BANDEIRA.base;
      pintar(img, x, y, cor);
    }
  }
  const S = ['.WWW.', 'W...W', 'W....', '.WWW.', '....W', 'W...W', '.WWW.'];
  S.forEach((linha, j) => {
    for (let i = 0; i < linha.length; i++) {
      if (linha[i] !== 'W') continue;
      pintar(img, 9 + i, 10 + j, 0xffffff);
      if (!opaco(img, 10 + i, 11 + j) || linha[i + 1] !== 'W') pintar(img, 10 + i, 11 + j, 0xc9501a);
    }
  });
  return contornar(img, CONTORNO);
}
