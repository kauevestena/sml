/**
 * Arte do mapa-múndi (spec 006; estilo de mapa de plataforma clássica de 16 bits da spec 008 US6, FR-018/FR-019),
 * toda gerada por código e determinística (MIT, ver ASSETS.md). Só o estilo é clássico — relevo em camadas com
 * paredões e contorno escuro, água animada, estradas largas contornadas, marcos em relevo, herói visto de cima —;
 * os temas são do projeto: chapada do cerrado com paredão de arenito, morro, vereda com buritis e lagoa, campus,
 * mata de galeria e o rio entre os mundos (Mundo 1); serra rochosa, mata atlântica, cachoeira e lago (Mundo 2).
 *
 * Camadas, de baixo para cima: `fundoMapa` (terreno e decoração), `aguaMapa(k)` (brilho e espuma, 4 quadros),
 * `pintarEstradas` (só os caminhos revelados; sobem os paredões por escadas e passam pela ponte), marcos
 * (`folhaNos`, com variantes) e Romário (`folhaRomarioMapa`, 4 direções).
 */
import type { MarcoNo, Ponto } from '../../domain/mapa/grafo.ts';
import { criarRng } from '../../domain/rng.ts';
import { bolhas } from './objetos.ts';
import {
  colar,
  contornar,
  criarImagem,
  deMatriz,
  misturar,
  opaco,
  pintar,
  pontilhado,
  ruido,
  type Cor,
  type Imagem,
  type Paleta,
} from './pixel.ts';
import { CONTORNO } from './romario.ts';

export const LARGURA_MAPA = 768;
export const ALTURA_MAPA = 216;
const W = LARGURA_MAPA;
const H = ALTURA_MAPA;

// ——————————————————————————————————————————————————————————— geometria do terreno

/** Tipo de terreno de cada pixel. */
export const TERRENO = {
  grama: 0,
  chapada: 1,
  paredao: 2,
  lateral: 3,
  morro: 4,
  agua: 5,
  areia: 6,
  mata: 7,
  serra: 8,
  cachoeira: 9,
} as const;
type Terreno = (typeof TERRENO)[keyof typeof TERRENO];

/** Rio entre os mundos (centro em x, px) e meia largura da água. */
export const xDoRio = (y: number): number => 352 + Math.round(5 * Math.sin(y / 17));
const MEIA_RIO = 7;
const MARGEM_RIO = 2;

// Chapada do Mundo 1: mesa que vem do norte, com paredão de arenito ao sul.
const CH_OESTE = 140;
const CH_LESTE = 274;
const ALTURA_PAREDAO = 11;
const oesteChapada = (y: number) => CH_OESTE + 3 * Math.sin(y / 8);
const lesteChapada = (y: number) => CH_LESTE + 3 * Math.sin(y / 6 + 2);
/** Borda sul do topo da chapada em x (cantos arredondados nas pontas). */
export function sulChapada(x: number): number {
  const base = 86 + 3 * Math.sin(x / 11) + 2 * Math.sin(x / 4.7 + 1);
  const c = Math.min(x - CH_OESTE, CH_LESTE - x);
  const canto = c < 10 ? ((10 - Math.max(c, 0)) ** 2 / 10) * 0.9 : 0;
  return Math.round(base - canto);
}
const naChapada = (x: number, y: number) =>
  x >= oesteChapada(y) && x <= lesteChapada(y) && y <= sulChapada(x);

// Morros arredondados (relevo suave, sem rosto): o da 1-4 e alguns na planície do Mundo 1.
const MORROS = [
  { x: 30, y: 36, rx: 22, ry: 11 },
  { x: 318, y: 30, rx: 18, ry: 10 },
  { x: 200, y: 172, rx: 36, ry: 18 },
  { x: 96, y: 202, rx: 24, ry: 12 },
] as const;
type Morro = (typeof MORROS)[number];
/** Morro da frente que contém (x, y), com a distância normalizada ao centro (≤ 1 dentro). */
function morroEm(x: number, y: number): { m: Morro; d: number } | null {
  for (let i = MORROS.length - 1; i >= 0; i--) {
    const m = MORROS[i]!;
    const d = ((x - m.x) / m.rx) ** 2 + ((y - m.y) / m.ry) ** 2;
    if (d <= 1) return { m, d };
  }
  return null;
}

/** Elipse com a borda levemente ondulada (lagos). */
function dLago(
  x: number,
  y: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  semente: number,
): number {
  const a = Math.atan2(y - cy, x - cx);
  const onda = 1 + 0.07 * Math.sin(a * 5 + semente) + 0.04 * Math.sin(a * 9 + semente * 2);
  return (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) / onda;
}
const LAGOA = { x: 304, y: 194, rx: 30, ry: 15 };
const LAGO = { x: 706, y: 188, rx: 62, ry: 30 };

// Serra do Mundo 2: duas fileiras de picos rochosos ao norte; a cachoeira desce entre eles para um riacho.
const X_SERRA = 374;
const CACHOEIRA = { x0: 712, x1: 722, y0: 18, y1: 58 };
const POCO = { x: 717, y: 62, rx: 10, ry: 5 };
const xDoRiacho = (y: number) => 717 + Math.round(5 * Math.sin((y - 62) / 11));
const Y_FIM_RIACHO = 168;

interface Montanha {
  readonly cx: number;
  readonly topo: number;
  readonly base: number;
  readonly meia: number;
  readonly fundo: boolean;
}

function montanhas(): Montanha[] {
  const rng = criarRng(23);
  const lista: Montanha[] = [];
  for (let cx = X_SERRA - 6; cx < W + 20; cx += 26 + Math.floor(rng.uniforme(0, 18))) {
    lista.push({
      cx: cx + 14,
      topo: rng.uniforme(-30, -6),
      base: rng.uniforme(22, 32),
      meia: rng.uniforme(14, 22),
      fundo: true,
    });
    lista.push({
      cx,
      topo: rng.uniforme(-4, 16),
      base: rng.uniforme(36, 48),
      meia: rng.uniforme(11, 18),
      fundo: false,
    });
  }
  // De trás para a frente: quem tem a base mais baixa fica na frente.
  return lista.sort((a, b) => a.base - b.base);
}

interface Geometria {
  readonly tipo: Uint8Array;
  /** Montanha (índice em `serra`) de cada pixel da serra; -1 fora dela. */
  readonly montanha: Int16Array;
  readonly serra: readonly Montanha[];
}

let geometriaPronta: Geometria | null = null;

/** Classificação de cada pixel do mapa (memorizada: é a mesma para o fundo, a água e as estradas). */
function geometria(): Geometria {
  if (geometriaPronta) return geometriaPronta;
  const tipo = new Uint8Array(W * H);
  const montanha = new Int16Array(W * H).fill(-1);
  const serra = montanhas();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const dRio = Math.abs(x - xDoRio(y));
      let t: Terreno = x > xDoRio(y) ? TERRENO.mata : TERRENO.grama;
      if (naChapada(x, y)) t = TERRENO.chapada;
      else {
        const sul = sulChapada(x);
        if (y > sul && y <= sul + ALTURA_PAREDAO && x >= oesteChapada(sul) && x <= lesteChapada(sul))
          t = TERRENO.paredao;
        else if (
          y <= sulChapada(Math.min(Math.max(x, CH_OESTE), CH_LESTE)) &&
          ((x < oesteChapada(y) && x >= oesteChapada(y) - 3) ||
            (x > lesteChapada(y) && x <= lesteChapada(y) + 3))
        )
          t = TERRENO.lateral;
        else if (morroEm(x, y)) t = TERRENO.morro;
      }
      const dLagoa = dLago(x, y, LAGOA.x, LAGOA.y, LAGOA.rx, LAGOA.ry, 1);
      if (dLagoa <= 1) t = TERRENO.agua;
      else if (dLagoa <= 1.28) t = TERRENO.areia;
      if (x >= X_SERRA) {
        const dl = dLago(x, y, LAGO.x, LAGO.y, LAGO.rx, LAGO.ry, 4);
        const dp = dLago(x, y, POCO.x, POCO.y, POCO.rx, POCO.ry, 2);
        const dr = y >= POCO.y && y <= Y_FIM_RIACHO ? Math.abs(x - xDoRiacho(y)) : Infinity;
        if (dl <= 1 || dp <= 1 || dr <= 2) t = TERRENO.agua;
        else if (dl <= 1.14 || dp <= 1.5 || dr <= 3) t = TERRENO.areia;
        // Serra: a montanha da frente que contém o pixel.
        for (let m = serra.length - 1; m >= 0; m--) {
          const s = serra[m]!;
          const dx = Math.abs(x - s.cx);
          if (dx > s.meia || y > s.base) continue;
          // Pontão de granito: cúpula arredondada (como os da serra do mar), não um cone.
          const q = dx / s.meia;
          const perfil = s.topo + (s.base - s.topo) * (0.55 * (1 - Math.sqrt(1 - q * q)) + 0.45 * q ** 1.5);
          if (y >= perfil) {
            t = TERRENO.serra;
            montanha[i] = m;
            break;
          }
        }
        if (t !== TERRENO.serra && t !== TERRENO.agua && y < 30) {
          t = TERRENO.serra; // atrás de tudo, rocha
        }
        if (x >= CACHOEIRA.x0 && x <= CACHOEIRA.x1 && y >= CACHOEIRA.y0 && y <= CACHOEIRA.y1)
          t = TERRENO.cachoeira;
      }
      if (dRio <= MEIA_RIO) t = TERRENO.agua;
      else if (dRio <= MEIA_RIO + MARGEM_RIO) t = TERRENO.areia;
      tipo[i] = t;
    }
  geometriaPronta = { tipo, montanha, serra };
  return geometriaPronta;
}

const tipoEm = (g: Geometria, x: number, y: number): Terreno | -1 =>
  x < 0 || y < 0 || x >= W || y >= H ? -1 : (g.tipo[y * W + x]! as Terreno);

/** Tipo de terreno em (x, y) — para testes e para a cena. */
export function terrenoEm(x: number, y: number): Terreno | -1 {
  return tipoEm(geometria(), Math.round(x), Math.round(y));
}

// ——————————————————————————————————————————————————————————— paletas

const GRAMA_1 = { base: 0x9ccc58, alt: 0x92c250, tufo: 0x6e9e3a, luz: 0xc0e07c };
const CAPIM_SECO = { base: 0xb6c464, alt: 0xacba5c, tufo: 0x86983e, luz: 0xd6e088 };
const GRAMA_CHAPADA = { base: 0xd2d47a, alt: 0xc6ca70, tufo: 0x9ea254, luz: 0xf0eca4 };
const GRAMA_MATA = { base: 0x4e9442, alt: 0x48893d, tufo: 0x346e2c, luz: 0x6aae54 };
const ARENITO = [
  0xf6c890, 0xe4a464, 0xd08850, 0xe4a464, 0xbe7440, 0xa86034, 0xc47a46, 0x965030, 0x84442a, 0x703a24,
];
const ARENITO_ESCURO = 0x4a2414;
const AGUA = { funda: 0x2a68c4, media: 0x3a88dc, rasa: 0x7cc4f4 };
const AREIA = { clara: 0xf2dea4, media: 0xe2c88a, escura: 0xb89a5c };
const ROCHA = { luz: 0xc4ccdc, media: 0x98a4bc, sombra: 0x6c7892, funda: 0x4c5670, linha: 0x262a3c };
const SOMBRA_CHAO = 0x2a3a18;

// ——————————————————————————————————————————————————————————— texturas de chão

/** Ruído suave (interpolação bilinear de valores numa grade de `escala` px). */
function ruidoSuave(x: number, y: number, escala: number, semente: number): number {
  const gx = x / escala;
  const gy = y / escala;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = ruido(x0, y0, semente);
  const b = ruido(x0 + 1, y0, semente);
  const c = ruido(x0, y0 + 1, semente);
  const d = ruido(x0 + 1, y0 + 1, semente);
  return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy);
}

/** Capim em tiles: base com manchas suaves e tufos em "v" numa grade irregular de 8 px. */
function grama(x: number, y: number, pal: typeof GRAMA_1, semente: number): Cor {
  const cx = x >> 3;
  const cy = y >> 3;
  const ox = (cx << 3) + 1 + Math.floor(ruido(cx, cy, semente) * 5);
  const oy = (cy << 3) + 2 + Math.floor(ruido(cx, cy, semente + 1) * 4);
  const dx = x - ox;
  const dy = y - oy;
  if ((dy === 0 && (dx === 0 || dx === 2)) || (dy === 1 && dx === 1)) return pal.tufo;
  if (dy === -1 && dx === 1) return pal.luz;
  const m = ruidoSuave(x, y, 22, semente + 7);
  return m > 0.62 || (m > 0.55 && pontilhado(x, y, 0.5)) ? pal.alt : pal.base;
}

function corDoTerreno(g: Geometria, x: number, y: number): Cor {
  const t = tipoEm(g, x, y);
  switch (t) {
    case TERRENO.grama: {
      const seco = ruidoSuave(x, y, 30, 3);
      const pal = seco > 0.66 || (seco > 0.6 && pontilhado(x, y, 0.5)) ? CAPIM_SECO : GRAMA_1;
      return grama(x, y, pal, 11);
    }
    case TERRENO.chapada: {
      // Campo rupestre: afloramentos de arenito no topo da chapada.
      const rocha = ruidoSuave(x, y, 9, 21);
      if (rocha > 0.78) return rocha > 0.86 ? 0xf0d0a0 : 0xdcb47c;
      // Borda do topo: realce claro logo acima do paredão e nas laterais.
      if (y === sulChapada(x) || x - oesteChapada(y) < 1 || lesteChapada(y) - x < 1) return 0xfaf4c0;
      return grama(x, y, GRAMA_CHAPADA, 13);
    }
    case TERRENO.paredao: {
      const r = y - sulChapada(x); // 1..ALTURA_PAREDAO
      if (r >= ALTURA_PAREDAO) return ARENITO_ESCURO;
      // Fendas verticais irregulares.
      if (r > 2 && r < ALTURA_PAREDAO - 1 && ruido(x, 0, 9) < 0.13) return 0x6a3220;
      const c = ARENITO[Math.min(r - 1, ARENITO.length - 1)]!;
      return ruido(x, y, 5) < 0.08 ? misturar(c, 0xffffff, 0.15) : c;
    }
    case TERRENO.lateral: {
      const oeste = x < oesteChapada(y);
      const d = oeste ? oesteChapada(y) - x : x - lesteChapada(y);
      if (d > 2.4) return ARENITO_ESCURO;
      if (d < 1.2) return oeste ? 0xf6c890 : 0xc47a46;
      return oeste ? 0xd08850 : 0x965030;
    }
    case TERRENO.morro: {
      const { m, d } = morroEm(x, y)!;
      const dy = (y - m.y) / m.ry;
      const dx = (x - m.x) / m.rx;
      if (d > 0.93) return 0x2e5a1c;
      if (d > 0.84 && dy > -0.1) return 0x4e7e2c;
      const luz = -(dx * 0.55 + dy * 0.85) + 0.15 * (1 - d);
      const tons = [0x6e9a3c, 0x8cbc4c, 0xaad662, 0xcaec84] as const;
      const k = luz < -0.35 ? 0 : luz < 0.05 ? 1 : luz < 0.45 ? 2 : 3;
      const vizinho = luz < -0.3 || (luz > 0 && luz < 0.1) || (luz > 0.4 && luz < 0.5);
      const tom = vizinho && pontilhado(x, y, 0.5) ? Math.max(0, k - 1) : k;
      const g2 = grama(x, y, { ...GRAMA_1, base: tons[tom]!, alt: tons[tom]! }, 17);
      return g2;
    }
    case TERRENO.agua:
      return AGUA.media; // refinado em `pintarAgua`
    case TERRENO.areia:
      return AREIA.media; // refinado em `pintarAgua`
    case TERRENO.mata:
      return grama(x, y, GRAMA_MATA, 19);
    case TERRENO.serra:
      return corDaRocha(g, x, y);
    case TERRENO.cachoeira:
      return 0x9ad8f8;
    default:
      return 0;
  }
}

function corDaRocha(g: Geometria, x: number, y: number): Cor {
  const m = g.montanha[y * W + x]!;
  if (m < 0) return misturar(ROCHA.funda, 0x1e2232, 0.4);
  const s = g.serra[m]!;
  // Contorno: vizinho de outra montanha ou de outro terreno.
  for (const [vx, vy] of [
    [x - 1, y],
    [x + 1, y],
    [x, y + 1],
    [x, y - 1],
  ] as const) {
    const vt = tipoEm(g, vx, vy);
    if (vt === -1) continue;
    if (vt !== TERRENO.serra || g.montanha[vy * W + vx]! !== m) {
      // Só desenha o contorno do lado da montanha da frente.
      const outra = vt === TERRENO.serra ? g.montanha[vy * W + vx]! : -1;
      if (outra < m) return ROCHA.linha;
    }
  }
  const dx = (x - s.cx) / s.meia;
  const altura = (y - s.topo) / (s.base - s.topo);
  // Face iluminada à esquerda, sombra à direita, aresta na crista.
  let tom: Cor;
  if (dx < -0.35) tom = ROCHA.luz;
  else if (dx < 0.05) tom = pontilhado(x, y, 0.5 + dx) ? ROCHA.luz : ROCHA.media;
  else if (dx < 0.45) tom = ROCHA.sombra;
  else tom = ROCHA.funda;
  // Caneluras verticais do granito e mata agarrada na base do pontão.
  if (ruido(x, Math.floor(y / 5), 31) < 0.1 && altura > 0.15) tom = misturar(tom, ROCHA.funda, 0.6);
  if (altura > 0.62 && ruidoSuave(x, y, 5, 33) > 0.58 - (altura - 0.62)) {
    const verde = ruido(x, y, 34) < 0.3 ? 0x6aae54 : altura > 0.85 ? 0x2c7440 : 0x3f8f4c;
    tom = verde;
  } else if (altura > 0.9) tom = misturar(tom, 0x30384c, 0.35);
  return s.fundo ? misturar(tom, 0x3a4462, 0.35) : tom;
}

/** Água com fundo escuro no meio e rasa na beira; areia com borda escura do lado da terra. */
function pintarAgua(img: Imagem, g: Geometria): void {
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const t = tipoEm(g, x, y);
      if (t === TERRENO.agua) {
        let d = 99;
        for (let r = 1; r <= 3 && d === 99; r++)
          for (const [dx, dy] of [
            [r, 0],
            [-r, 0],
            [0, r],
            [0, -r],
          ] as const) {
            const vt = tipoEm(g, x + dx, y + dy);
            if (vt !== TERRENO.agua && vt !== -1 && vt !== TERRENO.cachoeira) d = r;
          }
        const cor =
          d === 1 ? AGUA.rasa : d === 2 ? AGUA.media : pontilhado(x, y, 0.25) ? AGUA.media : AGUA.funda;
        pintar(img, x, y, cor);
      } else if (t === TERRENO.areia) {
        const terra = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dx, dy]) => {
          const vt = tipoEm(g, x + dx!, y + dy!);
          return vt !== TERRENO.agua && vt !== TERRENO.areia && vt !== -1;
        });
        const agua = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dx, dy]) => tipoEm(g, x + dx!, y + dy!) === TERRENO.agua);
        pintar(img, x, y, terra ? AREIA.escura : agua ? AREIA.media : AREIA.clara);
      }
    }
}

/** Sombra pontilhada no chão logo abaixo do paredão (a chapada "flutua" sobre a planície). */
function sombraDoParedao(img: Imagem, g: Geometria): void {
  for (let x = 0; x < W; x++) {
    const sul = sulChapada(x);
    if (x < oesteChapada(sul) - 3 || x > lesteChapada(sul) + 3) continue;
    for (let k = 1; k <= 3; k++) {
      const y = sul + ALTURA_PAREDAO + k;
      const t = tipoEm(g, x, y);
      if (t !== TERRENO.grama && t !== TERRENO.morro) continue;
      if (k === 1 || pontilhado(x, y, k === 2 ? 0.5 : 0.25))
        pintar(img, x, y, misturar(corEm(img, x, y), SOMBRA_CHAO, 0.35));
    }
  }
}

function corEm(img: Imagem, x: number, y: number): Cor {
  const i = (y * img.largura + x) * 4;
  return (img.dados[i]! << 16) | (img.dados[i + 1]! << 8) | img.dados[i + 2]!;
}

// ——————————————————————————————————————————————————————————— decoração

const COPA_CERRADO = [0x9ad25a, 0x6eb040, 0x4f8e30, 0x386e24] as const;
const COPA_IPE = [0xfff07a, 0xf8cc3a, 0xd8a020, 0x9a6a14] as const;
const COPA_GALERIA = [0x7cc050, 0x56a03e, 0x3c7e30, 0x285e24] as const;
const COPA_MATA = [0x5cae5e, 0x3f8f4c, 0x2c7440, 0x1c5432] as const;
const TRONCO = 0x6a4a2e;

/** Sombra elíptica pontilhada sob um objeto (centro x, base y). */
function sombraEliptica(img: Imagem, cx: number, cy: number, rx: number, ry: number): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 > 1) continue;
      if (pontilhado(x, y, 0.5)) pintar(img, x, y, misturar(corEm(img, x, y), SOMBRA_CHAO, 0.4));
    }
}

/** Árvore vista de cima/frente: copa redonda sombreada, tronco curto, contorno. */
function arvore(raio: number, tons: readonly Cor[]): Imagem {
  const d = Math.ceil(raio * 2) + 1;
  const img = criarImagem(d, d + 3);
  colar(img, bolhas(d, d, [{ x: d / 2, y: d / 2, r: raio }], tons), 0, 0);
  const meio = Math.floor(d / 2);
  for (let y = d - 1; y < d + 3; y++) {
    pintar(img, meio - 1, y, misturar(TRONCO, 0xffffff, 0.15));
    pintar(img, meio, y, TRONCO);
  }
  return contornar(img, CONTORNO);
}

/** Buriti: tronco fino e leque de folhas (veredas do cerrado). */
function buriti(semente: number): Imagem {
  const img = criarImagem(15, 20);
  for (let y = 7; y < 20; y++) {
    pintar(img, 7, y, 0x8a6a44);
    pintar(img, 8, y, y % 3 === 0 ? 0x5a4026 : 0x6e5234);
  }
  for (let f = 0; f < 9; f++) {
    const a = Math.PI * (1.05 + (f / 8) * 0.9) + (ruido(semente, f, 3) - 0.5) * 0.2;
    const comp = 6 + ruido(semente, f, 4) * 2;
    for (let s = 0; s <= comp; s += 0.5) {
      const queda = (s / comp) ** 2 * 3;
      const x = Math.round(7.5 + Math.cos(a) * s);
      const y = Math.round(7 + Math.sin(a) * s * 0.75 + queda);
      pintar(img, x, y, s < comp * 0.5 ? 0x6cb048 : f % 2 ? 0x3e8030 : 0x4e9638);
    }
  }
  return contornar(img, CONTORNO);
}

const CUPIM: Paleta = { a: 0xe08a4c, b: 0xb0602e, c: 0x763a1e };
const CUPINZEIRO = ['...aa...', '..aaba..', '.aabbba.', '.abbbbc.', 'aabbbbcc', 'abbbbccc'];
const PEDRA: Paleta = { l: 0xf4dcb0, m: 0xd8b07c, s: 0xa8784c };
const PEDRA_MUSGO: Paleta = { l: 0xc4d4a0, m: 0x94ac78, s: 0x627a52 };
const PEDRA_M = ['.lmm.', 'lmmms', 'mmmss', '.sss.'];

/** Prédio do campus visto em 3/4: telhado de cerâmica, fachada clara com janelas e porta. */
function predioCampus(): Imagem {
  const largura = 42;
  const img = criarImagem(largura, 28);
  for (let y = 0; y < 11; y++)
    for (let x = 0; x < largura; x++) {
      const inset = Math.max(0, 3 - y);
      if (x < inset || x >= largura - inset) continue;
      const cor = y === 0 ? 0xf08a6c : y % 3 === 0 ? 0xa83a2c : x % 4 === 0 ? 0xc04a38 : 0xd65a44;
      pintar(img, x, y, cor);
    }
  for (let y = 11; y < 28; y++)
    for (let x = 1; x < largura - 1; x++) {
      let cor = x < 4 ? 0xfaf6e8 : x > largura - 5 ? 0xd8d0bc : 0xf0eadc;
      if (y === 11) cor = 0x8a7a6a;
      const jx = (x - 4) % 6;
      const janela = y >= 14 && y <= 17 && x >= 4 && x < largura - 4 && jx < 3;
      const janela2 =
        y >= 20 && y <= 23 && x >= 4 && x < largura - 4 && jx < 3 && Math.abs(x - largura / 2) > 4;
      if (janela || janela2) cor = jx === 0 && (y === 14 || y === 20) ? 0xb8e0f8 : 0x4a7ab8;
      if (Math.abs(x + 0.5 - largura / 2) < 3 && y >= 21) cor = y === 21 ? 0x5a3a22 : 0x7a5232;
      pintar(img, x, y, cor);
    }
  return contornar(img, CONTORNO);
}

/** Fogueira da base de campo: anel de pedras e chama (a fumaça é animada na cena). */
export const FOGUEIRA = { x: 58, y: 138 } as const;
function fogueira(): Imagem {
  return contornar(
    deMatriz(['..rYr..', '.rYOYr.', 'pRORORp', 'ppbbbpp', '.ppppp.'], {
      Y: 0xfff07a,
      O: 0xff9a2a,
      R: 0xe0442a,
      r: 0xff7a2a,
      b: 0x6a4a2e,
      p: 0xa4a8b4,
    }),
    CONTORNO,
  );
}

// ——————————————————————————————————————————————————————————— fundo

/** Distância (px) de cada pixel à estrada mais próxima (até 24); Infinity sem estradas. */
function distanciaAsEstradas(caminhos: readonly (readonly Ponto[])[]): Float32Array {
  const dist = new Float32Array(W * H).fill(Infinity);
  const R = 24;
  for (const pontos of caminhos)
    for (let i = 1; i < pontos.length; i++) {
      const [x0, y0] = pontos[i - 1]!;
      const [x1, y1] = pontos[i]!;
      const passos = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      for (let k = 0; k <= passos; k += 2) {
        const px = x0 + ((x1 - x0) * k) / passos;
        const py = y0 + ((y1 - y0) * k) / passos;
        for (let y = Math.floor(py - R); y <= py + R; y++)
          for (let x = Math.floor(px - R); x <= px + R; x++) {
            if (x < 0 || y < 0 || x >= W || y >= H) continue;
            const d = Math.hypot(x - px, y - py);
            const j = y * W + x;
            if (d < dist[j]!) dist[j] = d;
          }
      }
    }
  return dist;
}

const CAMPUS = { x: 10, y: 92, w: 44, h: 30 };

/**
 * Fundo do mapa: terreno dos dois mundos e decoração. `caminhos` (todas as arestas) e `nos` deixam livres as
 * estradas e os marcos; sem eles (testes), a decoração só evita a água e os paredões.
 */
export function fundoMapa(
  nos: readonly { x: number; y: number }[] = [],
  caminhos: readonly (readonly Ponto[])[] = [],
): Imagem {
  const g = geometria();
  const img = criarImagem(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) pintar(img, x, y, corDoTerreno(g, x, y));
  pintarAgua(img, g);
  sombraDoParedao(img, g);

  const dEstrada = distanciaAsEstradas(caminhos);
  const ocupados: { x: number; y: number; r: number }[] = [];
  const livre = (x: number, y: number, r: number, tipos: readonly Terreno[]): boolean => {
    if (x - r < 1 || x + r > W - 2 || y - r < 1 || y > H - 2) return false;
    for (const [dx, dy] of [
      [0, 0],
      [-r, 0],
      [r, 0],
      [0, -r],
      [0, 2],
    ] as const)
      if (!tipos.includes(tipoEm(g, Math.round(x + dx), Math.round(y + dy)) as Terreno)) return false;
    if (dEstrada[Math.round(y) * W + Math.round(x)]! < r + 6) return false;
    if (nos.some((n) => Math.hypot(n.x - x, n.y - y) < r + 13)) return false;
    if (
      x + r > CAMPUS.x - 4 &&
      x - r < CAMPUS.x + CAMPUS.w + 4 &&
      y + 4 > CAMPUS.y - 4 &&
      y - r < CAMPUS.y + CAMPUS.h + 6
    )
      return false;
    if (Math.hypot(x - FOGUEIRA.x, y - FOGUEIRA.y) < r + 8) return false;
    return ocupados.every((o) => Math.hypot(o.x - x, o.y - y) > o.r + r + 1);
  };
  const colarComSombra = (sp: Imagem, x: number, yBase: number, r: number) => {
    sombraEliptica(img, x + 1, yBase, r + 1, 2);
    colar(img, sp, Math.round(x - sp.largura / 2), Math.round(yBase - sp.altura + 1));
  };

  // Campus (perto da base) e a fogueira da base de campo.
  const campus = predioCampus();
  sombraEliptica(img, CAMPUS.x + CAMPUS.w / 2 + 2, CAMPUS.y + CAMPUS.h, CAMPUS.w / 2 + 2, 3);
  colar(img, campus, CAMPUS.x, CAMPUS.y);
  const fogo = fogueira();
  colar(img, fogo, FOGUEIRA.x - (fogo.largura >> 1), FOGUEIRA.y - fogo.altura + 1);

  const rng = criarRng(5);
  // Pequenos: flores, pedras e cupinzeiros.
  const FLORES = [0xffffff, 0xfff07a, 0xff9ac8, 0xc8a0ff] as const;
  for (let i = 0; i < 420; i++) {
    const x = Math.round(rng.uniforme(2, W - 2));
    const y = Math.round(rng.uniforme(2, H - 2));
    const t = tipoEm(g, x, y);
    if ((t !== TERRENO.grama && t !== TERRENO.chapada && t !== TERRENO.mata) || dEstrada[y * W + x]! < 6)
      continue;
    if (nos.some((n) => Math.hypot(n.x - x, n.y - y) < 12)) continue;
    const cor = FLORES[i % FLORES.length]!;
    pintar(img, x, y, cor);
    if (i % 3 === 0) pintar(img, x + 2, y + 1, cor);
  }
  const terra1 = [TERRENO.grama, TERRENO.chapada] as const;
  for (let i = 0; i < 90; i++) {
    const x = rng.uniforme(4, X_SERRA - 20);
    const y = rng.uniforme(6, H - 4);
    const cupim = ruidoSuave(x, y, 30, 3) > 0.55;
    const r = cupim ? 4 : 3;
    if (!cupim && i % 3 !== 0) continue;
    if (!livre(x, y, r, terra1)) continue;
    ocupados.push({ x, y, r });
    const sp = contornar(deMatriz(cupim ? CUPINZEIRO : PEDRA_M, cupim ? CUPIM : PEDRA), CONTORNO);
    colarComSombra(sp, x, y, r);
  }
  for (let i = 0; i < 30; i++) {
    const x = rng.uniforme(X_SERRA + 4, W - 4);
    const y = rng.uniforme(40, H - 4);
    if (!livre(x, y, 3, [TERRENO.mata])) continue;
    ocupados.push({ x, y, r: 3 });
    colarComSombra(contornar(deMatriz(PEDRA_M, PEDRA_MUSGO), CONTORNO), x, y, 3);
  }

  // Árvores do cerrado (ipês amarelos e árvores tortuosas), buritis na vereda.
  for (let i = 0; i < 700; i++) {
    const x = rng.uniforme(6, xDoRio(0) - 14);
    const y = rng.uniforme(8, H - 2);
    const bosque = ruidoSuave(x, y, 34, 50) > 0.56;
    if (!bosque && i % 9 !== 0) continue;
    const ipe = i % 7 === 0;
    const r = ipe ? 5 : 4 + (i % 2);
    if (tipoEm(g, Math.round(x), Math.round(y)) === TERRENO.chapada && !ipe && i % 2 === 0) continue;
    if (!livre(x, y, r + 1, terra1)) continue;
    ocupados.push({ x, y, r: r + 1 });
    colarComSombra(arvore(r, ipe ? COPA_IPE : COPA_CERRADO), x, y, r);
  }
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + rng.uniforme(-0.1, 0.1);
    const x = LAGOA.x + Math.cos(a) * (LAGOA.rx + 8 + rng.uniforme(0, 6));
    const y = LAGOA.y + Math.sin(a) * (LAGOA.ry + 6 + rng.uniforme(0, 4));
    if (!livre(x, y, 4, [TERRENO.grama])) continue;
    ocupados.push({ x, y, r: 4 });
    colarComSombra(buriti(i), x, y, 4);
  }

  // Maciços de copas: mata de galeria na margem oeste do rio e mata atlântica no Mundo 2. Só a borda do maciço
  // tem contorno, como numa floresta de mapa de 16 bits.
  const macico = criarImagem(W, H);
  for (let y = 4; y < H + 4; y += 6)
    for (let x = 2; x < W; x += 6) {
      const jx = x + Math.round((ruido(x, y, 41) - 0.5) * 4);
      const jy = y + Math.round((ruido(x, y, 42) - 0.5) * 4);
      const r = 5 + Math.round(ruido(x, y, 43) * 2);
      const galeria =
        jx < xDoRio(jy) && xDoRio(jy) - jx > 11 && xDoRio(jy) - jx < 34 && ruidoSuave(jx, jy, 20, 44) > 0.32;
      const mata = jx >= X_SERRA && ruidoSuave(jx, jy, 26, 45) > 0.3;
      if (!galeria && !mata) continue;
      const tipos = galeria ? [TERRENO.grama] : [TERRENO.mata];
      if (!livre(jx, jy, r, tipos)) continue;
      if (dEstrada[jy * W + jx]! < r + 7) continue;
      const copa = bolhas(
        r * 2 + 1,
        r * 2 + 1,
        [{ x: r + 0.5, y: r + 0.5, r }],
        galeria ? COPA_GALERIA : COPA_MATA,
      );
      colar(macico, copa, jx - r, jy - r);
    }
  // Sombra do maciço no chão (duas linhas abaixo da borda inferior), depois o maciço contornado.
  for (let y = 1; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (opaco(macico, x, y)) continue;
      if (opaco(macico, x, y - 1) || (opaco(macico, x, y - 2) && pontilhado(x, y, 0.5)))
        pintar(img, x, y, misturar(corEm(img, x, y), SOMBRA_CHAO, 0.45));
    }
  colar(img, contornar(macico, 0x10281a), -1, -1);
  return img;
}

// ——————————————————————————————————————————————————————————— água animada

export const QUADROS_AGUA = 4;

/**
 * Camada animada da água (quadro `k` de `QUADROS_AGUA`): traços de brilho que correm, espuma que pisca na beira e
 * a queda da cachoeira. Transparente fora da água.
 */
export function aguaMapa(k: number): Imagem {
  const g = geometria();
  const img = criarImagem(W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const t = tipoEm(g, x, y);
      if (t === TERRENO.cachoeira) {
        const f = (((y - k * 3 + ((x * 5) % 7)) % 6) + 6) % 6;
        const borda = x === CACHOEIRA.x0 || x === CACHOEIRA.x1;
        pintar(img, x, y, borda ? 0x5ab0e8 : f < 2 ? 0xffffff : f < 4 ? 0xbce8ff : 0x7cc8f4);
        continue;
      }
      if (t !== TERRENO.agua) continue;
      const beira = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => tipoEm(g, x + dx!, y + dy!) === TERRENO.areia);
      if (beira) {
        if ((x + y + k) % 2 === 0) pintar(img, x, y, k % 2 ? 0xe8f8ff : 0xffffff);
        continue;
      }
      // Espuma ao pé da cachoeira.
      if (Math.hypot(x - POCO.x, (y - POCO.y) * 2) < 6 && ruido(x, y, k) < 0.5) {
        pintar(img, x, y, 0xffffff);
        continue;
      }
      const linha = (y + (x >> 4)) % 4 === 0;
      const traco = (((x + k * 2 + ((y >> 2) & 1) * 7) % 13) + 13) % 13 < 3;
      if (linha && traco) pintar(img, x, y, 0xc8ecff);
    }
  return img;
}

// ——————————————————————————————————————————————————————————— estradas

export const COR_ESTRADA = {
  borda: 0x6a4424,
  terra: 0xe6c88c,
  luz: 0xf8e6b4,
  sombra: 0xc49a62,
  pedra: 0xc8a470,
};
const ESCADA = { degrau: 0xf2dcae, espelho: 0x9a6a3a, lado: 0x5a3a1e };

/**
 * Estradas dos caminhos dados, numa imagem transparente do tamanho do mapa: terra batida de ~5 px com borda escura,
 * realce em cima e sombra embaixo; escada talhada onde cruzam o paredão; nada sobre a água (a ponte é o marco).
 * Com `destino`, pinta por cima dele (só na área dos caminhos): uma estrada que cresce é repintada a cada quadro.
 */
export function pintarEstradas(caminhos: readonly (readonly Ponto[])[], destino?: Imagem): Imagem {
  const g = geometria();
  const img = destino ?? criarImagem(W, H);
  const mascara = new Uint8Array(W * H);
  let x0 = W;
  let y0 = H;
  let x1 = 0;
  let y1 = 0;
  for (const pontos of caminhos)
    for (let i = 1; i < pontos.length; i++) {
      const [ax, ay] = pontos[i - 1]!;
      const [bx, by] = pontos[i]!;
      const passos = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
      for (let k = 0; k <= passos; k++) {
        const px = Math.round(ax + ((bx - ax) * k) / passos);
        const py = Math.round(ay + ((by - ay) * k) / passos);
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) {
            if (dx * dx + dy * dy > 6) continue;
            const x = px + dx;
            const y = py + dy;
            if (x < 0 || y < 0 || x >= W || y >= H) continue;
            mascara[y * W + x] = 1;
            if (x < x0) x0 = x;
            if (y < y0) y0 = y;
            if (x > x1) x1 = x;
            if (y > y1) y1 = y;
          }
      }
    }
  const m = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && mascara[y * W + x] === 1;
  for (let y = Math.max(0, y0 - 1); y <= Math.min(H - 1, y1 + 1); y++)
    for (let x = Math.max(0, x0 - 1); x <= Math.min(W - 1, x1 + 1); x++) {
      const t = tipoEm(g, x, y);
      if (t === TERRENO.agua) continue;
      if (!m(x, y)) {
        if (m(x - 1, y) || m(x + 1, y) || m(x, y - 1) || m(x, y + 1)) pintar(img, x, y, COR_ESTRADA.borda);
        continue;
      }
      if (t === TERRENO.paredao || t === TERRENO.lateral) {
        const lado = !m(x - 1, y) || !m(x + 1, y);
        pintar(
          img,
          x,
          y,
          lado ? ESCADA.lado : (y - sulChapada(x)) % 2 === 0 ? ESCADA.espelho : ESCADA.degrau,
        );
        continue;
      }
      let cor = COR_ESTRADA.terra;
      if (!m(x, y + 1)) cor = COR_ESTRADA.sombra;
      else if (!m(x, y - 1)) cor = COR_ESTRADA.luz;
      else if (ruido(x, y, 4) < 0.07) cor = COR_ESTRADA.pedra;
      pintar(img, x, y, cor);
    }
  return img;
}

// ——————————————————————————————————————————————————————————— marcos

export const LADO_NO = 20;
export const QUADROS_NOS = ['aberto', 'concluido', 'bloqueado', 'construcao', 'base', 'ponte'] as const;
export type QuadroNo = (typeof QUADROS_NOS)[number];
/** Variantes do marco de fase: comum (amarelo), com saída alternativa (vermelho) e fim de mundo (marco geodésico). */
export const VARIANTES_NO = ['comum', 'alternativa', 'fimDeMundo'] as const satisfies readonly MarcoNo[];
export type VarianteNo = MarcoNo;

interface CoresDisco {
  readonly face: Cor;
  readonly luz: Cor;
  readonly lado: Cor;
  readonly ladoEscuro: Cor;
}
const AMARELO: CoresDisco = { face: 0xffd23a, luz: 0xfff4a8, lado: 0xd8901a, ladoEscuro: 0x9a5a10 };
const VERMELHO: CoresDisco = { face: 0xf0483a, luz: 0xffb0a0, lado: 0xb02a22, ladoEscuro: 0x701414 };
const CINZA: CoresDisco = { face: 0xa8adb8, luz: 0xd4d8e0, lado: 0x787e8c, ladoEscuro: 0x50566a };
const LARANJA: CoresDisco = { face: 0xff8a2a, luz: 0xffd8b0, lado: 0xc85a10, ladoEscuro: 0x8a3a08 };

/** Disco em relevo (face, espessura) num quadro de 18 × 18, ainda sem contorno. */
function disco(c: CoresDisco, espessura = 3, rx = 7.5, ry = 4.5, cy = 8): Imagem {
  const img = criarImagem(18, 18);
  const cx = 9;
  for (let y = 0; y < 18; y++)
    for (let x = 0; x < 18; x++) {
      const ex = (x + 0.5 - cx) / rx;
      const topo = ex * ex + ((y + 0.5 - cy) / ry) ** 2 <= 1;
      const lado = !topo && y + 0.5 >= cy && ex * ex + ((y + 0.5 - cy - espessura) / ry) ** 2 <= 1;
      if (topo) {
        const brilho = ((x + 0.5 - cx + 2.5) / 3.6) ** 2 + ((y + 0.5 - cy + 1.6) / 1.8) ** 2 <= 1;
        pintar(img, x, y, brilho ? c.luz : c.face);
      } else if (lado) pintar(img, x, y, x + 0.5 < cx + 2 ? c.lado : c.ladoEscuro);
    }
  return img;
}

/** Bandeirola de baliza (vermelho e branco) cravada no centro do marco: fase concluída. */
function bandeirola(img: Imagem, x: number, yPe: number): void {
  for (let y = yPe - 8; y <= yPe; y++) pintar(img, x, y, 0x4a3628);
  for (let y = 0; y < 3; y++)
    for (let dx = 1; dx <= 4; dx++) pintar(img, x + dx, yPe - 8 + y, (dx + y) % 2 ? 0xe03a3a : 0xffffff);
}

/** Contorno e sombra pontilhada sob o objeto, num quadro de 20 × 20 (base no fundo do quadro). */
function finalizar(img: Imagem, sombra = true): Imagem {
  const c = contornar(img, CONTORNO);
  const q = criarImagem(LADO_NO, LADO_NO);
  colar(q, c, Math.floor((LADO_NO - c.largura) / 2), LADO_NO - c.altura);
  if (!sombra) return q;
  for (let y = 14; y < LADO_NO; y++)
    for (let x = 0; x < LADO_NO; x++) {
      if (opaco(q, x, y)) continue;
      if (((x + 0.5 - 11) / 8.5) ** 2 + ((y + 0.5 - 17) / 2.6) ** 2 > 1) continue;
      if (pontilhado(x, y, 0.5)) pintar(q, x, y, 0x1a2a10, 140);
    }
  return q;
}

const CONE: Paleta = { O: 0xff7d1f, W: 0xffffff, D: 0xc9501a };
const CONE_M = ['...OO...', '..OWWO..', '..ODDO..', '.OWWWWO.', '.ODDDDO.', 'OOOOOOOO'];
const BARRACA: Paleta = {
  F: 0xff7d1f,
  P: 0x7a5a3a,
  Y: 0xf4f6fa,
  y: 0xc8d0e0,
  T: 0x3f78d8,
  t: 0x2a52a0,
  D: 0x1a2440,
  B: 0x8a6a44,
};
const BARRACA_M = [
  '........FF........',
  '........FFF.......',
  '........P.........',
  '.......YYTT.......',
  '......YYYTTt......',
  '.....YYYTTTtt.....',
  '....YYYyTDTTtt....',
  '...YYYyTDDDTTtt...',
  '..YYYyTTDDDTTTtt..',
  '.YYYyTTDDDDDTTTtt.',
  'YYYyyTTDDDDDTTTttt',
  'B.......BB.......B',
];
const PONTE: Paleta = { R: 0x8a5a2e, r: 0x5a3a1e, P: 0xd49a62, Q: 0xa8703e, p: 0x7a4e2a };
const PONTE_M = [
  'R.R.R.R.R.R.R.R.R.R',
  'RRRRRRRRRRRRRRRRRRR',
  'PQPQPQPQPQPQPQPQPQP',
  'PQPQPQPQPQPQPQPQPQP',
  'PQPQPQPQPQPQPQPQPQP',
  'PQPQPQPQPQPQPQPQPQP',
  'ppppppppppppppppppp',
  'RRRRRRRRRRRRRRRRRRR',
  'r.r.r.r.r.r.r.r.r.r',
];

/** Marco geodésico (pilar de concreto com chapa) sobre uma laje: o fim de cada mundo. */
function marcoGeodesico(chapa: Cor, base: CoresDisco, apagado: boolean): Imagem {
  const img = disco(base, 2, 7.5, 3.6, 13);
  const concreto = apagado ? [0xb4b8c0, 0x9094a0, 0x6a7080] : [0xfaf6ea, 0xd8d2c0, 0xa8a290];
  for (let y = 2; y <= 13; y++)
    for (let x = 6; x <= 11; x++) {
      const larg = y < 4 ? 1 : 0;
      if (x < 6 + larg || x > 11 - larg) continue;
      pintar(img, x, y, x <= 7 ? concreto[0]! : x <= 9 ? concreto[1]! : concreto[2]!);
    }
  // Chapa de bronze na face do pilar e faixa colorida (estado).
  for (const [x, y] of [
    [8, 6],
    [9, 6],
    [8, 7],
    [9, 7],
  ] as const)
    pintar(img, x, y, apagado ? 0x8a8a8a : 0xffc83a);
  for (let x = 6; x <= 11; x++) pintar(img, x, 10, chapa);
  return img;
}

function quadroNo(nome: QuadroNo, variante: VarianteNo): Imagem {
  const cores = variante === 'alternativa' ? VERMELHO : AMARELO;
  if (nome === 'base') return finalizar(deMatriz(BARRACA_M, BARRACA));
  if (nome === 'ponte') return finalizar(deMatriz(PONTE_M, PONTE), false);
  if (variante === 'fimDeMundo') {
    switch (nome) {
      case 'aberto':
        return finalizar(marcoGeodesico(AMARELO.face, AMARELO, false));
      case 'concluido': {
        const img = marcoGeodesico(AMARELO.face, AMARELO, false);
        const comFlag = criarImagem(18, 18);
        colar(comFlag, img, 0, 0);
        bandeirola(comFlag, 9, 9);
        return finalizar(comFlag);
      }
      case 'bloqueado':
        return finalizar(marcoGeodesico(CINZA.lado, CINZA, true));
      case 'construcao': {
        const img = marcoGeodesico(LARANJA.face, LARANJA, false);
        colar(img, deMatriz(CONE_M, CONE), 10, 10);
        return finalizar(img);
      }
    }
  }
  switch (nome) {
    case 'aberto':
      return finalizar(disco(cores));
    case 'concluido': {
      const img = disco(cores);
      bandeirola(img, 9, 8);
      return finalizar(img);
    }
    case 'bloqueado':
      return finalizar(disco(CINZA));
    case 'construcao': {
      const img = disco(LARANJA);
      colar(img, deMatriz(CONE_M, CONE), 5, 1);
      return finalizar(img);
    }
  }
}

/** Folha com um marco de 20 × 20 por estado (`QUADROS_NOS`), na variante dada. */
export function folhaNos(variante: VarianteNo = 'comum'): Imagem {
  const folha = criarImagem(LADO_NO * QUADROS_NOS.length, LADO_NO);
  QUADROS_NOS.forEach((nome, i) => colar(folha, quadroNo(nome, variante), i * LADO_NO, 0));
  return folha;
}

// ——————————————————————————————————————————————————————————— Romário visto de cima

export const LARGURA_ROMARIO_MAPA = 16;
export const ALTURA_ROMARIO_MAPA = 18;
export const QUADROS_ROMARIO_MAPA = ['baixo0', 'baixo1', 'cima0', 'cima1', 'lado0', 'lado1'] as const;
const ROMARIO_CIMA: Paleta = {
  W: 0xffffff,
  H: 0xd8dde8,
  K: 0x8a8f99,
  S: 0xe0a070,
  s: 0xb87a50,
  k: 0x2a1a10,
  m: 0x3a2418,
  h: 0x3a2418,
  O: 0xff7d1f,
  o: 0xd85a10,
  R: 0xe8f0ff,
  N: 0x34457e,
  B: 0x4a2a14,
};
const CABECA_FRENTE = [
  '....WWWWWW....',
  '...WWWWWWWW...',
  '..WWWWWWWWHH..',
  '..KKKKKKKKKK..',
  '...SSSSSSSS...',
  '...SkSSSSkS...',
  '...SSmmmmSS...',
  '....SSSSSS....',
];
const CORPO_FRENTE = ['..OOROOOOROO..', '.SOOROOOOROOS.', '.SOORRRRRROOS.', '.sooRooooRoos.'];
const CABECA_COSTAS = [
  '....WWWWWW....',
  '...WWWWWWWW...',
  '..HWWWWWWWWH..',
  '..KKKKKKKKKK..',
  '...hhhhhhhh...',
  '...hhhhhhhh...',
  '....hhhhhh....',
  '....SSSSSS....',
];
const CORPO_COSTAS = ['..OOOOOOOOOO..', '.SORRRRRRRROS.', '.SOOROOOOROOS.', '.sooRooooRoos.'];
const PERNAS_A = ['...NNNNNNNN...', '...NNN..NNN...', '...NNN..BBB...', '...BBB........'];
const PERNAS_B = ['...NNNNNNNN...', '...NNN..NNN...', '...BBB..NNN...', '........BBB...'];
const CABECA_LADO = [
  '.....WWWWW....',
  '....WWWWWWW...',
  '...WWWWWWWWH..',
  '...KKKKKKKKKKK',
  '....hSSSSS....',
  '....hSSSkS....',
  '....hSSSSmm...',
  '.....SSSS.....',
];
const CORPO_LADO = ['....OOOOOO....', '....OROOOO....', '....ORRRRR....', '....ooSSoo....'];
const PERNAS_LADO_A = ['....NNNNNN....', '...NNN..NNN...', '..NNN....NNN..', '..BBB....BBB..'];
const PERNAS_LADO_B = ['....NNNNNN....', '....NNNNN.....', '....NNNNN.....', '....BBBBBB....'];

export function folhaRomarioMapa(): Imagem {
  const quadros = [
    [...CABECA_FRENTE, ...CORPO_FRENTE, ...PERNAS_A],
    [...CABECA_FRENTE, ...CORPO_FRENTE, ...PERNAS_B],
    [...CABECA_COSTAS, ...CORPO_COSTAS, ...PERNAS_A],
    [...CABECA_COSTAS, ...CORPO_COSTAS, ...PERNAS_B],
    [...CABECA_LADO, ...CORPO_LADO, ...PERNAS_LADO_A],
    [...CABECA_LADO, ...CORPO_LADO, ...PERNAS_LADO_B],
  ];
  const folha = criarImagem(LARGURA_ROMARIO_MAPA * quadros.length, ALTURA_ROMARIO_MAPA);
  quadros.forEach((m, i) =>
    colar(folha, contornar(deMatriz(m, ROMARIO_CIMA), CONTORNO), i * LARGURA_ROMARIO_MAPA, 0),
  );
  return folha;
}

/** Sombra de Romário no chão (elipse pontilhada). */
export function sombraMapa(): Imagem {
  const img = criarImagem(12, 4);
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 12; x++)
      if (((x + 0.5 - 6) / 6) ** 2 + ((y + 0.5 - 2) / 2) ** 2 <= 1) pintar(img, x, y, 0x10180c, 120);
  return img;
}

/** Baforada de fumaça da fogueira (a cena sobe e apaga). */
export function fumacaMapa(): Imagem {
  const img = criarImagem(6, 6);
  for (let y = 0; y < 6; y++)
    for (let x = 0; x < 6; x++) {
      const d = Math.hypot(x + 0.5 - 3, y + 0.5 - 3);
      if (d < 3) pintar(img, x, y, d < 1.8 && y < 3 ? 0xf4f4f4 : 0xc8ccd4);
    }
  return img;
}
