import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import { linhasCaderneta } from '../../../../src/domain/nivelamento/caderneta.ts';
import { Levantamento } from '../../../../src/domain/nivelamento/levantamento.ts';
import { carregarRegras } from '../../../../src/domain/nivelamento/regras.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const regras = carregarRegras(arquivo);
const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [500, 100],
    ],
  },
]);
const novo = () =>
  new Levantamento({
    terreno: { perfil, obstaculos: [], obstrucoes: [] },
    regras,
    rnInicial: { id: 'RN-A', x: 10, cota: 100 },
    rnFinal: { id: 'RN-B', x: 250, cota: 100 },
    semente: 3,
    vCorrerPxQ: 2.25,
  });

describe('PM perturbado (spec 005, FR-004)', () => {
  it('sobre a RN não há erro: o marco é fixo e a mira é recolocada', () => {
    expect(novo().perturbarRe()).toEqual({ ok: false, motivo: 'rn' });
  });

  it('soma um erro de 5 a 30 mm à leitura de ré do lance seguinte e marca a caderneta', () => {
    const l = novo();
    const a = novo();
    l.instalar(60, 0, true);
    a.instalar(60, 0, true);
    const anterior = l.lances[0]!;
    if (anterior.tipo !== 'geometrico') throw new Error('lance geométrico esperado');
    const r = l.perturbarRe();
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Math.abs(r.mm)).toBeGreaterThanOrEqual(5);
    expect(Math.abs(r.mm)).toBeLessThanOrEqual(30);
    // O lance já lido não muda.
    expect(anterior.pontoVante.perturbacaoMm).toBe(0);
    expect(anterior.alertas).not.toContain('perturbado');
    expect(l.perturbarRe()).toEqual({ ok: false, motivo: 'jaPerturbado' });
    const lp = l.instalar(110, 0, true);
    const la = a.instalar(110, 0, true);
    expect(lp.ok && la.ok).toBe(true);
    if (!lp.ok || !la.ok || lp.lance.tipo !== 'geometrico' || la.lance.tipo !== 'geometrico') return;
    expect(lp.lance.alertas).toContain('perturbado');
    expect(lp.lance.re.componentesErroMm.perturbacao).toBe(r.mm);
    expect(lp.lance.desnivelM - la.lance.desnivelM).not.toBe(0);
    expect(linhasCaderneta(100, l.lances)[1]!.alertas).toContain('perturbado');
  });

  it('não perturba depois do fechamento', () => {
    const l = novo();
    while (!l.resultado) {
      const u = l.faixa.intervalos.at(-1)!;
      l.instalar(u.x1 >= 250 - 1e-6 ? 250 : u.x1, 0, true);
    }
    expect(l.perturbarRe()).toEqual({ ok: false, motivo: 'encerrado' });
  });

  it('no trigonométrico, a estação sobre o PM perturbado carrega o erro para o Δh', () => {
    const p2 = new Perfil([
      {
        vertices: [
          [0, 100],
          [60, 100],
        ],
      },
      {
        vertices: [
          [65, 100],
          [200, 100],
        ],
      },
    ]);
    const cfg = {
      terreno: { perfil: p2, obstaculos: [], obstrucoes: [] },
      regras,
      rnInicial: { id: 'RN-A', x: 10, cota: 100 },
      rnFinal: { id: 'RN-B', x: 190, cota: 100 },
      abismos: [{ id: 'g', x0: 60, x1: 65 }],
      semente: 5,
      vCorrerPxQ: 2.25,
    };
    const [x, y] = [new Levantamento(cfg), new Levantamento(cfg)];
    for (const l of [x, y]) {
      l.instalar(50, 0, true);
      l.instalar(58, 0, true);
    }
    const r = x.perturbarRe();
    expect(r.ok).toBe(true);
    for (const l of [x, y]) {
      l.trocarEquipamento(58);
      l.medirTrigonometrico(70);
    }
    const tx = x.lances.at(-1)!;
    const ty = y.lances.at(-1)!;
    if (!r.ok) return;
    expect(tx.desnivelM - ty.desnivelM).toBeCloseTo(r.mm / 1000, 3);
    expect(linhasCaderneta(100, x.lances).at(-1)!.alertas).toEqual(['perturbado']);
  });
});
