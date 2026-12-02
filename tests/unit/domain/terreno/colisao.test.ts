import { describe, expect, it } from 'vitest';
import { criarEstado, passo } from '../../../../src/domain/fisica/controlador.ts';
import { SUB } from '../../../../src/domain/fisica/parametros.ts';
import { entrada, mundoDe, mundoPlano, P, px, rodar } from '../fisica/auxiliares.ts';

const M = 16 * SUB; // 1 metro em subpixels

/** Plano 0–10 m, rampa de greide `g` por 20 m, plano por mais 20 m. */
function mundoRampa(g: number) {
  return mundoDe([
    {
      vertices: [
        [0, 100],
        [10, 100],
        [30, 100 + 20 * g],
        [50, 100 + 20 * g],
      ],
    },
  ]);
}

describe('colisão com o perfil — rampas (FR-005, FR-006)', () => {
  it.each([0.05, 0.1, 0.2, 0.3])('sobe e desce rampa de %s sem descolar do chão', (g) => {
    const mundo = mundoRampa(g);
    const e = criarEstado(mundo, 2);
    rodar(e, mundo, entrada({ mover: 1, correr: true }), 600, () => {
      expect(e.noChao).toBe(true);
      expect(e.y).toBe(mundo.chaoY(e.x));
    });
    expect(px(e.x) / 16).toBeGreaterThan(40);
    rodar(e, mundo, entrada({ mover: -1, correr: true }), 600, () => {
      expect(e.noChao).toBe(true);
      expect(e.y).toBe(mundo.chaoY(e.x));
    });
    expect(px(e.x) / 16).toBeLessThan(5);
  });

  it('é mais lento na subida e mais rápido na descida', () => {
    const mundo = mundoRampa(0.2);
    const subindo = criarEstado(mundo, 12);
    rodar(subindo, mundo, entrada({ mover: 1 }), 30);
    const descendo = criarEstado(mundo, 28);
    rodar(descendo, mundo, entrada({ mover: -1 }), 30);
    expect(subindo.vx).toBeLessThan(P.andarVelMax);
    expect(-descendo.vx).toBeGreaterThan(P.andarVelMax);
  });

  it('atravessa junções de greides diferentes sem tropeçar', () => {
    const mundo = mundoDe([
      {
        vertices: [
          [0, 100],
          [8, 100],
          [12, 100.4],
          [16, 101.6],
          [20, 100.8],
          [24, 100.8],
          [40, 100.8],
        ],
      },
    ]);
    const e = criarEstado(mundo, 2);
    const eventos = rodar(e, mundo, entrada({ mover: 1, correr: true }), 400, () => {
      expect(e.noChao).toBe(true);
    });
    expect(eventos).toHaveLength(0);
  });

  it('degrau íngreme além do greide máximo funciona como parede', () => {
    const mundo = mundoDe([
      {
        vertices: [
          [0, 100],
          [10, 100],
          [10.2, 102],
          [30, 102],
        ],
      },
    ]);
    const e = criarEstado(mundo, 5);
    rodar(e, mundo, entrada({ mover: 1 }), 300);
    expect(e.x + P.meiaLargura).toBeLessThanOrEqual(10.1 * M);
    expect(e.noChao).toBe(true);
  });
});

describe('colisão — plataformas', () => {
  it('plataforma sólida bloqueia o movimento lateral', () => {
    const mundo = mundoPlano(100, [{ x: 20, zTopo: 102, largura: 2, altura: 2, tipo: 'solida' }]);
    const e = criarEstado(mundo, 10);
    rodar(e, mundo, entrada({ mover: 1, correr: true }), 300);
    expect(e.x).toBe(20 * M - P.meiaLargura);
    expect(e.vx).toBe(0);
  });

  it('aterrissa sobre plataforma sólida e sobre atravessável', () => {
    for (const tipo of ['solida', 'atravessavel'] as const) {
      const mundo = mundoPlano(100, [{ x: 18, zTopo: 103, largura: 4, altura: 0.5, tipo }]);
      const e = criarEstado(mundo, 20, 108);
      const eventos = rodar(e, mundo, entrada(), 120).map((x) => x.evento);
      expect(eventos).toContain('aterrissou');
      expect(e.y).toBe(mundo.yDeZ(103));
    }
  });

  it('bate a cabeça no fundo de plataforma sólida', () => {
    const mundo = mundoPlano(100, [{ x: 18, zTopo: 103.5, largura: 4, altura: 0.5, tipo: 'solida' }]);
    const e = criarEstado(mundo, 20);
    const eventos = rodar(e, mundo, entrada({ pular: true, pularPressionado: true }), 1).concat(
      rodar(e, mundo, entrada({ pular: true }), 40),
    );
    expect(eventos.map((x) => x.evento)).toContain('bateuCabeca');
    const cabeca = e.y - P.altura;
    expect(cabeca).toBeGreaterThanOrEqual(mundo.yDeZ(103));
  });

  it('corrige a quina: raspar a borda da plataforma não interrompe o pulo', () => {
    const mundo = mundoPlano(100, [{ x: 20, zTopo: 103.5, largura: 4, altura: 0.5, tipo: 'solida' }]);
    const e = criarEstado(mundo, 20);
    e.x = 20 * M - P.meiaLargura + 2 * SUB; // 2 px de sobreposição com a borda esquerda
    const eventos = rodar(e, mundo, entrada({ pular: true, pularPressionado: true }), 1).concat(
      rodar(e, mundo, entrada({ pular: true }), 40),
    );
    expect(eventos.map((x) => x.evento)).not.toContain('bateuCabeca');
    expect(e.x + P.meiaLargura).toBeLessThanOrEqual(20 * M);
  });

  it('atravessável: passa por baixo ao pular e desce com baixo + pular', () => {
    const mundo = mundoPlano(100, [{ x: 18, zTopo: 102.5, largura: 4, altura: 0.25, tipo: 'atravessavel' }]);
    const e = criarEstado(mundo, 20);
    rodar(e, mundo, entrada({ pular: true, pularPressionado: true }), 1);
    rodar(e, mundo, entrada({ pular: true }), 120);
    expect(e.noChao).toBe(true);
    expect(e.y).toBe(mundo.yDeZ(102.5));
    const eventos = rodar(e, mundo, entrada({ baixo: true, pular: true, pularPressionado: true }), 1)
      .concat(rodar(e, mundo, entrada(), 120))
      .map((x) => x.evento);
    expect(eventos).not.toContain('pulou');
    expect(e.y).toBe(mundo.yDeZ(100));
  });
});

describe('colisão — lacunas (abismos)', () => {
  const comLacuna = () =>
    mundoDe(
      [
        {
          vertices: [
            [0, 100],
            [10, 100],
          ],
        },
        {
          vertices: [
            [20, 100],
            [40, 100],
          ],
        },
      ],
      [],
      90,
    );

  it('ao entrar na lacuna, cai e emite "caiuNaLacuna" uma vez abaixo da cota de queda', () => {
    const mundo = comLacuna();
    const e = criarEstado(mundo, 8);
    const eventos = rodar(e, mundo, entrada({ mover: 1 }), 400).map((x) => x.evento);
    expect(eventos.filter((x) => x === 'caiuNaLacuna')).toHaveLength(1);
    expect(e.y).toBeGreaterThan(mundo.yQueda);
  });

  it('a parede lateral da lacuna bloqueia quem está abaixo do nível do terreno', () => {
    const mundo = comLacuna();
    const e = criarEstado(mundo, 19, 99);
    rodar(e, mundo, entrada({ mover: 1 }), 30, () => {
      if (e.y > mundo.yDeZ(100)) expect(e.x + P.meiaLargura).toBeLessThanOrEqual(20 * M);
    });
  });

  it('com corrida, pula sobre uma lacuna de 5 m', () => {
    const mundo = mundoDe([
      {
        vertices: [
          [0, 100],
          [30, 100],
        ],
      },
      {
        vertices: [
          [35, 100],
          [60, 100],
        ],
      },
    ]);
    const e = criarEstado(mundo, 5);
    let pulou = false;
    for (let q = 0; q < 400; q++) {
      const naBorda = !pulou && e.x / M > 29;
      passo(e, entrada({ mover: 1, correr: true, pular: true, pularPressionado: naBorda }), P, mundo);
      if (naBorda) pulou = true;
    }
    expect(e.noChao).toBe(true);
    expect(e.x / M).toBeGreaterThan(40);
  });
});
