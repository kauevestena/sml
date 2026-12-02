/**
 * Utilitários de pixel art em memória (sem DOM): imagens RGBA, matrizes de caracteres → pixels, contorno
 * automático, composição e espelhamento. A conversão para canvas/textura fica em `texturas.ts`.
 */

export interface Imagem {
  readonly largura: number;
  readonly altura: number;
  /** RGBA, 4 bytes por pixel, linha a linha. */
  readonly dados: Uint8ClampedArray<ArrayBuffer>;
}

export type Cor = number; // 0xRRGGBB
export type Paleta = Readonly<Record<string, Cor>>;

export function criarImagem(largura: number, altura: number): Imagem {
  return { largura, altura, dados: new Uint8ClampedArray(largura * altura * 4) };
}

export function pintar(img: Imagem, x: number, y: number, cor: Cor, alfa = 255): void {
  if (x < 0 || y < 0 || x >= img.largura || y >= img.altura) return;
  const i = (y * img.largura + x) * 4;
  img.dados[i] = (cor >> 16) & 0xff;
  img.dados[i + 1] = (cor >> 8) & 0xff;
  img.dados[i + 2] = cor & 0xff;
  img.dados[i + 3] = alfa;
}

export function retangulo(img: Imagem, x: number, y: number, w: number, h: number, cor: Cor): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) pintar(img, i, j, cor);
}

export function opaco(img: Imagem, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= img.largura || y >= img.altura) return false;
  return img.dados[(y * img.largura + x) * 4 + 3]! > 0;
}

export function corEm(img: Imagem, x: number, y: number): Cor | null {
  if (!opaco(img, x, y)) return null;
  const i = (y * img.largura + x) * 4;
  return (img.dados[i]! << 16) | (img.dados[i + 1]! << 8) | img.dados[i + 2]!;
}

/** Converte linhas de caracteres em pixels; caracteres fora da paleta (ex.: '.') são transparentes. */
export function deMatriz(linhas: readonly string[], paleta: Paleta): Imagem {
  const largura = Math.max(...linhas.map((l) => l.length));
  const img = criarImagem(largura, linhas.length);
  linhas.forEach((linha, y) => {
    for (let x = 0; x < linha.length; x++) {
      const cor = paleta[linha[x]!];
      if (cor !== undefined) pintar(img, x, y, cor);
    }
  });
  return img;
}

/** Copia os pixels opacos de `origem` sobre `destino` na posição (x, y). */
export function colar(destino: Imagem, origem: Imagem, x: number, y: number): void {
  x = Math.round(x);
  y = Math.round(y);
  for (let j = 0; j < origem.altura; j++) {
    for (let i = 0; i < origem.largura; i++) {
      const k = (j * origem.largura + i) * 4;
      const a = origem.dados[k + 3]!;
      if (a === 0) continue;
      const dx = x + i;
      const dy = y + j;
      if (dx < 0 || dy < 0 || dx >= destino.largura || dy >= destino.altura) continue;
      const d = (dy * destino.largura + dx) * 4;
      destino.dados[d] = origem.dados[k]!;
      destino.dados[d + 1] = origem.dados[k + 1]!;
      destino.dados[d + 2] = origem.dados[k + 2]!;
      destino.dados[d + 3] = a;
    }
  }
}

/**
 * Contorno de 1 px em volta da silhueta (vizinhança 4), no estilo dos sprites de 16 bits.
 * Devolve uma imagem 2 px maior em cada eixo (o conteúdo é deslocado 1 px para a direita e para baixo).
 */
export function contornar(img: Imagem, cor: Cor): Imagem {
  const saida = criarImagem(img.largura + 2, img.altura + 2);
  colar(saida, img, 1, 1);
  for (let y = 0; y < saida.altura; y++) {
    for (let x = 0; x < saida.largura; x++) {
      if (opaco(saida, x, y)) continue;
      const ox = x - 1;
      const oy = y - 1;
      if (
        opaco(img, ox - 1, oy) ||
        opaco(img, ox + 1, oy) ||
        opaco(img, ox, oy - 1) ||
        opaco(img, ox, oy + 1)
      )
        pintar(saida, x, y, cor);
    }
  }
  return saida;
}

export function espelharH(img: Imagem): Imagem {
  const saida = criarImagem(img.largura, img.altura);
  for (let y = 0; y < img.altura; y++) {
    for (let x = 0; x < img.largura; x++) {
      const k = (y * img.largura + x) * 4;
      const d = (y * img.largura + (img.largura - 1 - x)) * 4;
      for (let c = 0; c < 4; c++) saida.dados[d + c] = img.dados[k + c]!;
    }
  }
  return saida;
}

/** Mistura linear entre duas cores (t = 0 → a, t = 1 → b). */
export function misturar(a: Cor, b: Cor, t: number): Cor {
  const canal = (s: number) => Math.round(((a >> s) & 0xff) * (1 - t) + ((b >> s) & 0xff) * t);
  return (canal(16) << 16) | (canal(8) << 8) | canal(0);
}

/** Matriz de Bayer 4×4 para pontilhado ordenado (degradês em faixas, como nos consoles de 16 bits). */
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function pontilhado(x: number, y: number, t: number): boolean {
  return t * 16 > BAYER4[(y & 3) * 4 + (x & 3)]! + 0.5;
}

/** Hash inteiro determinístico de (x, y, semente) em [0, 1). */
export function ruido(x: number, y: number, semente = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(semente | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Escurece todas as cores (mistura com `cor` na proporção `t`), ex.: membros do lado de trás. */
export function sombrear(img: Imagem, cor: Cor, t: number): Imagem {
  const saida = criarImagem(img.largura, img.altura);
  for (let y = 0; y < img.altura; y++) {
    for (let x = 0; x < img.largura; x++) {
      const c = corEm(img, x, y);
      if (c !== null) pintar(saida, x, y, misturar(c, cor, t));
    }
  }
  return saida;
}

/** Como `colar`, mas dando a volta na horizontal (para camadas de fundo que se repetem). */
export function colarCiclico(destino: Imagem, origem: Imagem, x: number, y: number): void {
  const w = destino.largura;
  const xi = ((Math.round(x) % w) + w) % w;
  colar(destino, origem, xi, y);
  if (xi + origem.largura > w) colar(destino, origem, xi - w, y);
}

/** Contorno de 1 px nos pixels transparentes vizinhos (vizinhança 4), sem mudar o tamanho; `ciclico` dá a volta em x. */
export function contornarNoLugar(img: Imagem, cor: Cor, ciclico = false): Imagem {
  const saida = criarImagem(img.largura, img.altura);
  colar(saida, img, 0, 0);
  const w = img.largura;
  const viz = (x: number, y: number) => opaco(img, ciclico ? (x + w) % w : x, y);
  for (let y = 0; y < img.altura; y++) {
    for (let x = 0; x < w; x++) {
      if (opaco(img, x, y)) continue;
      if (viz(x - 1, y) || viz(x + 1, y) || viz(x, y - 1) || viz(x, y + 1)) pintar(saida, x, y, cor);
    }
  }
  return saida;
}
