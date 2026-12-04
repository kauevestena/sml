/**
 * Arte do mapa-múndi (spec 006, FR-004, FR-007; MIT, ver ASSETS.md), gerada por código: fundo de 768 × 216 px com o
 * Mundo 1 ("Campus e Cerrado": capim, árvores, cupinzeiros) e o Mundo 2 ("Serra e Mata Atlântica": mata escura, serra,
 * rio), marcos dos nós (aberto, concluído, bloqueado, em construção), barraca da base, ponte e Romário visto de cima.
 */
import { criarRng } from '../../domain/rng.ts';
import { bolhas } from './objetos.ts';
import {
  colar,
  contornar,
  criarImagem,
  deMatriz,
  misturar,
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
/** Fronteira entre os dois mundos (px do mapa). */
const X_MUNDO_2 = 384;
/** Rio que separa os mundos, onde fica a ponte (centro, em px). */
const X_RIO = 352;

const CAPIM = [0xa6c75f, 0x94b84f, 0x82a843, 0xb9d672] as const;
const MATA = [0x2f6b4a, 0x285c40, 0x214e36, 0x3a7a55] as const;

/** Distância (px) do centro do rio em y: o rio serpenteia de cima a baixo. */
const xDoRio = (y: number) => X_RIO + Math.round(5 * Math.sin(y / 17));

/** Serra azulada ao fundo do Mundo 2, na faixa superior. */
function alturaSerra(x: number): number {
  const a = Math.sin(x / 23) * 6 + Math.sin(x / 9 + 1) * 3;
  return 26 + a;
}

function copa(raio: number, tons: readonly Cor[]): Imagem {
  const d = Math.ceil(raio * 2) + 2;
  return contornar(bolhas(d, d, [{ x: d / 2, y: d / 2, r: raio }], tons), CONTORNO);
}

const COPA_CERRADO = [0x6ea03a, 0x568b2e, 0x3f7424, 0x2c5a1c] as const;
const COPA_MATA = [0x3f8f58, 0x2f7a49, 0x226339, 0x174a2a] as const;

const CUPIM: Paleta = { a: 0xd27a44, b: 0xa85a30, c: 0x6e3820 };
const CUPINZEIRO = ['..aa..', '.aaba.', 'aabbba', 'abbbbc', 'bbbbcc'];

/** Fundo do mapa: terreno dos dois mundos, serra, rio e decoração sem tocar nos nós de `reservados`. */
export function fundoMapa(reservados: readonly { x: number; y: number }[] = []): Imagem {
  const img = criarImagem(LARGURA_MAPA, ALTURA_MAPA);
  for (let y = 0; y < ALTURA_MAPA; y++)
    for (let x = 0; x < LARGURA_MAPA; x++) {
      const mata = x >= X_MUNDO_2;
      const tons = mata ? MATA : CAPIM;
      const r = ruido(x >> 1, y >> 1, mata ? 7 : 3);
      const mancha = ruido(x >> 4, y >> 4, 11);
      let cor = tons[r < 0.55 ? 0 : r < 0.8 ? 1 : r < 0.92 ? 2 : 3]!;
      if (mancha > 0.7 && pontilhado(x, y, 0.5)) cor = tons[2]!;
      pintar(img, x, y, cor);
    }
  // Serra ao fundo do Mundo 2.
  for (let x = X_MUNDO_2; x < LARGURA_MAPA; x++) {
    const topo = Math.round(alturaSerra(x));
    for (let y = 0; y < topo; y++) {
      const t = y / topo;
      pintar(img, x, y, misturar(0x6f86b8, 0x4a5f8f, t) + (pontilhado(x, y, 0.3) ? 0x0a0a0a : 0));
    }
    pintar(img, x, topo, 0x2f4070);
  }
  // Rio entre os mundos: faixa azul de 12 px com margem de areia.
  for (let y = 0; y < ALTURA_MAPA; y++) {
    const c = xDoRio(y);
    for (let dx = -8; dx <= 8; dx++) {
      const margem = Math.abs(dx) >= 7;
      const cor = margem ? 0xe5d29a : (y + dx) % 6 === 0 ? 0x8fd0f0 : 0x4a9ad6;
      pintar(img, c + dx, y, cor);
    }
  }
  // Decoração: árvores e cupinzeiros, longe dos nós e do rio.
  const rng = criarRng(5);
  const livre = (x: number, y: number) =>
    Math.abs(x - xDoRio(y)) > 14 && reservados.every((n) => Math.hypot(n.x - x, n.y - y) > 20);
  for (let i = 0; i < 90; i++) {
    const mata = i % 2 === 1;
    const x = Math.round(rng.uniforme(mata ? X_MUNDO_2 + 6 : 6, mata ? LARGURA_MAPA - 8 : X_MUNDO_2 - 6));
    const y = Math.round(rng.uniforme(mata ? alturaSerra(x) + 14 : 10, ALTURA_MAPA - 8));
    if (!livre(x, y)) continue;
    if (!mata && i % 6 === 0) {
      const c = contornar(deMatriz(CUPINZEIRO, CUPIM), CONTORNO);
      colar(img, c, x - 3, y - 4);
      continue;
    }
    const c = mata ? copa(6 + (i % 3), COPA_MATA) : copa(4 + (i % 3), COPA_CERRADO);
    colar(img, c, x - (c.largura >> 1), y - (c.altura >> 1));
  }
  return img;
}

// ——— Nós ———
export const LADO_NO = 20;
export const QUADROS_NOS = ['aberto', 'concluido', 'bloqueado', 'construcao', 'base', 'ponte'] as const;
export type QuadroNo = (typeof QUADROS_NOS)[number];

function anel(externo: Cor, interno: Cor): Imagem {
  const img = criarImagem(LADO_NO, LADO_NO);
  for (let y = 0; y < LADO_NO; y++)
    for (let x = 0; x < LADO_NO; x++) {
      const d = Math.hypot((x + 0.5 - LADO_NO / 2) / 8.5, (y + 0.5 - LADO_NO / 2) / 6);
      if (d <= 1) pintar(img, x, y, d > 0.7 ? externo : interno);
    }
  return contornar(img, CONTORNO);
}

function emCima(base: Imagem, topo: Imagem, dx = 0, dy = 0): Imagem {
  colar(
    base,
    topo,
    Math.floor((LADO_NO - topo.largura) / 2) + dx,
    Math.floor((LADO_NO - topo.altura) / 2) + dy,
  );
  return base;
}

const BANDEIRA: Paleta = { P: 0xe8e8e8, R: 0xe03a3a, W: 0xffffff };
const CONE: Paleta = { O: 0xff7d1f, W: 0xffffff, D: 0xc9501a };
const BARRACA: Paleta = { Y: 0xe8eef8, T: 0x4f7fd0, D: 0x1f2f5a, B: 0x6b4a2a };
const PONTE: Paleta = { R: 0x8a5a2e, p: 0x5a3a1e, P: 0xc48b58, Q: 0xa8703e };

function quadroNo(nome: QuadroNo): Imagem {
  switch (nome) {
    case 'aberto':
      return anel(0xffd23a, 0xfff2b0);
    case 'concluido':
      return emCima(
        anel(0x4dbf6b, 0xd8f5de),
        contornar(
          deMatriz(['PPPPP', 'PRRRR', 'PRRRR', 'PRRRR', 'P....', 'P....', 'P....', 'P....'], BANDEIRA),
          CONTORNO,
        ),
        0,
        -3,
      );
    case 'bloqueado':
      return anel(0x8a8f99, 0xc4c8d0);
    case 'construcao':
      return emCima(
        anel(0xff7d1f, 0xffe0c0),
        contornar(
          deMatriz(['...OO...', '..OWWO..', '..ODDO..', '.OWWWWO.', '.ODDDDO.', 'OOOOOOOO'], CONE),
          CONTORNO,
        ),
        0,
        -1,
      );
    case 'base':
      return contornar(
        deMatriz(
          [
            '......YY......',
            '.....YYYY.....',
            '....YYTTYY....',
            '...YYTTTTYY...',
            '..YYTTDDTTYY..',
            '.YYTTTDDTTTYY.',
            'YYTTTTDDTTTTYY',
            'BBBBBBBBBBBBBB',
          ],
          BARRACA,
        ),
        CONTORNO,
      );
    case 'ponte':
      return contornar(
        deMatriz(
          [
            'RRRRRRRRRRRRRRRRRR',
            '.p.p.p.p.p.p.p.p.p',
            'PQPQPQPQPQPQPQPQPQ',
            'PPPPPPPPPPPPPPPPPP',
            'PQPQPQPQPQPQPQPQPQ',
            '.p.p.p.p.p.p.p.p.p',
            'RRRRRRRRRRRRRRRRRR',
          ],
          PONTE,
        ),
        CONTORNO,
      );
  }
}

/** Folha com um marco de 20 × 20 por estado, centrado no quadro. */
export function folhaNos(): Imagem {
  const folha = criarImagem(LADO_NO * QUADROS_NOS.length, LADO_NO);
  QUADROS_NOS.forEach((nome, i) => {
    const q = quadroNo(nome);
    const sp = q.largura === LADO_NO && q.altura === LADO_NO ? q : emCima(criarImagem(LADO_NO, LADO_NO), q);
    colar(folha, sp, i * LADO_NO, 0);
  });
  return folha;
}

// ——— Romário visto de cima ———
export const LARGURA_ROMARIO_MAPA = 12;
export const ALTURA_ROMARIO_MAPA = 14;
export const QUADROS_ROMARIO_MAPA = ['0', '1'] as const;
const ROMARIO_CIMA: Paleta = {
  W: 0xffffff,
  H: 0xdfe4ee,
  S: 0xe0a070,
  O: 0xff7d1f,
  N: 0x34457e,
  B: 0x4a2a14,
};
const PASSOS: readonly (readonly string[])[] = [
  [
    '...WWWW...',
    '..WHHHHW..',
    '..WHHHHW..',
    '...WWWW...',
    '..OOOOOO..',
    '.SOOOOOOS.',
    '.SOOOOOOS.',
    '..OOOOOO..',
    '..NN..NN..',
    '..BB..BB..',
  ],
  [
    '...WWWW...',
    '..WHHHHW..',
    '..WHHHHW..',
    '...WWWW...',
    '..OOOOOO..',
    '.SOOOOOOS.',
    '.SOOOOOOS.',
    '..OOOOOO..',
    '...NNNN...',
    '...BBBB...',
  ],
];

export function folhaRomarioMapa(): Imagem {
  const folha = criarImagem(LARGURA_ROMARIO_MAPA * 2, ALTURA_ROMARIO_MAPA);
  PASSOS.forEach((m, i) => {
    const sp = contornar(deMatriz(m, ROMARIO_CIMA), CONTORNO);
    colar(folha, sp, i * LARGURA_ROMARIO_MAPA + Math.floor((LARGURA_ROMARIO_MAPA - sp.largura) / 2), 0);
  });
  return folha;
}
