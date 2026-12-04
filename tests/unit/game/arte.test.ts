import {
  ALTURA_LAGARTONHO,
  folhaLagartonho,
  LARGURA_LAGARTONHO,
  piquete,
  QUADROS_LAGARTONHO,
} from '../../../src/game/arte/topografia.ts';
import {
  folhaBoitata,
  folhaCaixa,
  folhaCaixaDisputa,
  folhaMula,
  LARGURA_BOITATA,
  LARGURA_CAIXA,
  LARGURA_MULA,
  QUADROS_BOITATA,
  QUADROS_CAIXA,
  QUADROS_MULA,
} from '../../../src/game/arte/criaturas.ts';
import {
  aguaMapa,
  ALTURA_MAPA,
  ALTURA_ROMARIO_MAPA,
  COR_ESTRADA,
  folhaNos,
  folhaRomarioMapa,
  fumacaMapa,
  fundoMapa,
  LADO_NO,
  LARGURA_MAPA,
  LARGURA_ROMARIO_MAPA,
  pintarEstradas,
  QUADROS_AGUA,
  QUADROS_NOS,
  QUADROS_ROMARIO_MAPA,
  sombraMapa,
  sulChapada,
  TERRENO,
  terrenoEm,
  VARIANTES_NO,
  xDoRio,
} from '../../../src/game/arte/mapa.ts';
import arquivoMapa from '../../../public/data/mapa.json' with { type: 'json' };
import { carregarMapa, idAresta } from '../../../src/domain/mapa/grafo.ts';
import { caminhoDaAresta } from '../../../src/domain/mapa/movimento.ts';
import { iconeEpi, retratoCriatura, TODOS_EPIS } from '../../../src/game/arte/epis.ts';
import { TIPOS_CRIATURA } from '../../../src/domain/inimigos/parametros.ts';
import { describe, expect, it } from 'vitest';
import { arbustos, ceu, chapadas, LARGURA_CENARIO, morros, nuvens } from '../../../src/game/arte/cenario.ts';
import {
  decoracao,
  emblema,
  folhaBaliza,
  LARGURA_QUADRO_BALIZA,
  marcoRn,
  NOMES_DECORACOES,
  pintarAndaime,
  pintarBlocoConcreto,
  QUADROS_BANDEIRA,
  temConteudo,
} from '../../../src/game/arte/objetos.ts';
import {
  colarCiclico,
  contornar,
  corEm,
  criarImagem,
  deMatriz,
  misturar,
  opaco,
  pintar,
  type Imagem,
} from '../../../src/game/arte/pixel.ts';
import {
  ALTURA_QUADRO,
  CONTORNO,
  folhaRomario,
  LARGURA_QUADRO,
  montarQuadro,
  NOMES_QUADROS,
} from '../../../src/game/arte/romario.ts';
import { COR_TERRENO, pintarRecorte } from '../../../src/game/arte/terreno.ts';
import { camadasCerrado } from '../../../src/game/render/parallax.ts';

describe('utilitários de pixel', () => {
  it('deMatriz ignora caracteres fora da paleta', () => {
    const img = deMatriz(['a.', '.a'], { a: 0xff0000 });
    expect([opaco(img, 0, 0), opaco(img, 1, 0), opaco(img, 1, 1)]).toEqual([true, false, true]);
    expect(corEm(img, 0, 0)).toBe(0xff0000);
  });

  it('contornar cresce 2 px e pinta só os vizinhos ortogonais', () => {
    const img = criarImagem(1, 1);
    pintar(img, 0, 0, 0x00ff00);
    const c = contornar(img, 0x111111);
    expect([c.largura, c.altura]).toEqual([3, 3]);
    expect(corEm(c, 1, 1)).toBe(0x00ff00);
    for (const [x, y] of [
      [1, 0],
      [0, 1],
      [2, 1],
      [1, 2],
    ] as const)
      expect(corEm(c, x, y)).toBe(0x111111);
    for (const [x, y] of [
      [0, 0],
      [2, 0],
      [0, 2],
      [2, 2],
    ] as const)
      expect(opaco(c, x, y)).toBe(false);
  });

  it('colarCiclico dá a volta na horizontal', () => {
    const destino = criarImagem(4, 1);
    colarCiclico(destino, deMatriz(['aa'], { a: 1 }), 3, 0);
    expect([0, 1, 2, 3].map((x) => opaco(destino, x, 0))).toEqual([true, false, false, true]);
  });

  it('misturar interpola canais', () => {
    expect(misturar(0x000000, 0xffffff, 0.5)).toBe(0x808080);
  });
});

describe('Romário', () => {
  it('todos os quadros têm 24×32 e nada abaixo da linha 29; no chão, a sola fica na linha 28', () => {
    const noAr = ['pular', 'cair'];
    for (const nome of NOMES_QUADROS) {
      const q = montarQuadro(nome);
      expect([q.largura, q.altura], nome).toEqual([LARGURA_QUADRO, ALTURA_QUADRO]);
      const linha = (y: number) => Array.from({ length: q.largura }, (_, x) => corEm(q, x, y));
      expect(
        linha(30).every((c) => c === null),
        nome,
      ).toBe(true);
      if (noAr.includes(nome)) continue;
      expect(
        linha(28).some((c) => c !== null && c !== CONTORNO),
        nome,
      ).toBe(true);
      expect(
        linha(29).some((c) => c === CONTORNO),
        nome,
      ).toBe(true);
    }
  });

  it('tem os quadros de animação esperados e a folha os enfileira', () => {
    for (const nome of [
      'parado',
      'andar1',
      'andar2',
      'andar3',
      'disparada1',
      'pular',
      'cair',
      'derrapar',
      // Animações mínimas da spec 008 (FR-002)
      'instalar',
      'arremessar',
      'dano',
      'comemorar',
    ])
      expect(NOMES_QUADROS).toContain(nome);
    expect(folhaRomario().largura).toBe(LARGURA_QUADRO * NOMES_QUADROS.length);
    expect(() => montarQuadro('voar')).toThrow();
  });
});

describe('Lagartonho (spec 008, FR-003)', () => {
  it('tem as animações mínimas: correr, montar nível, ler mira, montar estação total, saltar e comemorar', () => {
    for (const nome of ['correr1', 'correr2', 'lendo', 'montar', 'estacao', 'saltar', 'comemorar'])
      expect(QUADROS_LAGARTONHO).toContain(nome);
  });

  it('todos os quadros têm o mesmo tamanho, têm conteúdo e a folha os enfileira', () => {
    const folha = folhaLagartonho();
    expect([folha.largura, folha.altura]).toEqual([
      LARGURA_LAGARTONHO * QUADROS_LAGARTONHO.length,
      ALTURA_LAGARTONHO,
    ]);
    QUADROS_LAGARTONHO.forEach((nome, i) => {
      let opacos = 0;
      for (let y = 0; y < folha.altura; y++)
        for (let x = 0; x < LARGURA_LAGARTONHO; x++)
          if (corEm(folha, i * LARGURA_LAGARTONHO + x, y) !== null) opacos++;
      expect(opacos, nome).toBeGreaterThan(150);
    });
  });
});

describe('terreno', () => {
  it('é transparente acima da grama, tem grama na superfície e solo opaco embaixo', () => {
    const r = pintarRecorte(() => 100, 0, 64, 200)!;
    const em = (x: number, y: number) => corEm(r.img, x - r.x, y - r.y);
    expect(r.y).toBeLessThan(100);
    expect(em(30, r.y)).toBeNull();
    expect(em(30, 100)).toBe(COR_TERRENO.gramaLuz);
    for (let y = 100; y < 200; y++) expect(em(30, y), `y=${y}`).not.toBeNull();
  });

  it('não gera recorte sobre abismo e contorna a parede na borda', () => {
    expect(pintarRecorte(() => null, 0, 32, 200)).toBeNull();
    const r = pintarRecorte((x) => (x < 20 ? 100 : null), 0, 32, 200)!;
    expect(corEm(r.img, 19, 150 - r.y)).toBe(COR_TERRENO.parede);
    expect(corEm(r.img, 25, 150 - r.y)).toBeNull();
  });
});

describe('objetos', () => {
  it('bloco de concreto tem o tamanho pedido e contorno nas bordas', () => {
    const b = pintarBlocoConcreto(24, 8);
    expect([b.largura, b.altura]).toEqual([24, 8]);
    expect(corEm(b, 0, 0)).toBe(CONTORNO);
    expect(corEm(b, 23, 7)).toBe(CONTORNO);
  });

  it('andaime desce tubos até o chão e omite apoio sobre abismo', () => {
    const a = pintarAndaime(96, 4, [40, null]);
    expect(a.altura).toBe(41);
    expect(opaco(a, 4, 30)).toBe(true);
    expect(opaco(a, 92, 30)).toBe(false);
  });

  it('marco, baliza, emblema e decorações têm conteúdo', () => {
    expect(temConteudo(marcoRn())).toBe(true);
    expect(folhaBaliza().largura).toBe(LARGURA_QUADRO_BALIZA * QUADROS_BANDEIRA);
    const e = emblema();
    expect(
      Array.from({ length: e.largura * e.altura }).some(
        (_, i) => corEm(e, i % e.largura, Math.floor(i / e.largura)) === 0xffffff,
      ),
    ).toBe(true);
    for (const nome of NOMES_DECORACOES) expect(temConteudo(decoracao(nome)), nome).toBe(true);
    expect(() => decoracao('cacto')).toThrow();
  });

  it('piquete (spec 004): estaca contornada com cabeça laranja', () => {
    const p = piquete();
    expect([p.largura, p.altura]).toEqual([6, 14]);
    expect(corEm(p, 2, 2)).toBe(0xff8a2a);
    expect(corEm(p, 0, 0)).toBeNull();
  });
});

describe('cenário', () => {
  it('camadas repetíveis com a largura padrão e céu em degradê', () => {
    for (const camada of [nuvens(), chapadas(), morros(), arbustos()]) {
      expect(camada.largura).toBe(LARGURA_CENARIO);
      expect(temConteudo(camada)).toBe(true);
    }
    const c = ceu(216);
    expect(corEm(c, 0, 0)).not.toBe(corEm(c, 0, 215));
  });

  it('parallax do cerrado ordena as camadas do fundo para a frente', () => {
    const camadas = camadasCerrado(160);
    expect(camadas.map((c) => c.chave)).toEqual(['ceu', 'nuvens', 'chapadas', 'morros', 'arbustos']);
    const fx = camadas.map((c) => c.fx);
    expect([...fx].sort((a, b) => a - b)).toEqual(fx);
  });
});

describe('bestiário e EPIs (spec 005)', () => {
  it('Boitatá e Mula-sem-cabeça: folhas com um quadro por nome, sem quadro de morte (SC-001)', () => {
    for (const [folha, largura, quadros] of [
      [folhaBoitata(), LARGURA_BOITATA, QUADROS_BOITATA],
      [folhaMula(), LARGURA_MULA, QUADROS_MULA],
    ] as const) {
      expect(folha.largura).toBe(largura * quadros.length);
      expect(temConteudo(folha)).toBe(true);
      for (const nome of quadros) expect(nome).not.toMatch(/mort|dead|esmag/);
    }
  });

  it('a caixa de disputa tem os mesmos quadros da de equipamento, mas desenho e cor próprios (spec 009)', () => {
    const eq = folhaCaixa();
    const disp = folhaCaixaDisputa();
    expect([disp.largura, disp.altura]).toEqual([eq.largura, eq.altura]);
    expect(disp.largura).toBe(LARGURA_CAIXA * QUADROS_CAIXA.length);
    expect(temConteudo(disp)).toBe(true);
    expect(Array.from(disp.dados)).not.toEqual(Array.from(eq.dados));
  });

  it('há ícone 16 × 16 com conteúdo para cada um dos 7 EPIs', () => {
    expect(TODOS_EPIS).toHaveLength(7);
    for (const tipo of TODOS_EPIS) {
      const icone = iconeEpi(tipo);
      expect([icone.largura, icone.altura], tipo).toEqual([16, 16]);
      expect(temConteudo(icone), tipo).toBe(true);
    }
  });

  it('há retrato com conteúdo para cada criatura do bestiário', () => {
    for (const tipo of TIPOS_CRIATURA) {
      expect(temConteudo(retratoCriatura(tipo)), tipo).toBe(true);
      expect(tipo).not.toMatch(/mort|dead|esmag/);
    }
  });
});

describe('mapa-múndi (spec 006; visual de 16 bits da spec 008 US6)', () => {
  const mapa = carregarMapa(arquivoMapa);
  const caminhos = mapa.arestas.map((a) => caminhoDaAresta(mapa, idAresta(a.de, a.para)));
  const fundo = fundoMapa(mapa.nos, caminhos);
  /** Recorte de `largura` × `altura` de uma folha, a partir de (x0, y0). */
  const recorte = (img: Imagem, x0: number, y0: number, largura: number, altura: number) => {
    const q = criarImagem(largura, altura);
    for (let y = 0; y < altura; y++)
      for (let x = 0; x < largura; x++) {
        const c = corEm(img, x0 + x, y0 + y);
        if (c !== null) pintar(q, x, y, c);
      }
    return q;
  };
  const assinatura = (img: Imagem) => Array.from(img.dados).join(',');

  it('fundo de 768 × 216: terrenos diferentes nos dois mundos e rio entre eles', () => {
    expect([fundo.largura, fundo.altura]).toEqual([LARGURA_MAPA, ALTURA_MAPA]);
    expect(temConteudo(fundo)).toBe(true);
    expect(corEm(fundo, 100, 100)).not.toBe(corEm(fundo, 600, 100));
    // O rio (azul) cruza a altura toda, perto de x = 352.
    const azul = (y: number) => [345, 352, 359].some((x) => (corEm(fundo, x, y)! & 0xff) > 0xc0);
    expect([0, 100, 215].every(azul)).toBe(true);
  });

  it('relevo e água nos lugares do desenho: chapada com paredão, rio, cachoeira e lago', () => {
    expect(terrenoEm(196, 72)).toBe(TERRENO.chapada); // a 1-3 fica no alto da chapada
    expect(terrenoEm(200, sulChapada(200) + 5)).toBe(TERRENO.paredao);
    expect(terrenoEm(84, 150)).toBe(TERRENO.grama);
    expect(terrenoEm(xDoRio(112), 112)).toBe(TERRENO.agua);
    expect(terrenoEm(717, 40)).toBe(TERRENO.cachoeira);
    expect(terrenoEm(706, 188)).toBe(TERRENO.agua);
    expect(terrenoEm(500, 10)).toBe(TERRENO.serra);
    expect(terrenoEm(-1, 0)).toBe(-1);
  });

  it('o fundo é determinístico e a decoração deixa livres estradas e marcos', () => {
    expect(fundoMapa().dados).toEqual(fundoMapa().dados);
    expect(fundoMapa(mapa.nos, caminhos).dados).toEqual(fundo.dados);
    // Sobre cada nó de fase fora da água, o fundo é só chão (nenhuma copa ou contorno escuro).
    for (const n of mapa.nos.filter((q) => q.tipo === 'fase')) {
      const c = corEm(fundo, n.x, n.y)!;
      const brilho = ((c >> 16) & 0xff) + ((c >> 8) & 0xff) + (c & 0xff);
      expect(brilho, n.id).toBeGreaterThan(200);
    }
  });

  it('água animada: quadros diferentes, transparentes fora da água', () => {
    const quadros = Array.from({ length: QUADROS_AGUA }, (_, k) => aguaMapa(k));
    expect(QUADROS_AGUA).toBeGreaterThanOrEqual(3);
    expect(new Set(quadros.map(assinatura)).size).toBe(QUADROS_AGUA);
    for (const q of quadros) {
      expect(temConteudo(q)).toBe(true);
      expect(corEm(q, 84, 150)).toBeNull(); // capim
      expect(corEm(q, 196, 72)).toBeNull(); // chapada
    }
    // A cachoeira cai: o quadro seguinte desloca os traços.
    expect(corEm(quadros[0]!, 717, 30)).not.toBeNull();
  });

  it('estradas: terra no caminho, escada no paredão, nada sobre a água nem longe dela', () => {
    expect(temConteudo(pintarEstradas([]))).toBe(false);
    const e = pintarEstradas(caminhos);
    expect([e.largura, e.altura]).toEqual([LARGURA_MAPA, ALTURA_MAPA]);
    expect(corEm(e, 96, 150)).toBe(COR_ESTRADA.terra); // base → 1-1 → 1-2, trecho reto
    expect(corEm(e, 96, 147)).toBe(COR_ESTRADA.borda);
    expect(corEm(e, 96, 140)).toBeNull();
    expect(corEm(e, xDoRio(112), 112)).toBeNull(); // a ponte é o marco
    // 1-4 → 1-5 sobe a chapada pela lateral: há degraus onde o caminho cruza o paredão.
    let degraus = 0;
    for (let y = 0; y < ALTURA_MAPA; y++)
      for (let x = 0; x < LARGURA_MAPA; x++)
        if (terrenoEm(x, y) === TERRENO.paredao && corEm(e, x, y) !== null) degraus++;
    expect(degraus).toBeGreaterThan(0);
    // Com destino, pinta por cima dele e devolve o mesmo objeto (estrada que cresce na revelação).
    const destino = criarImagem(LARGURA_MAPA, ALTURA_MAPA);
    expect(pintarEstradas([caminhos[0]!], destino)).toBe(destino);
    expect(temConteudo(destino)).toBe(true);
  });

  it('um marco 20 × 20 com conteúdo para cada estado e variante, todos diferentes na variante', () => {
    for (const v of VARIANTES_NO) {
      const folha = folhaNos(v);
      expect([folha.largura, folha.altura]).toEqual([LADO_NO * QUADROS_NOS.length, LADO_NO]);
      const assinaturas = new Set<string>();
      QUADROS_NOS.forEach((nome, i) => {
        const q = recorte(folha, i * LADO_NO, 0, LADO_NO, LADO_NO);
        expect(temConteudo(q), `${v}/${nome}`).toBe(true);
        assinaturas.add(assinatura(q));
      });
      expect(assinaturas.size, v).toBe(QUADROS_NOS.length);
    }
    // As variantes se distinguem no marco aberto (cor e forma).
    const abertos = VARIANTES_NO.map((v) => assinatura(recorte(folhaNos(v), 0, 0, LADO_NO, LADO_NO)));
    expect(new Set(abertos).size).toBe(VARIANTES_NO.length);
  });

  it('Romário visto de cima: três rumos com dois quadros cada, que diferem nos pés', () => {
    const f = folhaRomarioMapa();
    expect([f.largura, f.altura]).toEqual([
      LARGURA_ROMARIO_MAPA * QUADROS_ROMARIO_MAPA.length,
      ALTURA_ROMARIO_MAPA,
    ]);
    expect(QUADROS_ROMARIO_MAPA).toEqual(['baixo0', 'baixo1', 'cima0', 'cima1', 'lado0', 'lado1']);
    const quadro = (i: number) =>
      assinatura(recorte(f, i * LARGURA_ROMARIO_MAPA, 0, LARGURA_ROMARIO_MAPA, ALTURA_ROMARIO_MAPA));
    expect(new Set(QUADROS_ROMARIO_MAPA.map((_, i) => quadro(i))).size).toBe(QUADROS_ROMARIO_MAPA.length);
    const pes = (i: number) =>
      assinatura(recorte(f, i * LARGURA_ROMARIO_MAPA, ALTURA_ROMARIO_MAPA - 5, LARGURA_ROMARIO_MAPA, 5));
    for (const i of [0, 2, 4]) expect(pes(i)).not.toBe(pes(i + 1));
  });

  it('sombra e fumaça têm conteúdo', () => {
    expect(temConteudo(sombraMapa())).toBe(true);
    expect(temConteudo(fumacaMapa())).toBe(true);
  });
});
