import { describe, expect, it } from 'vitest';
import { criarEstado, passo, reposicionar } from '../../../../src/domain/fisica/controlador.ts';
import { alturaDoPulo, entrada, mundoDe, mundoPlano, P, px, rodar } from './auxiliares.ts';

describe('controlador — movimento horizontal (FR-004)', () => {
  it('acelera até a velocidade de andar e não passa dela', () => {
    const mundo = mundoPlano();
    const e = criarEstado(mundo, 10);
    const x0 = e.x;
    rodar(e, mundo, entrada({ mover: 1 }), 60);
    expect(e.vx).toBe(P.andarVelMax);
    expect(e.x).toBeGreaterThan(x0);
    expect(e.estado).toBe('andando');
    expect(e.direcao).toBe(1);
  });

  it('com "correr" chega à velocidade de corrida e, após encher o medidor no chão, à disparada', () => {
    const mundo = mundoPlano(2000);
    const e = criarEstado(mundo, 10);
    rodar(e, mundo, entrada({ mover: 1, correr: true }), 60);
    expect(e.vx).toBe(P.correrVelMax);
    expect(e.medidorDisparada).toBeLessThan(P.disparadaQuadros);
    expect(e.estado).toBe('correndo');
    rodar(e, mundo, entrada({ mover: 1, correr: true }), 160);
    expect(e.medidorDisparada).toBe(P.disparadaQuadros);
    expect(e.vx).toBe(P.disparadaVelMax);
    expect(e.estado).toBe('disparada');
  });

  it('o medidor de disparada esvazia ao soltar "correr"', () => {
    const mundo = mundoPlano(2000);
    const e = criarEstado(mundo, 10);
    rodar(e, mundo, entrada({ mover: 1, correr: true }), 220);
    rodar(e, mundo, entrada({ mover: 1 }), 120);
    expect(e.medidorDisparada).toBe(0);
    expect(e.vx).toBe(P.andarVelMax);
  });

  it('derrapa ao inverter o sentido em alta velocidade', () => {
    const mundo = mundoPlano(500);
    const e = criarEstado(mundo, 10);
    rodar(e, mundo, entrada({ mover: 1, correr: true }), 60);
    const antes = e.vx;
    passo(e, entrada({ mover: -1, correr: true }), P, mundo);
    expect(e.vx).toBe(antes - P.derrapagem);
    expect(e.estado).toBe('derrapando');
    expect(e.direcao).toBe(-1);
  });

  it('para pelo atrito sem entrada', () => {
    const mundo = mundoPlano();
    const e = criarEstado(mundo, 10);
    rodar(e, mundo, entrada({ mover: 1 }), 60);
    rodar(e, mundo, entrada(), Math.ceil(P.andarVelMax / P.atritoChao));
    expect(e.vx).toBe(0);
    expect(e.estado).toBe('parado');
  });

  it('não sai dos limites do mundo', () => {
    const mundo = mundoPlano(50);
    const e = criarEstado(mundo, 1);
    rodar(e, mundo, entrada({ mover: -1 }), 120);
    expect(px(e.x)).toBeCloseTo(px(P.meiaLargura), 5);
    expect(e.vx).toBe(0);
  });
});

describe('controlador — pulo (FR-004)', () => {
  it('pulo curto (toque) é bem mais baixo que pulo segurado', () => {
    const mundo = mundoPlano();
    const toque = alturaDoPulo(criarEstado(mundo, 10), mundo, 0);
    const segurado = alturaDoPulo(criarEstado(mundo, 10), mundo, 200);
    expect(segurado).toBeGreaterThan(60);
    expect(segurado).toBeLessThan(72);
    expect(toque).toBeLessThan(segurado * 0.6);
  });

  it('pulo correndo em disparada vai mais alto', () => {
    const mundo = mundoPlano(3000);
    const parado = alturaDoPulo(criarEstado(mundo, 10), mundo, 200);
    const e = criarEstado(mundo, 10);
    rodar(e, mundo, entrada({ mover: 1, correr: true }), 240);
    expect(e.vx).toBe(P.disparadaVelMax);
    const correndo = alturaDoPulo(e, mundo, 200, { mover: 1, correr: true });
    expect(correndo).toBeGreaterThan(parado + 15);
  });

  it('emite "pulou" e "aterrissou"', () => {
    const mundo = mundoPlano();
    const e = criarEstado(mundo, 10);
    const eventos = [
      ...rodar(e, mundo, entrada({ pular: true, pularPressionado: true }), 1),
      ...rodar(e, mundo, entrada(), 120),
    ].map((x) => x.evento);
    expect(eventos).toEqual(['pulou', 'aterrissou']);
    expect(e.noChao).toBe(true);
  });

  it('respeita a velocidade máxima de queda', () => {
    const mundo = mundoPlano();
    const e = criarEstado(mundo, 10, 140);
    let maxVy = 0;
    rodar(e, mundo, entrada(), 200, () => (maxVy = Math.max(maxVy, e.vy)));
    expect(maxVy).toBe(P.quedaMax);
  });

  it('não pula de novo segurando o botão (exige novo aperto)', () => {
    const mundo = mundoPlano();
    const e = criarEstado(mundo, 10);
    passo(e, entrada({ pular: true, pularPressionado: true }), P, mundo);
    const eventos = rodar(e, mundo, entrada({ pular: true }), 200).map((x) => x.evento);
    expect(eventos.filter((x) => x === 'pulou')).toHaveLength(0);
  });

  it('coyote time: pula até 6 quadros após sair da borda, não depois', () => {
    const testar = (quadrosDepois: number) => {
      const mundo = mundoDe([
        {
          vertices: [
            [0, 100],
            [10, 100],
          ],
        },
        {
          vertices: [
            [40, 100],
            [50, 100],
          ],
        },
      ]);
      const e = criarEstado(mundo, 9);
      let q = 0;
      while (e.noChao && q++ < 300) passo(e, entrada({ mover: 1 }), P, mundo);
      expect(e.noChao).toBe(false);
      rodar(e, mundo, entrada({ mover: 1 }), quadrosDepois - 1);
      return passo(e, entrada({ mover: 1, pular: true, pularPressionado: true }), P, mundo);
    };
    expect(testar(3)).toContain('pulou');
    expect(testar(P.coyoteQuadros)).toContain('pulou');
    expect(testar(P.coyoteQuadros + 2)).not.toContain('pulou');
  });

  it('jump buffer: apertar pouco antes de aterrissar pula ao tocar o chão', () => {
    const quadroDeAterrissagem = (() => {
      const mundo = mundoPlano();
      const e = criarEstado(mundo, 10, 104);
      const ev = rodar(e, mundo, entrada(), 200);
      return ev.find((x) => x.evento === 'aterrissou')!.quadro;
    })();
    const testar = (antecedencia: number) => {
      const mundo = mundoPlano();
      const e = criarEstado(mundo, 10, 104);
      rodar(e, mundo, entrada(), quadroDeAterrissagem - antecedencia);
      const eventos = [
        ...rodar(e, mundo, entrada({ pular: true, pularPressionado: true }), 1),
        ...rodar(e, mundo, entrada({ pular: true }), antecedencia + 2),
      ].map((x) => x.evento);
      return eventos;
    };
    expect(testar(4)).toContain('pulou');
    expect(testar(P.bufferPuloQuadros + 3)).not.toContain('pulou');
  });
});

describe('controlador — reposicionamento', () => {
  it('reposicionar() devolve o personagem ao chão em x, parado', () => {
    const mundo = mundoPlano();
    const e = criarEstado(mundo, 10, 150);
    e.caiu = true;
    e.direcao = -1;
    reposicionar(e, mundo, 30);
    expect(e.noChao).toBe(true);
    expect(e.caiu).toBe(false);
    expect(e.vx).toBe(0);
    expect(e.y).toBe(mundo.chaoY(e.x));
    expect(e.direcao).toBe(-1);
  });

  it('criarEstado() falha se não há terreno em x', () => {
    const mundo = mundoDe([
      {
        vertices: [
          [0, 100],
          [10, 100],
        ],
      },
      {
        vertices: [
          [20, 100],
          [30, 100],
        ],
      },
    ]);
    expect(() => criarEstado(mundo, 15)).toThrow();
  });
});

describe('quicar no pisão (spec 005)', () => {
  it('segurando o pulo, sobe como num pulo; sem segurar, 70 %', async () => {
    const { quicar } = await import('../../../../src/domain/fisica/controlador.ts');
    const e1 = criarEstado(mundoPlano(), 10);
    const e2 = criarEstado(mundoPlano(), 10);
    quicar(e1, P, true, 0.7);
    quicar(e2, P, false, 0.7);
    expect(e1.vy).toBeLessThan(0);
    expect(e1.noChao).toBe(false);
    expect(e1.pulando).toBe(true);
    expect(e2.vy).toBe(Math.round(e1.vy * 0.7));
    expect(e2.pulando).toBe(false);
  });
});
