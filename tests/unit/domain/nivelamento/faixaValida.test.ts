import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import {
  avaliarVante,
  calcularFaixa,
  type TerrenoNivelamento,
} from '../../../../src/domain/nivelamento/faixaValida.ts';
import { carregarRegras } from '../../../../src/domain/nivelamento/regras.ts';
import { Perfil, type PontoXZ } from '../../../../src/domain/terreno/perfil.ts';

const regras = carregarRegras(arquivo);

const terreno = (
  trechos: PontoXZ[][],
  extras: Partial<Omit<TerrenoNivelamento, 'perfil'>> = {},
): TerrenoNivelamento => ({
  perfil: new Perfil(trechos.map((vertices) => ({ vertices }))),
  obstaculos: extras.obstaculos ?? [],
  obstrucoes: extras.obstrucoes ?? [],
});

const plano = terreno([
  [
    [0, 100],
    [400, 100],
  ],
]);
const contem = (faixa: ReturnType<typeof calcularFaixa>, x: number) =>
  faixa.intervalos.some((i) => x >= i.x0 && x <= i.x1);

describe('faixa válida para a mira de vante (FR-004)', () => {
  it('no plano vai do lance mínimo até 2 × visada máxima (80 m — NBR 13133, 5.17.1)', () => {
    const f = calcularFaixa(plano, regras, 10, 400);
    expect(f.intervalos).toHaveLength(1);
    expect(f.intervalos[0]!.x0).toBeCloseTo(14, 6);
    expect(f.intervalos[0]!.x1).toBeCloseTo(170, 1);
    const v = avaliarVante(plano, regras, 10, 90);
    expect(v).toEqual({ ok: true, xNivel: 50 });
  });

  it('fechar na RN final vale mesmo a menos do lance mínimo (PM perto da RN não é beco sem saída)', () => {
    // Ré a 2,5 m da RN final (x = 200): sem a exceção, a faixa ficaria vazia.
    const f = calcularFaixa(plano, regras, 197.5, 200);
    expect(f.intervalos).toEqual([{ x0: 200, x1: 200 }]);
    expect(avaliarVante(plano, regras, 197.5, 200, 200).ok).toBe(true);
    expect(avaliarVante(plano, regras, 197.5, 199, 200)).toEqual({ ok: false, regra: 'lanceMin' });
  });

  it('em subida de greide s encolhe para ≈ 2·(hi − 0,50)/s (+2 m com o nível deslocado até 1 m)', () => {
    for (const s of [0.05, 0.1]) {
      const rampa = terreno([
        [
          [0, 100],
          [400, 100 + 400 * s],
        ],
      ]);
      const f = calcularFaixa(rampa, regras, 10, 400);
      const esperado = 10 + (2 * (1.5 - 0.5)) / s + 2;
      expect(f.intervalos[0]!.x1, `s=${s}`).toBeCloseTo(esperado, 1);
      expect(avaliarVante(rampa, regras, 10, esperado + 1)).toMatchObject({
        ok: false,
        regra: 'alturaMinVisada',
      });
    }
  });

  it('em descida a ré limita do mesmo jeito', () => {
    const descida = terreno([
      [
        [0, 140],
        [400, 140 - 400 * 0.05],
      ],
    ]);
    const f = calcularFaixa(descida, regras, 10, 400);
    expect(f.intervalos[0]!.x1).toBeCloseTo(52, 1);
  });

  it('poça de 1,5 m no meio: Lagartonho monta o nível na borda firme (≤ 1 m)', () => {
    const t = terreno(
      [
        [
          [0, 100],
          [400, 100],
        ],
      ],
      { obstaculos: [{ x0: 49.25, x1: 50.75 }] },
    );
    const v = avaliarVante(t, regras, 10, 90);
    expect(v.ok).toBe(true);
    if (v.ok) {
      expect(v.xNivel).not.toBe(50);
      expect(Math.abs(v.xNivel - 50)).toBeLessThanOrEqual(1);
    }
  });

  it('poça de 3 m no meio: posição inválida e excluída da faixa', () => {
    const t = terreno(
      [
        [
          [0, 100],
          [400, 100],
        ],
      ],
      { obstaculos: [{ x0: 48.5, x1: 51.5 }] },
    );
    expect(avaliarVante(t, regras, 10, 90)).toEqual({ ok: false, regra: 'soloNivel' });
    const f = calcularFaixa(t, regras, 10, 400);
    expect(contem(f, 85)).toBe(true);
    expect(contem(f, 90)).toBe(false);
    expect(f.motivos.some((m) => m.regra === 'soloNivel' && m.x0 <= 90 && m.x1 >= 90)).toBe(true);
  });

  it('não finca a mira dentro de obstáculo', () => {
    const t = terreno(
      [
        [
          [0, 100],
          [400, 100],
        ],
      ],
      { obstaculos: [{ x0: 88, x1: 92 }] },
    );
    expect(avaliarVante(t, regras, 10, 90)).toEqual({ ok: false, regra: 'soloMira' });
  });

  it('crista entre a mira e o nível obstrui a visada (folga < 0,50 m)', () => {
    const crista = terreno([
      [
        [0, 100],
        [25, 100],
        [30, 101.2],
        [35, 100],
        [400, 100],
      ],
    ]);
    expect(avaliarVante(crista, regras, 10, 90)).toEqual({ ok: false, regra: 'obstrucao' });
    const arvore = terreno(
      [
        [
          [0, 100],
          [400, 100],
        ],
      ],
      { obstrucoes: [{ x0: 70, x1: 71, zTopo: 103 }] },
    );
    expect(avaliarVante(arvore, regras, 10, 90)).toEqual({ ok: false, regra: 'obstrucao' });
  });

  it('leitura acima do comprimento útil da mira (4 m)', () => {
    const degrau = terreno([
      [
        [0, 100],
        [40, 100],
        [41, 96],
        [400, 96],
      ],
    ]);
    expect(avaliarVante(degrau, regras, 10, 60)).toEqual({ ok: false, regra: 'leituraForaMira' });
  });

  it('lance mínimo, visada máxima, abismo e limite da RN final', () => {
    expect(avaliarVante(plano, regras, 10, 12)).toEqual({ ok: false, regra: 'lanceMin' });
    expect(avaliarVante(plano, regras, 10, 175)).toEqual({ ok: false, regra: 'visadaMax' });
    const comAbismo = terreno([
      [
        [0, 100],
        [60, 100],
      ],
      [
        [65, 100],
        [400, 100],
      ],
    ]);
    expect(avaliarVante(comAbismo, regras, 10, 90)).toEqual({ ok: false, regra: 'abismo' });
    const f = calcularFaixa(comAbismo, regras, 10, 400);
    expect(Math.max(...f.intervalos.map((i) => i.x1))).toBeLessThanOrEqual(60);
    expect(avaliarVante(plano, regras, 10, 90, 80)).toEqual({ ok: false, regra: 'alemDaRnFinal' });
    const limitada = calcularFaixa(plano, regras, 10, 80);
    expect(limitada.intervalos[0]!.x1).toBe(80);
  });

  it('respeita a visada máxima da fase (FR-016)', () => {
    const curta = { ...regras, visadaMaxM: 30 };
    expect(calcularFaixa(plano, curta, 10, 400).intervalos[0]!.x1).toBeCloseTo(70, 1);
  });
});
