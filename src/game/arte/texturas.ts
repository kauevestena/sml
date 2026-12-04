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
import {
  ALTURA_SACI,
  casaMarimbondos,
  folhaBoitata,
  folhaCaixa,
  folhaCaixaDisputa,
  folhaMarimbondos,
  folhaMula,
  folhaPernilongos,
  folhaQueroQuero,
  folhaSaci,
  folhaTatu,
  formigueiro,
  LARGURA_BOITATA,
  LARGURA_CAIXA,
  LARGURA_MULA,
  LARGURA_NUVEM,
  LARGURA_QUERO,
  LARGURA_SACI,
  LARGURA_TATU,
  nevoaRepelente,
  QUADROS_BOITATA,
  QUADROS_CAIXA,
  QUADROS_MULA,
  QUADROS_QUERO,
  QUADROS_TATU,
  trilhaFormigas,
} from './criaturas.ts';
import { iconeEpi, TODOS_EPIS } from './epis.ts';
import { idAresta, type Mapa } from '../../domain/mapa/grafo.ts';
import { caminhoDaAresta } from '../../domain/mapa/movimento.ts';
import {
  aguaMapa,
  folhaNos,
  folhaRomarioMapa,
  fumacaMapa,
  fundoMapa,
  LADO_NO,
  LARGURA_ROMARIO_MAPA,
  QUADROS_AGUA,
  QUADROS_NOS,
  QUADROS_ROMARIO_MAPA,
  sombraMapa,
  VARIANTES_NO,
} from './mapa.ts';
import { criarImagem, pintar, type Imagem } from './pixel.ts';
import { ALTURA_QUADRO, ESTILO_LUIZAO, folhaRomario, LARGURA_QUADRO, NOMES_QUADROS } from './romario.ts';
import {
  bastao,
  estacaoTotal,
  fitaZebrada,
  ESTILO_TEIUZITO,
  folhaLagartonho,
  LARGURA_LAGARTONHO,
  mira,
  miraRecolhida,
  nivelTripe,
  QUADROS_LAGARTONHO,
  piquete,
} from './topografia.ts';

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
  registrar(cena, 'romario', () => folhaRomario(), { nomes: NOMES_QUADROS, largura: LARGURA_QUADRO });
  // Romário com EPIs complementares visíveis (spec 005): p = perneira, l = luvas.
  for (const [sufixo, eq] of [
    ['p', { perneira: true, luvas: false }],
    ['l', { perneira: false, luvas: true }],
    ['pl', { perneira: true, luvas: true }],
  ] as const)
    registrar(cena, `romario-${sufixo}`, () => folhaRomario(eq), {
      nomes: NOMES_QUADROS,
      largura: LARGURA_QUADRO,
    });
  // Luizão (spec 008 US5), o segundo jogador da disputa: mesmas poses e EPIs complementares de Romário.
  for (const [sufixo, eq] of [
    ['', { perneira: false, luvas: false }],
    ['-p', { perneira: true, luvas: false }],
    ['-l', { perneira: false, luvas: true }],
    ['-pl', { perneira: true, luvas: true }],
  ] as const)
    registrar(cena, `luizao${sufixo}`, () => folhaRomario(eq, ESTILO_LUIZAO), {
      nomes: NOMES_QUADROS,
      largura: LARGURA_QUADRO,
    });
  // Bestiário do Mundo 1 e caixas de equipamento (spec 005).
  registrar(cena, 'tatu', folhaTatu, { nomes: QUADROS_TATU, largura: LARGURA_TATU });
  registrar(cena, 'queroquero', folhaQueroQuero, { nomes: QUADROS_QUERO, largura: LARGURA_QUERO });
  registrar(cena, 'formigueiro', formigueiro);
  registrar(cena, 'trilha-formigas', trilhaFormigas);
  registrar(cena, 'pernilongos', folhaPernilongos, { nomes: ['0', '1'], largura: LARGURA_NUVEM });
  registrar(cena, 'marimbondos', folhaMarimbondos, { nomes: ['0', '1'], largura: LARGURA_NUVEM });
  registrar(cena, 'casa-marimbondos', casaMarimbondos);
  registrar(cena, 'saci', folhaSaci, { nomes: ['0', '1', '2'], largura: LARGURA_SACI });
  registrar(cena, 'boitata', folhaBoitata, { nomes: QUADROS_BOITATA, largura: LARGURA_BOITATA });
  registrar(cena, 'mula', folhaMula, { nomes: QUADROS_MULA, largura: LARGURA_MULA });
  registrar(cena, 'caixa', folhaCaixa, { nomes: QUADROS_CAIXA, largura: LARGURA_CAIXA });
  registrar(cena, 'caixa-disputa', folhaCaixaDisputa, { nomes: QUADROS_CAIXA, largura: LARGURA_CAIXA });
  registrar(cena, 'nevoa', nevoaRepelente);
  for (const epi of TODOS_EPIS) registrar(cena, `epi-${epi}`, () => iconeEpi(epi));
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
  registrar(cena, 'lagartonho', () => folhaLagartonho(), {
    nomes: QUADROS_LAGARTONHO,
    largura: LARGURA_LAGARTONHO,
  });
  registrar(cena, 'teiuzito', () => folhaLagartonho(ESTILO_TEIUZITO), {
    nomes: QUADROS_LAGARTONHO,
    largura: LARGURA_LAGARTONHO,
  });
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
  if (!anims.exists('teiuzito-correr'))
    anims.create({
      key: 'teiuzito-correr',
      frames: [
        { key: 'teiuzito', frame: 'correr1' },
        { key: 'teiuzito', frame: 'correr2' },
      ],
      frameRate: 12,
      repeat: -1,
    });
  const anim = (key: string, textura: string, quadros: readonly string[], frameRate: number) => {
    if (!anims.exists(key))
      anims.create({ key, frames: quadros.map((frame) => ({ key: textura, frame })), frameRate, repeat: -1 });
  };
  anim('tatu-andar', 'tatu', ['andar1', 'andar2'], 6);
  anim('queroquero-voar', 'queroquero', ['voo1', 'voo2'], 10);
  anim('pernilongos-zumbir', 'pernilongos', ['0', '1'], 12);
  anim('marimbondos-zumbir', 'marimbondos', ['0', '1'], 12);
  anim('saci-girar', 'saci', ['0', '1', '2'], 14);
  anim('boitata-ondular', 'boitata', ['0', '1'], 8);
  anim('mula-galopar', 'mula', ['0', '1'], 12);
  if (!anims.exists('poeira'))
    anims.create({
      key: 'poeira',
      frames: numeros(QUADROS_POEIRA).map((frame) => ({ key: 'poeira', frame })),
      frameRate: 14,
    });
}

/** Chave da textura dos marcos de cada variante (spec 008 US6); os quadros são os estados (`QUADROS_NOS`). */
export const texturaDosNos = (variante: (typeof VARIANTES_NO)[number]): string =>
  variante === 'comum' ? 'mapa-nos' : `mapa-nos-${variante}`;

export const texturaDaAgua = (k: number): string => `mapa-agua-${k}`;

/**
 * Texturas do mapa-múndi (spec 006; visual da spec 008 US6). O fundo deixa livres os nós e as estradas, que só se
 * conhecem depois de ler `mapa.json`.
 */
export function registrarArteMapa(cena: Phaser.Scene, mapa: Mapa): void {
  const caminhos = mapa.arestas.map((a) => caminhoDaAresta(mapa, idAresta(a.de, a.para)));
  registrar(cena, 'mapa-fundo', () => fundoMapa(mapa.nos, caminhos));
  for (let k = 0; k < QUADROS_AGUA; k++) registrar(cena, texturaDaAgua(k), () => aguaMapa(k));
  for (const v of VARIANTES_NO)
    registrar(cena, texturaDosNos(v), () => folhaNos(v), { nomes: QUADROS_NOS, largura: LADO_NO });
  registrar(cena, 'mapa-romario', folhaRomarioMapa, {
    nomes: QUADROS_ROMARIO_MAPA,
    largura: LARGURA_ROMARIO_MAPA,
  });
  registrar(cena, 'mapa-sombra', sombraMapa);
  registrar(cena, 'mapa-fumaca', fumacaMapa);
  const animar = (key: string, frames: readonly string[], frameRate: number) => {
    if (!cena.anims.exists(key))
      cena.anims.create({
        key,
        frames: frames.map((frame) => ({ key: 'mapa-romario', frame })),
        frameRate,
        repeat: -1,
      });
  };
  for (const dir of ['baixo', 'cima', 'lado'] as const)
    animar(`mapa-romario-${dir}`, [`${dir}0`, `${dir}1`], 8);
  // Parado, Romário marca passo devagar, de frente para o jogador.
  animar('mapa-romario-parado', ['baixo0', 'baixo1'], 2.5);
}

export { ALTURA_BALIZA, ALTURA_QUADRO, ALTURA_SACI };
