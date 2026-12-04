/**
 * Ilustração da tela de abertura (spec 008 US7, FR-021): Romário comemorando e Lagartonho de braços cruzados, costas
 * com costas, em desenho vetorial (SVG) com contorno grosso e sombreamento de cel — o estilo das artes promocionais
 * de plataforma clássica, sem copiar nenhuma. Gerada por código, determinística, sem texto embutido; as cores vêm
 * das paletas dos sprites. O módulo é puro (só monta texto), para ser testado sem navegador e trocado depois por
 * arte encomendada, se o autor quiser.
 */
import type { Cor } from './pixel.ts';
import { CONTORNO, PALETA_ROMARIO as R } from './romario.ts';
import { PALETA_TEIU as T } from './topografia.ts';

/** Recorte da ilustração (viewBox): origem e tamanho. */
const ORIGEM: readonly [number, number] = [4, 28];
export const LARGURA_ILUSTRACAO = 596;
export const ALTURA_ILUSTRACAO = 520;

const hex = (c: Cor): string => `#${c.toString(16).padStart(6, '0')}`;
const TINTA = hex(CONTORNO);
/** Espessura do contorno (unidades do viewBox). */
const TRACO = 5;

/** Montador de SVG com ids determinísticos (um contador por desenho). */
class Desenho {
  private defs: string[] = [];
  private corpo: string[] = [];
  private n = 0;

  constructor() {
    // Brilho suave (volume) e sombra suave, usados dentro das partes.
    this.defs.push(
      '<radialGradient id="brilho"><stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/>' +
        '<stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>',
      '<linearGradient id="volume" x1="0" y1="0" x2="1" y2="0"><stop offset="0.55" stop-color="#1c1426" stop-opacity="0"/>' +
        '<stop offset="1" stop-color="#1c1426" stop-opacity="0.28"/></linearGradient>',
    );
  }

  /** Forma fechada com base, sombras e brilhos recortados por ela e contorno por cima. */
  parte(
    d: string,
    base: string,
    opcoes: {
      sombras?: readonly (readonly [string, string])[];
      traco?: number;
      semContorno?: boolean;
      /** Brilho suave: elipse (cx, cy, rx, ry) com gradiente radial. */
      brilho?: readonly [number, number, number, number];
      /** Escurece suavemente o lado direito (volume), na caixa (x, y, largura, altura). */
      volume?: readonly [number, number, number, number];
    } = {},
  ): this {
    const id = `r${++this.n}`;
    this.defs.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
    this.corpo.push(`<path d="${d}" fill="${base}"/>`);
    const dentro: string[] = (opcoes.sombras ?? []).map(([ds, c]) => `<path d="${ds}" fill="${c}"/>`);
    if (opcoes.volume) {
      const [x, y, w, h] = opcoes.volume;
      dentro.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#volume)"/>`);
    }
    if (opcoes.brilho) {
      const [cx, cy, rx, ry] = opcoes.brilho;
      dentro.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#brilho)"/>`);
    }
    if (dentro.length) this.corpo.push(`<g clip-path="url(#${id})">${dentro.join('')}</g>`);
    if (!opcoes.semContorno)
      this.corpo.push(
        `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="${opcoes.traco ?? TRACO}" stroke-linejoin="round"/>`,
      );
    return this;
  }

  /** Membro em forma de tubo (braço, perna, cauda): contorno largo por baixo, cor e faixa de sombra por cima. */
  tubo(
    d: string,
    largura: number,
    cor: string,
    sombra?: string,
    deslocamento: readonly [number, number] = [3, 3],
  ): this {
    const comum = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
    this.corpo.push(`<path d="${d}" ${comum} stroke="${TINTA}" stroke-width="${largura + 2 * TRACO}"/>`);
    this.corpo.push(`<path d="${d}" ${comum} stroke="${cor}" stroke-width="${largura}"/>`);
    if (sombra)
      this.corpo.push(
        `<path d="${d}" ${comum} stroke="${sombra}" stroke-width="${largura * 0.38}" transform="translate(${deslocamento[0]} ${deslocamento[1]})" opacity="0.9"/>`,
      );
    return this;
  }

  /** Traço solto (detalhes: costuras, boca, escamas). */
  linha(d: string, cor = TINTA, largura = 3): this {
    this.corpo.push(
      `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${largura}" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
    return this;
  }

  /** Preenchimento sem contorno (brilhos, pupilas, manchas). */
  mancha(d: string, cor: string, opacidade = 1): this {
    this.corpo.push(`<path d="${d}" fill="${cor}"${opacidade < 1 ? ` opacity="${opacidade}"` : ''}/>`);
    return this;
  }

  elipse(cx: number, cy: number, rx: number, ry: number, cor: string, contorno = false, opacidade = 1): this {
    const traco = contorno ? ` stroke="${TINTA}" stroke-width="${TRACO * 0.7}"` : '';
    const op = opacidade < 1 ? ` opacity="${opacidade}"` : '';
    this.corpo.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${cor}"${traco}${op}/>`);
    return this;
  }

  bruto(svg: string): this {
    this.corpo.push(svg);
    return this;
  }

  svg(largura: number, altura: number, origem: readonly [number, number] = [0, 0]): string {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${origem[0]} ${origem[1]} ${largura} ${altura}" width="${largura}" height="${altura}">` +
      `<defs>${this.defs.join('')}</defs>${this.corpo.join('')}</svg>`
    );
  }
}

// ——————————————————————————————————————————————————————————— cores

const C = {
  capacete: hex(R.W!),
  capaceteMeio: hex(R.H!),
  capaceteSombra: hex(R.h!),
  emblema: hex(R.S!),
  emblemaLuz: '#ffb04a',
  emblemaSombra: '#c9501a',
  jugular: hex(R.J!),
  cabelo: hex(R.A!),
  bigode: hex(R.M!),
  bigodeLuz: hex(R.m!),
  peleLuz: hex(R.L!),
  pele: hex(R.K!),
  peleSombra: hex(R.k!),
  iris: '#5a3420',
  boca: '#7a1f2a',
  lingua: '#e0606e',
  camisaLuz: hex(R.P!),
  camisa: hex(R.O!),
  camisaSombra: hex(R.o!),
  faixa: hex(R.R!),
  faixaSombra: hex(R.r!),
  cinto: hex(R.Y!),
  fivela: hex(R.y!),
  calcaLuz: hex(R.U!),
  calca: hex(R.N!),
  calcaSombra: hex(R.n!),
  botaLuz: hex(R.V!),
  bota: hex(R.B!),
  sola: hex(R.b!),
  luva: hex(R.Q!),
  luvaSombra: hex(R.q!),
  teiu: hex(T.L!),
  teiuSombra: hex(T.K!),
  teiuLuz: '#8a86a2',
  teiuFaixa: hex(T.W!),
  papo: hex(T.Y!),
  papoSombra: hex(T.y!),
  linguaTeiu: hex(T.T!),
  olhoTeiu: '#e8a83a',
  capaceteTeiu: hex(T.H!),
  capaceteTeiuSombra: hex(T.h!),
} as const;

// ——————————————————————————————————————————————————————————— emblema

/** "S" do emblema como caminho (sem texto), centrado em (cx, cy) com altura `a`. */
function caminhoS(cx: number, cy: number, a: number): string {
  const l = a * 0.62;
  const x0 = cx - l / 2;
  const x1 = cx + l / 2;
  const y0 = cy - a / 2;
  const y1 = cy + a / 2;
  return (
    `M ${x1} ${y0 + a * 0.16} C ${x1 - l * 0.2} ${y0 - a * 0.04}, ${x0 - l * 0.05} ${y0 + a * 0.02}, ${x0} ${y0 + a * 0.24} ` +
    `C ${x0 + l * 0.05} ${cy - a * 0.06}, ${x1 - l * 0.05} ${cy + a * 0.02}, ${x1} ${cy + a * 0.24} ` +
    `C ${x1 + l * 0.02} ${y1 - a * 0.02}, ${x0 + l * 0.2} ${y1 + a * 0.04}, ${x0} ${y1 - a * 0.16}`
  );
}

/** Triângulo laranja (marco de vértice) com o "S" branco, no ponto (cx, cy) e lado `l`. */
function emblemaEm(d: Desenho, cx: number, cy: number, l: number): void {
  const h = l * 0.87;
  const topo = `${cx} ${cy - h / 2}`;
  const esq = `${cx - l / 2} ${cy + h / 2}`;
  const dir = `${cx + l / 2} ${cy + h / 2}`;
  d.parte(`M ${topo} L ${dir} L ${esq} Z`, C.emblema, {
    sombras: [
      [
        `M ${cx - l / 2} ${cy + h / 2 - l * 0.1} L ${cx + l / 2} ${cy + h / 2 - l * 0.1} L ${dir} L ${esq} Z`,
        C.emblemaSombra,
      ],
      [
        `M ${topo} L ${cx - l * 0.12} ${cy - h / 2 + l * 0.3} L ${cx - l * 0.36} ${cy + h / 2 - l * 0.12} L ${esq} Z`,
        C.emblemaLuz,
      ],
    ],
    traco: l * 0.07,
  });
  const s = caminhoS(cx, cy + h * 0.12, h * 0.5);
  d.linha(s, C.emblemaSombra, l * 0.13);
  d.bruto(`<g transform="translate(${-l * 0.025} ${-l * 0.025})">`);
  d.linha(s, '#ffffff', l * 0.11);
  d.bruto('</g>');
}

/** Emblema do capacete em vetor, para o logotipo da abertura (mesma forma do emblema em pixel). */
export function emblemaVetorial(): string {
  const d = new Desenho();
  emblemaEm(d, 50, 48, 88);
  return d.svg(100, 92);
}

// ——————————————————————————————————————————————————————————— Romário

function romario(d: Desenho): void {
  // Pernas e botinas (de frente para a esquerda).
  d.tubo('M 232 404 C 236 440, 238 462, 238 488', 50, C.calca, C.calcaSombra, [5, 2]);
  d.tubo('M 170 404 C 166 440, 160 462, 156 488', 52, C.calca, C.calcaSombra, [5, 2]);
  for (const [x0, x1] of [
    [134, 180],
    [214, 262],
  ] as const)
    d.parte(`M ${x0} 452 L ${x1} 452 L ${x1} 466 L ${x0} 466 Z`, C.faixa, {
      sombras: [[`M ${x0} 461 L ${x1} 461 L ${x1} 466 L ${x0} 466 Z`, C.faixaSombra]],
      traco: 3,
    });
  const botina = (x: number) =>
    d.parte(
      `M ${x + 26} 478 L ${x + 30} 516 L ${x - 44} 518 C ${x - 58} 518, ${x - 60} 498, ${x - 44} 494 ` +
        `C ${x - 30} 490, ${x - 22} 486, ${x - 22} 478 Z`,
      C.bota,
      {
        sombras: [
          [`M ${x - 70} 508 L ${x + 40} 506 L ${x + 40} 530 L ${x - 70} 530 Z`, C.sola],
          [
            `M ${x - 46} 494 C ${x - 34} 486, ${x - 22} 488, ${x - 18} 484 L ${x - 18} 496 C ${x - 30} 498, ${x - 44} 500, ${x - 52} 502 Z`,
            C.botaLuz,
          ],
        ],
      },
    );
  botina(240);
  botina(158);

  // Quadril e cinto.
  d.parte('M 140 380 L 266 384 L 264 428 C 236 436, 168 434, 142 426 Z', C.calca, {
    sombras: [
      ['M 236 380 L 270 380 L 270 440 L 230 440 Z', C.calcaSombra],
      ['M 140 380 L 180 380 L 176 430 L 140 430 Z', C.calcaLuz],
    ],
  });

  // Braço de trás com a mão na cintura (cotovelo para fora, encostado nas costas de Lagartonho): desenhado antes do
  // tronco, que cobre o ombro e o pulso.
  d.tubo(
    'M 258 284 C 282 296, 300 312, 304 330 C 306 348, 290 364, 272 378',
    40,
    C.camisa,
    C.camisaSombra,
    [4, 3],
  );
  d.parte(
    'M 262 368 C 276 358, 298 362, 300 378 C 302 394, 288 404, 272 402 C 258 400, 252 380, 262 368 Z',
    C.luva,
    {
      sombras: [
        ['M 252 390 C 266 398, 284 400, 304 390 L 304 410 L 252 410 Z', C.luvaSombra],
        ['M 268 366 C 278 362, 288 362, 294 366 C 284 368, 276 372, 272 378 Z', '#f4e6c0'],
      ],
      traco: 4,
    },
  );
  d.linha('M 282 372 C 286 380, 286 388, 282 396', TINTA, 3);

  // Tronco: camisa laranja com duas faixas refletivas.
  const tronco =
    'M 152 266 C 126 296, 126 350, 140 388 L 266 392 C 282 352, 286 300, 270 266 C 244 248, 178 248, 152 266 Z';
  d.parte(tronco, C.camisa, {
    sombras: [
      ['M 240 250 C 262 280, 266 340, 252 400 L 300 400 L 300 250 Z', C.camisaSombra],
      ['M 130 280 C 146 262, 172 256, 190 258 C 168 280, 150 320, 146 392 L 120 392 Z', C.camisaLuz],
      ['M 110 298 L 300 302 L 300 316 L 110 312 Z', C.faixa],
      ['M 110 310 L 300 313 L 300 317 L 110 314 Z', C.faixaSombra],
      ['M 110 340 L 300 344 L 300 358 L 110 354 Z', C.faixa],
      ['M 110 352 L 300 355 L 300 359 L 110 356 Z', C.faixaSombra],
    ],
    brilho: [170, 290, 60, 50],
    volume: [120, 250, 170, 150],
  });
  d.linha('M 192 262 L 208 286 L 224 262', TINTA, 4);
  d.parte('M 138 378 L 268 382 L 268 398 L 138 394 Z', C.cinto, { traco: 4 });
  d.parte('M 164 378 L 188 379 L 188 397 L 164 396 Z', C.fivela, {
    sombras: [['M 170 383 L 182 383 L 182 392 L 170 392 Z', C.cinto]],
    traco: 3,
  });

  // Braço da frente erguido, punho fechado (luva de raspa): comemoração.
  d.tubo(
    'M 150 282 C 126 274, 110 260, 104 242 C 98 224, 92 204, 90 184',
    42,
    C.camisa,
    C.camisaSombra,
    [4, 2],
  );
  d.bruto('<g transform="translate(18 34)">');
  d.parte(
    'M 44 124 C 40 104, 50 86, 70 82 C 92 78, 108 90, 106 110 C 106 130, 94 144, 74 146 C 58 146, 48 138, 44 124 Z',
    C.luva,
    {
      sombras: [
        ['M 40 128 C 60 136, 88 136, 110 122 L 110 152 L 40 152 Z', C.luvaSombra],
        ['M 54 90 C 62 84, 76 84, 84 88 C 72 92, 62 98, 58 106 Z', '#f4e6c0'],
      ],
    },
  );
  // Dedos dobrados (nós no alto) e polegar atravessado na frente.
  d.linha('M 62 84 C 60 92, 60 100, 62 106', TINTA, 3);
  d.linha('M 78 82 C 76 90, 76 100, 78 106', TINTA, 3);
  d.linha('M 94 88 C 92 96, 92 104, 94 110', TINTA, 3);
  d.parte('M 48 112 C 56 104, 80 104, 92 114 C 92 124, 80 128, 66 126 C 54 126, 46 120, 48 112 Z', C.luva, {
    sombras: [['M 44 120 C 60 128, 80 130, 96 120 L 96 132 L 44 132 Z', C.luvaSombra]],
    traco: 3.5,
  });
  d.linha('M 52 132 C 60 136, 72 138, 84 136', C.luvaSombra, 3);
  d.bruto('</g>');

  // Cabeça (3/4 para a esquerda): orelha, rosto, cabelo, nariz, olhos, bigode e boca aberta. Assentada no meio dos
  // ombros, sem pescoço.
  d.bruto('<g transform="translate(28 4)">');
  d.parte('M 222 190 C 238 182, 248 198, 242 214 C 238 226, 226 228, 220 220 Z', C.pele, {
    sombras: [['M 226 198 C 234 198, 238 208, 232 218 L 224 216 Z', C.peleSombra]],
  });
  const rosto =
    'M 130 150 C 114 168, 108 200, 118 226 C 128 252, 162 266, 192 260 C 220 254, 232 230, 230 196 C 228 166, 214 148, 190 142 Z';
  d.parte(rosto, C.pele, {
    sombras: [
      [
        'M 196 140 C 222 160, 232 200, 222 236 C 214 254, 200 262, 186 264 L 250 264 L 250 140 Z',
        C.peleSombra,
      ],
      ['M 128 160 C 120 180, 118 200, 124 214 C 132 196, 140 180, 152 168 Z', C.peleLuz],
    ],
    brilho: [156, 176, 34, 30],
  });
  d.mancha(
    'M 204 150 C 222 158, 232 180, 232 200 C 224 192, 216 186, 208 186 C 214 176, 212 162, 204 150 Z',
    C.cabelo,
  );
  d.linha('M 222 172 C 226 196, 220 226, 196 254', C.jugular, 5);
  // Olhos castanhos, abertos e alegres; sobrancelhas erguidas.
  d.elipse(181, 180, 11, 14, '#ffffff', true);
  d.elipse(177, 182, 6.5, 8.5, C.iris);
  d.elipse(176, 183, 3.5, 4.5, TINTA);
  d.elipse(174, 178, 2.2, 2.2, '#ffffff');
  d.elipse(130, 182, 8, 12, '#ffffff', true);
  d.elipse(127, 184, 5, 7.5, C.iris);
  d.elipse(126, 185, 2.8, 4, TINTA);
  d.elipse(125, 180, 1.8, 1.8, '#ffffff');
  d.linha('M 165 158 C 175 150, 189 150, 197 156', C.cabelo, 6);
  d.linha('M 118 160 C 124 154, 132 154, 140 158', C.cabelo, 5);
  // Boca aberta num grito de comemoração.
  d.parte('M 126 226 C 132 256, 172 262, 186 230 C 168 240, 144 240, 126 226 Z', C.boca, {
    sombras: [
      ['M 126 226 C 146 236, 168 236, 186 230 L 186 238 C 168 244, 144 244, 126 234 Z', '#ffffff'],
      ['M 140 252 C 150 244, 168 244, 176 250 C 166 260, 148 260, 140 252 Z', C.lingua],
    ],
    traco: 4,
  });
  // Bigode cheio e, por cima dele, o nariz bem no meio (redondo, proporcional).
  d.parte(
    'M 106 218 C 116 206, 138 208, 150 216 C 162 206, 184 208, 190 222 C 182 234, 160 232, 150 224 C 138 234, 114 234, 106 218 Z',
    C.bigode,
    {
      sombras: [['M 112 214 C 124 208, 136 210, 146 216 C 134 214, 122 214, 112 220 Z', C.bigodeLuz]],
      traco: 4,
    },
  );
  d.parte(
    'M 150 195 C 137 193, 130 203, 133 213 C 136 224, 155 227, 164 217 C 170 210, 164 197, 150 195 Z',
    C.pele,
    {
      sombras: [
        ['M 126 208 C 136 220, 156 222, 172 210 L 172 228 L 126 228 Z', C.peleSombra],
        ['M 138 200 C 142 197, 147 196, 151 198 C 145 201, 141 205, 139 209 Z', C.peleLuz],
      ],
      traco: 4,
    },
  );

  // Capacete de segurança com aba total, nervuras e o emblema na frente.
  d.parte('M 112 158 C 108 106, 152 80, 196 84 C 238 88, 262 122, 256 162 Z', C.capacete, {
    sombras: [
      ['M 210 84 C 246 96, 262 130, 256 166 L 270 166 L 270 80 Z', C.capaceteSombra],
      ['M 186 84 C 220 92, 240 120, 240 166 L 256 166 L 256 80 Z', C.capaceteMeio],
    ],
    brilho: [160, 108, 40, 26],
  });
  d.linha('M 196 86 C 206 110, 210 136, 208 158', C.capaceteSombra, 5);
  d.linha('M 168 88 C 170 112, 170 136, 168 158', C.capaceteMeio, 4);
  d.parte(
    'M 82 168 C 88 150, 150 150, 200 152 C 246 154, 272 160, 266 172 C 254 182, 120 184, 82 168 Z',
    C.capaceteMeio,
    { sombras: [['M 82 170 C 120 182, 240 182, 268 170 L 268 190 L 82 190 Z', C.capaceteSombra]] },
  );
  emblemaEm(d, 150, 124, 42);
  d.bruto('</g>');
}

// ——————————————————————————————————————————————————————————— Lagartonho

type Ponto = readonly [number, number];
type Curva = readonly [Ponto, Ponto, Ponto, Ponto];

/** Ponto, normal unitária e largura na fração `t` (0–1) de uma sequência de curvas cúbicas, afinando de w0 a w1. */
function pontoDaCauda(
  curvas: readonly Curva[],
  w0: number,
  w1: number,
  t: number,
): [number, number, number, number, number] {
  const k = Math.min(curvas.length - 1, Math.floor(t * curvas.length));
  const u = t * curvas.length - k;
  const [p0, p1, p2, p3] = curvas[k]!;
  const a = (1 - u) ** 3;
  const b = 3 * (1 - u) ** 2 * u;
  const c = 3 * (1 - u) * u ** 2;
  const e = u ** 3;
  const x = a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0];
  const y = a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1];
  const dx =
    3 * (1 - u) ** 2 * (p1[0] - p0[0]) + 6 * (1 - u) * u * (p2[0] - p1[0]) + 3 * u ** 2 * (p3[0] - p2[0]);
  const dy =
    3 * (1 - u) ** 2 * (p1[1] - p0[1]) + 6 * (1 - u) * u * (p2[1] - p1[1]) + 3 * u ** 2 * (p3[1] - p2[1]);
  const l = Math.hypot(dx, dy) || 1;
  return [x, y, -dy / l, dx / l, w0 + (w1 - w0) * t];
}

/** Contorno de uma cauda que afina ao longo das curvas (polígono fino o bastante para parecer liso). */
function caudaAfinada(
  curvas: readonly Curva[],
  w0: number,
  w1: number,
  deslocamento: Ponto = [0, 0],
): string {
  const n = 24 * curvas.length;
  const lado1: string[] = [];
  const lado2: string[] = [];
  for (let i = 0; i <= n; i++) {
    const [x, y, nx, ny, w] = pontoDaCauda(curvas, w0, w1, Math.min(i / n, 0.9999));
    const f = (v: number) => v.toFixed(1);
    lado1.push(`${f(x + (nx * w) / 2 + deslocamento[0])} ${f(y + (ny * w) / 2 + deslocamento[1])}`);
    lado2.push(`${f(x - (nx * w) / 2 + deslocamento[0])} ${f(y - (ny * w) / 2 + deslocamento[1])}`);
  }
  return `M ${lado1.join(' L ')} L ${lado2.reverse().join(' L ')} Z`;
}

function lagartonho(d: Desenho): void {
  // Cauda erguida: sai de trás do quadril, sobe pela direita e enrola a ponta no alto, sem tocar o chão.
  const curvas: Curva[] = [
    [
      [440, 432],
      [522, 448],
      [592, 420],
      [592, 350],
    ],
    [
      [592, 350],
      [592, 296],
      [566, 264],
      [540, 272],
    ],
    [
      [540, 272],
      [524, 278],
      [526, 300],
      [542, 300],
    ],
  ];
  d.parte(caudaAfinada(curvas, 46, 7), C.teiuSombra, {
    sombras: [[caudaAfinada(curvas, 46, 7, [-5, -6]), C.teiu]],
  });
  for (const t of [0.18, 0.32, 0.46, 0.6, 0.74]) {
    const [x, y, nx, ny, w] = pontoDaCauda(curvas, 46, 7, t);
    for (const k of [-0.28, 0, 0.28]) d.elipse(x + nx * w * k - 2, y + ny * w * k - 3, 3.2, 2.6, C.teiuFaixa);
  }

  // Pernas fortes, dobradas, e pés de dedos longos com garras.
  d.tubo('M 360 456 L 364 500', 40, C.teiu, C.teiuSombra, [6, 0]);
  d.tubo('M 462 456 L 458 500', 42, C.teiu, C.teiuSombra, [6, 0]);
  d.parte(
    'M 328 390 C 312 428, 324 470, 350 482 L 376 482 C 390 462, 398 440, 402 416 L 420 416 ' +
      'C 426 440, 436 462, 448 482 L 476 482 C 500 468, 504 428, 488 390 Z',
    C.teiu,
    {
      sombras: [
        ['M 300 380 C 318 420, 330 460, 352 490 L 300 490 Z', C.teiuSombra],
        ['M 404 400 C 400 440, 410 470, 440 490 L 404 490 Z', C.teiuSombra],
        ['M 452 400 C 470 420, 478 440, 474 470 C 486 440, 484 414, 470 398 Z', C.teiuLuz],
      ],
      brilho: [460, 420, 30, 30],
    },
  );
  for (const [x, y] of [
    [344, 430],
    [352, 462],
    [466, 426],
    [462, 458],
  ] as const)
    for (let k = -1; k <= 1; k++) d.elipse(x + k * 10, y + Math.abs(k) * 3, 3, 2.4, C.teiuFaixa);
  const pe = (x: number) => {
    d.parte(
      `M ${x - 22} 494 C ${x - 10} 486, ${x + 20} 488, ${x + 34} 498 L ${x + 52} 506 C ${x + 58} 512, ${x + 52} 518, ${x + 44} 514 ` +
        `L ${x + 30} 512 L ${x + 40} 520 C ${x + 44} 526, ${x + 38} 530, ${x + 30} 526 L ${x + 12} 520 L ${x - 24} 520 C ${x - 34} 516, ${x - 32} 500, ${x - 22} 494 Z`,
      C.teiu,
      { sombras: [[`M ${x - 40} 512 L ${x + 60} 510 L ${x + 60} 534 L ${x - 40} 534 Z`, C.teiuSombra]] },
    );
    d.linha(`M ${x + 52} 507 L ${x + 62} 506`, C.teiuFaixa, 4);
    d.linha(`M ${x + 42} 521 L ${x + 50} 524`, C.teiuFaixa, 4);
  };
  pe(362);
  pe(456);

  // Tronco: barriga clara com escamas, colete laranja com faixa refletiva.
  const tronco =
    'M 318 262 C 298 310, 302 372, 332 410 L 470 412 C 494 370, 494 302, 470 256 C 440 234, 350 234, 318 262 Z';
  d.parte(tronco, C.teiu, {
    sombras: [
      ['M 290 240 L 500 240 L 500 398 L 290 398 Z', C.camisa],
      ['M 290 240 L 330 240 C 316 280, 314 330, 326 398 L 290 398 Z', C.camisaSombra],
      ['M 470 240 L 500 240 L 500 398 L 484 398 C 490 340, 486 280, 470 240 Z', C.camisaLuz],
      ['M 290 352 L 500 352 L 500 366 L 290 366 Z', C.faixa],
      ['M 290 363 L 500 363 L 500 366 L 290 366 Z', C.faixaSombra],
      ['M 400 240 L 404 240 L 404 398 L 400 398 Z', C.camisaSombra],
      ['M 290 392 L 500 392 L 500 420 L 290 420 Z', C.teiu],
    ],
    brilho: [450, 290, 50, 50],
  });

  // Braços cruzados sobre o peito, grossos, com bíceps saltados e garras claras à mostra.
  d.tubo(
    'M 334 266 C 314 296, 318 322, 340 332 C 366 342, 402 336, 432 318',
    52,
    C.teiu,
    C.teiuSombra,
    [2, 6],
  );
  d.tubo(
    'M 468 262 C 492 290, 494 320, 474 334 C 446 348, 400 338, 370 316',
    54,
    C.teiu,
    C.teiuSombra,
    [2, 6],
  );
  // Bíceps: brilho curvo em cima de cada braço.
  d.linha('M 322 290 C 326 278, 334 270, 342 268', C.teiuLuz, 6);
  d.linha('M 470 276 C 480 284, 486 296, 486 308', C.teiuLuz, 6);
  for (const [x, y] of [
    [332, 304],
    [480, 306],
    [424, 340],
    [448, 340],
  ] as const)
    d.elipse(x, y, 3.2, 2.6, C.teiuFaixa);
  // Mão de cima: dedos sobre o outro braço, garras pontudas.
  d.parte(
    'M 350 298 C 358 288, 384 292, 388 308 C 390 324, 374 332, 360 328 C 346 324, 342 308, 350 298 Z',
    C.teiu,
    {
      sombras: [['M 342 316 C 356 326, 374 328, 392 320 L 392 336 L 342 336 Z', C.teiuSombra]],
    },
  );
  for (const y of [300, 311, 322])
    d.parte(`M 350 ${y - 3} L 334 ${y - 1} L 350 ${y + 4} Z`, C.teiuFaixa, { traco: 2.5 });

  // Crista de escamas salientes descendo pela nuca e pelas costas.
  for (const [x, y, a] of [
    [352, 206, -70],
    [344, 226, -80],
    [338, 246, -90],
    [334, 268, -100],
  ] as const)
    d.bruto(`<g transform="rotate(${a} ${x} ${y})">`)
      .parte(`M ${x - 9} ${y} L ${x} ${y - 14} L ${x + 9} ${y} Z`, C.teiuSombra, { traco: 3.5 })
      .bruto('</g>');

  // Cabeça erguida (queixo para cima, ar de quem manda): tudo gira em volta do pescoço.
  d.bruto('<g transform="rotate(-7 410 250)">');
  // Pescoço e papo amarelo.
  d.parte('M 360 214 C 380 248, 440 254, 470 230 L 468 262 C 440 272, 370 272, 348 256 Z', C.papo, {
    sombras: [['M 340 248 C 380 268, 440 268, 476 252 L 476 280 L 340 280 Z', C.papoSombra]],
  });
  // Dobras do papo.
  d.linha('M 380 252 C 400 260, 430 260, 452 250', C.papoSombra, 3);

  // Cabeça alongada para a direita, com focinho afilado e mandíbula forte.
  const cabeca =
    'M 352 186 C 350 150, 386 124, 432 124 C 470 124, 500 144, 526 172 C 540 186, 538 204, 522 210 ' +
    'C 494 218, 456 228, 424 236 C 392 244, 356 226, 352 186 Z';
  d.parte(cabeca, C.teiu, {
    sombras: [
      ['M 352 196 C 380 230, 440 232, 530 204 L 540 240 L 340 240 Z', C.teiuSombra],
      ['M 392 132 C 420 124, 466 130, 492 150 C 460 140, 420 138, 396 146 Z', C.teiuLuz],
    ],
    brilho: [440, 150, 50, 26],
  });
  // Músculo da mandíbula.
  d.linha('M 404 222 C 396 210, 396 196, 404 186', C.teiuSombra, 4);
  // Pintas claras da cabeça (padrão de teiú).
  for (const [x, y, r] of [
    [404, 150, 4],
    [424, 142, 3.5],
    [384, 168, 4],
    [372, 192, 3.5],
    [384, 212, 3],
    [496, 168, 2.6],
  ] as const)
    d.elipse(x, y, r, r * 0.8, C.teiuFaixa);
  // Olho estreito, pupila em fenda e sobrancelha pesada que desce para o focinho: durão, sem ser feroz.
  d.parte('M 434 172 C 442 162, 462 160, 474 170 C 464 178, 444 180, 434 172 Z', C.olhoTeiu, { traco: 4 });
  d.elipse(457, 170, 2.4, 6, TINTA);
  d.elipse(462, 167, 1.5, 1.5, '#ffffff');
  d.parte('M 426 170 C 434 156, 462 154, 478 170 L 476 166 C 462 162, 446 162, 432 172 Z', C.teiuSombra, {
    traco: 3.5,
  });
  d.parte('M 418 152 C 440 138, 468 144, 490 168 L 484 174 C 462 160, 440 156, 422 162 Z', C.teiuSombra, {
    sombras: [['M 418 150 C 440 136, 468 142, 490 166 L 490 158 C 468 138, 440 132, 418 146 Z', C.teiuLuz]],
    traco: 4,
  });
  // Narina, sorriso de canto com uma presa à mostra e língua bífida para fora.
  d.elipse(514, 182, 3.5, 2.5, TINTA);
  d.parte('M 492 214 L 497 226 L 503 212 Z', '#fffaf0', { traco: 2.5 });
  d.linha('M 522 208 C 500 214, 474 216, 452 214 C 442 212, 438 204, 442 194', TINTA, 4.5);
  d.linha('M 442 194 L 436 189', TINTA, 3);
  d.tubo('M 526 206 C 542 202, 550 214, 566 208 C 574 205, 578 198, 584 190', 6, C.linguaTeiu);
  d.tubo('M 570 206 C 578 210, 584 218, 592 222', 5, C.linguaTeiu);

  // Capacete pequeno, inclinado com estilo.
  d.parte('M 384 136 C 380 102, 414 84, 446 88 C 470 92, 482 110, 480 130 Z', C.capaceteTeiu, {
    sombras: [['M 452 88 C 474 98, 484 116, 480 134 L 496 134 L 496 84 Z', C.capaceteTeiuSombra]],
  });
  d.linha('M 432 90 C 438 106, 440 120, 438 132', C.capaceteTeiuSombra, 4);
  d.parte('M 370 140 C 396 126, 456 124, 494 134 C 488 146, 394 150, 370 140 Z', C.capaceteTeiuSombra, {
    sombras: [['M 370 140 C 420 148, 470 146, 494 136 L 494 152 L 370 152 Z', '#8e96aa']],
  });
  d.linha('M 400 116 L 470 112', C.camisa, 6);
  d.bruto('</g>');
}

/**
 * SVG completo da ilustração (sem fundo: a tela põe o fundo). Lagartonho é desenhado primeiro para que o cotovelo
 * de Romário encoste nas costas dele.
 */
export function ilustracaoAbertura(): string {
  const d = new Desenho();
  d.elipse(300, 528, 270, 20, TINTA, false, 0.28);
  // Costas com costas: Lagartonho se inclina para a esquerda e Romário para a direita; as costas se sobrepõem.
  d.bruto('<g transform="translate(-26 0) rotate(-3 420 520)">');
  lagartonho(d);
  d.bruto('</g><g transform="rotate(3 200 520)">');
  romario(d);
  // Traços de comemoração em volta do punho erguido.
  for (const t of ['M 52 104 L 40 92', 'M 78 90 L 76 74', 'M 110 98 L 120 84', 'M 42 134 L 26 132'])
    d.linha(t, '#ffffff', 5);
  d.bruto('</g>');
  return d.svg(LARGURA_ILUSTRACAO, ALTURA_ILUSTRACAO, ORIGEM);
}
