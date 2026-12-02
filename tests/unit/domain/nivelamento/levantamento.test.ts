import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import { Levantamento, TOLERANCIA_RN_M } from '../../../../src/domain/nivelamento/levantamento.ts';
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
const novo = (semente = 1) =>
  new Levantamento({
    terreno: { perfil, obstaculos: [], obstrucoes: [] },
    regras,
    rnInicial: { id: 'RN-A', x: 10, cota: 100 },
    rnFinal: { id: 'RN-B', x: 250, cota: 100 },
    semente,
    vCorrerPxQ: 2.25,
  });

describe('levantamento: ciclo do lance (US1, FR-001 a FR-003)', () => {
  it('começa com a Mira 1 de ré sobre a RN inicial e a Mira 2 na aljava', () => {
    const l = novo();
    expect(l.re).toMatchObject({ nome: 'RN-A', x: 10, miraId: 1 });
    expect(l.aljava).toBe(2);
    expect(l.lances).toHaveLength(0);
    expect(l.faixa.intervalos.length).toBeGreaterThan(0);
  });

  it('instala só no chão e na faixa; a vante vira ré e a mira antiga volta à aljava', () => {
    const l = novo();
    expect(l.instalar(60, 0, false)).toEqual({ ok: false, regra: 'noAr' });
    expect(l.instalar(300, 0, true)).toEqual({ ok: false, regra: 'alemDaRnFinal' });
    const r = l.instalar(90, 0, true);
    expect(r.ok).toBe(true);
    expect(l.lances).toHaveLength(1);
    expect(l.re).toMatchObject({ nome: 'PM1', x: 90, miraId: 2 });
    expect(l.aljava).toBe(1);
    expect(l.faixa.xRe).toBe(90);
    expect(Math.abs(l.desnivelAcumuladoM)).toBeLessThan(0.01);
    expect(l.cotaAtualM).toBeCloseTo(100 + l.desnivelAcumuladoM, 9);
  });

  it('fincar correndo inclina a mira', () => {
    const l = novo();
    const r = l.instalar(90, 2.25, true);
    expect(r.ok && r.lance.tipo === 'geometrico' && r.lance.pontoVante.inclinacaoGraus).toBe(3);
  });

  it('fecha ao instalar sobre a RN final (com tolerância de posicionamento) e encerra', () => {
    const l = novo();
    l.instalar(90, 0, true);
    l.instalar(170, 0, true);
    const r = l.instalar(250 - TOLERANCIA_RN_M / 2, 0, true);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lance.pontoVante).toMatchObject({ nome: 'RN-B', x: 250 });
    expect(r.fechamento).not.toBeNull();
    expect(l.resultado?.situacao).toBe('aprovado');
    expect(l.resultado?.kKm).toBeCloseTo(0.24, 2);
    expect(l.instalar(260, 0, true)).toEqual({ ok: false, regra: 'encerrado' });
  });

  it('recomeça a seção na RN inicial (levantamento rejeitado — FR-017c)', () => {
    const l = novo();
    l.instalar(90, 0, true);
    l.reiniciarSecao();
    expect(l.lances).toHaveLength(0);
    expect(l.re).toMatchObject({ nome: 'RN-A', x: 10 });
    expect(l.tentativa).toBe(2);
    expect(l.resultado).toBeNull();
  });

  it('é determinístico com a mesma semente', () => {
    const a = novo(42);
    const b = novo(42);
    for (const x of [90, 170, 250]) {
      a.instalar(x, 0, true);
      b.instalar(x, 0, true);
    }
    expect(a.resultado).toEqual(b.resultado);
  });
});

describe('levantamento com abismo: nivelamento trigonométrico (spec 003)', () => {
  const comAbismo = new Perfil([
    {
      vertices: [
        [0, 100],
        [100, 100],
      ],
    },
    {
      vertices: [
        [106, 101],
        [300, 101],
      ],
    },
  ]);
  const novoTrig = () =>
    new Levantamento({
      terreno: { perfil: comAbismo, obstaculos: [], obstrucoes: [] },
      regras,
      rnInicial: { id: 'RN-A', x: 10, cota: 100 },
      rnFinal: { id: 'RN-B', x: 200, cota: 101 },
      abismos: [{ id: 'abismo-1', x0: 100, x1: 106 }],
      semente: 3,
      vCorrerPxQ: 2.25,
    });

  it('a faixa geométrica para no abismo; a troca só vale perto dele (FR-003)', () => {
    const l = novoTrig();
    expect(Math.max(...l.faixa.intervalos.map((i) => i.x1))).toBeLessThanOrEqual(100);
    expect(l.trocarEquipamento(50)).toEqual({ ok: false, regra: 'longeDoAbismo' });
    l.instalar(60, 0, true);
    l.instalar(98, 0, true);
    expect(l.abismoAFrente()?.id).toBe('abismo-1');
    expect(l.trocarEquipamento(95)).toEqual({ ok: true, modo: 'prisma' });
    expect(l.instalar(99, 0, true)).toEqual({ ok: false, regra: 'modoPrisma' });
    expect(l.zonaAlvo!.intervalos[0]!.x0).toBeCloseTo(106, 6);
    expect(l.trocarEquipamento(95)).toEqual({ ok: true, modo: 'mira' });
    expect(l.zonaAlvo).toBeNull();
  });

  it('mede o desnível pelo prisma, troca as miras e segue até fechar com paridade por trechos (FR-008, FR-010)', () => {
    const l = novoTrig();
    l.instalar(60, 0, true);
    l.instalar(98, 0, true);
    const miraNoPm = l.re.miraId;
    const bastao = l.aljava;
    l.trocarEquipamento(95);
    expect(l.avaliarPrisma(103)).toBe('abismo');
    expect(l.avaliarPrisma(120)).toBeNull();
    expect(l.medirTrigonometrico(103)).toEqual({ ok: false, regra: 'abismo' });
    const r = l.medirTrigonometrico(120);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lance.tipo).toBe('trigonometrico');
    expect(r.lance.desnivelM).toBeCloseTo(1, 2);
    expect(l.modo).toBe('mira');
    expect(l.re).toMatchObject({ nome: 'PM3', x: 120, miraId: bastao });
    expect(l.aljava).toBe(miraNoPm);
    expect(l.faixa.xRe).toBe(120);
    l.instalar(160, 0, true);
    const f = l.instalar(200, 0, true);
    expect(f.ok && f.fechamento?.situacao).toBe('aprovado');
    expect(l.lances.map((x) => x.tipo)).toEqual([
      'geometrico',
      'geometrico',
      'trigonometrico',
      'geometrico',
      'geometrico',
    ]);
    expect(l.paridadeOk).toBe(true);
    expect(l.extensaoKm).toBeGreaterThan(0.18);
  });

  it('a fase só com plataforma (sem abismo à frente) não troca de equipamento', () => {
    expect(novo().trocarEquipamento(60)).toEqual({ ok: false, regra: 'longeDoAbismo' });
  });

  it('perturbação de PM (spec 005 FR-004): soma 5–30 mm uma vez por ré e marca alerta na caderneta (geométrico e trigonométrico)', () => {
    const l = novo(11);
    const erroMm = l.perturbarRe();
    expect(erroMm).not.toBeNull();
    expect(erroMm!).toBeGreaterThanOrEqual(5);
    expect(erroMm!).toBeLessThanOrEqual(30);
    // Segunda batida na mesma mira não acumula erro.
    expect(l.perturbarRe()).toBeNull();
    const r = l.instalar(90, 0, true);
    expect(r.ok).toBe(true);
    if (r.ok && r.lance.tipo === 'geometrico') {
      expect(r.lance.pontoRe.perturbacaoMm).toBeCloseTo(erroMm!, 6);
      expect(r.lance.alertas).toContain('perturbado');
    }

    // No trigonométrico também propaga o erro e o alerta na caderneta.
    const lt = novoTrig();
    lt.instalar(60, 0, true);
    lt.instalar(98, 0, true);
    const eTrig = lt.perturbarRe();
    expect(eTrig).not.toBeNull();
    lt.trocarEquipamento(95);
    const m = lt.medirTrigonometrico(120);
    expect(m.ok && m.lance.tipo === 'trigonometrico' && m.lance.alertas).toEqual(['perturbado']);
  });
});
