/**
 * Registro das imagens geradas por código no TextureManager do Phaser (única parte da arte que toca o DOM).
 */
import type Phaser from 'phaser';
import { arbustos, ceu, chapadas, morros, nuvens } from './cenario.ts';
import {
  arvoreCerrado,
  decoracao,
  folhaBaliza,
  marcoRn,
  NOMES_DECORACOES,
  ALTURA_BALIZA,
  LARGURA_QUADRO_BALIZA,
  QUADROS_BANDEIRA,
  TONS_COPA,
  TONS_TRONCO,
} from './objetos.ts';
import { criarImagem, pintar, type Imagem } from './pixel.ts';
import { ALTURA_QUADRO, folhaRomario, LARGURA_QUADRO, NOMES_QUADROS } from './romario.ts';
import {
  ALTURA_LAGARTONHO,
  bastao,
  estacaoTotal,
  fitaZebrada,
  folhaLagartonho,
  LARGURA_LAGARTONHO,
  mira,
  miraRecolhida,
  nivelTripe,
  QUADROS_LAGARTONHO,
  piquete,
} from './topografia.ts';
import {
  casaMarimbondos,
  EPIS_COMPLEMENTARES,
  folhaBoitata,
  folhaCaixa,
  folhaMarimbondos,
  folhaMula,
  folhaPernilongos,
  folhaQueroQuero,
  folhaSaci,
  folhaTatuBola,
  formigueiro,
  iconeEpi,
  LARGURA_BOITATA,
  LARGURA_CAIXA,
  LARGURA_INSETOS,
  LARGURA_MULA,
  LARGURA_QUERO,
  LARGURA_SACI,
  LARGURA_TATU,
  QUADROS_BOITATA,
  QUADROS_CAIXA,
  QUADROS_INSETOS,
  QUADROS_MULA,
  QUADROS_QUERO,
  QUADROS_SACI,
  QUADROS_TATU,
} from './inimigos.ts';

export const ARVORES = 3;
export const QUADROS_POEIRA = 4;

export function paraCanvas(img: Imagem): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = img.largura;
  canvas.height = img.altura;
  canvas.getContext('2d')!.putImageData(new ImageData(img.dados, img.largura, img.altura), 0, 0);
  return canvas;
}

/** Troca o conteúdo de uma textura (ex.: a faixa válida, redesenhada a cada ponto de mudança). */
export function substituir(cena: Phaser.Scene, chave: string, img: Imagem): void {
  if (cena.textures.exists(chave)) cena.textures.remove(chave);
  cena.textures.addCanvas(chave, paraCanvas(img));
}

/** Registra a imagem como textura (se ainda não existir) com quadros opcionais em grade horizontal. */
export function registrar(
  cena: Phaser.Scene,
  chave: string,
  img: Imagem | (() => Imagem),
  quadros?: { nomes: readonly string[]; largura: number },
): void {
  if (cena.textures.exists(chave)) return;
  const imagem = typeof img === 'function' ? img() : img;
  const textura = cena.textures.addCanvas(chave, paraCanvas(imagem));
  quadros?.nomes.forEach((nome, i) =>
    textura?.add(nome, 0, i * quadros.largura, 0, quadros.largura, imagem.altura),
  );
}

/** Nuvenzinha de poeira em 4 quadros (8×8), para pulos, aterrissagens e derrapagens. */
function folhaPoeira(): Imagem {
  const img = criarImagem(8 * QUADROS_POEIRA, 8);
  const raios = [3.5, 3, 2.2, 1.3];
  raios.forEach((r, q) => {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const d = Math.hypot(x + 0.5 - 4, y + 0.5 - 4.5);
        if (d < r) pintar(img, q * 8 + x, y, d < r - 1.2 && y < 4 ? 0xfff4e0 : 0xe2c8a4);
      }
    }
  });
  return img;
}

const numeros = (n: number) => Array.from({ length: n }, (_, i) => String(i));

export function gerarTexturas(cena: Phaser.Scene): void {
  registrar(cena, 'romario', folhaRomario, { nomes: NOMES_QUADROS, largura: LARGURA_QUADRO });
  registrar(cena, 'marco-rn', marcoRn);
  registrar(cena, 'baliza', folhaBaliza, {
    nomes: numeros(QUADROS_BANDEIRA),
    largura: LARGURA_QUADRO_BALIZA,
  });
  registrar(cena, 'poeira', folhaPoeira, { nomes: numeros(QUADROS_POEIRA), largura: 8 });
  for (const nome of NOMES_DECORACOES) registrar(cena, `deco-${nome}`, () => decoracao(nome));
  for (let i = 0; i < ARVORES; i++)
    registrar(cena, `arvore-${i}`, () => arvoreCerrado(i + 1, TONS_COPA, TONS_TRONCO));
  registrar(cena, 'mira', mira);
  registrar(cena, 'mira-aljava', miraRecolhida);
  registrar(cena, 'nivel', nivelTripe);
  registrar(cena, 'bastao', bastao);
  registrar(cena, 'estacao', estacaoTotal);
  registrar(cena, 'fita', fitaZebrada);
  registrar(cena, 'piquete', piquete);
  registrar(cena, 'lagartonho', folhaLagartonho, { nomes: QUADROS_LAGARTONHO, largura: LARGURA_LAGARTONHO });
  registrar(cena, 'tatu-bola', folhaTatuBola, { nomes: QUADROS_TATU, largura: LARGURA_TATU });
  registrar(cena, 'quero-quero', folhaQueroQuero, { nomes: QUADROS_QUERO, largura: LARGURA_QUERO });
  registrar(cena, 'formigueiro', formigueiro);
  registrar(cena, 'pernilongos', folhaPernilongos, { nomes: QUADROS_INSETOS, largura: LARGURA_INSETOS });
  registrar(cena, 'casa-marimbondos', casaMarimbondos);
  registrar(cena, 'marimbondos', folhaMarimbondos, { nomes: QUADROS_INSETOS, largura: LARGURA_INSETOS });
  registrar(cena, 'saci', folhaSaci, { nomes: QUADROS_SACI, largura: LARGURA_SACI });
  registrar(cena, 'boitata', folhaBoitata, { nomes: QUADROS_BOITATA, largura: LARGURA_BOITATA });
  registrar(cena, 'mula-sem-cabeca', folhaMula, { nomes: QUADROS_MULA, largura: LARGURA_MULA });
  registrar(cena, 'caixa-epi', folhaCaixa, { nomes: QUADROS_CAIXA, largura: LARGURA_CAIXA });
  for (const epi of EPIS_COMPLEMENTARES) registrar(cena, `epi-${epi}`, () => iconeEpi(epi));
  registrar(cena, 'ceu', () => ceu(216));
  registrar(cena, 'nuvens', () => nuvens());
  registrar(cena, 'chapadas', () => chapadas(260));
  registrar(cena, 'morros', () => morros(2, 260));
  registrar(cena, 'arbustos', () => arbustos(3, 200));

  const anims = cena.anims;
  if (!anims.exists('baliza-tremular'))
    anims.create({
      key: 'baliza-tremular',
      frames: numeros(QUADROS_BANDEIRA).map((frame) => ({ key: 'baliza', frame })),
      frameRate: 8,
      repeat: -1,
    });
  if (!anims.exists('lagartonho-correr'))
    anims.create({
      key: 'lagartonho-correr',
      frames: [
        { key: 'lagartonho', frame: 'correr1' },
        { key: 'lagartonho', frame: 'correr2' },
      ],
      frameRate: 12,
      repeat: -1,
    });
  if (!anims.exists('poeira'))
    anims.create({
      key: 'poeira',
      frames: numeros(QUADROS_POEIRA).map((frame) => ({ key: 'poeira', frame })),
      frameRate: 14,
    });
  for (const [key, tex, quadros, frameRate] of [
    ['tatu-andar', 'tatu-bola', ['andar1', 'andar2'], 8],
    ['tatu-rolar', 'tatu-bola', ['bola1', 'bola2'], 16],
    ['quero-voar', 'quero-quero', ['voo1', 'voo2'], 10],
    ['pernilongos-voar', 'pernilongos', ['0', '1'], 10],
    ['marimbondos-voar', 'marimbondos', ['0', '1'], 14],
    ['saci-girar', 'saci', ['0', '1', '2'], 12],
    ['boitata-ondular', 'boitata', ['0', '1'], 8],
    ['mula-galopar', 'mula-sem-cabeca', ['0', '1'], 12],
  ] as const) {
    if (!anims.exists(key))
      anims.create({
        key,
        frames: quadros.map((frame) => ({ key: tex, frame })),
        frameRate,
        repeat: -1,
      });
  }
}

export { ALTURA_BALIZA, ALTURA_LAGARTONHO, ALTURA_QUADRO };
