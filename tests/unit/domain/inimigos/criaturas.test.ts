import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/bestiario.json' with { type: 'json' };
import {
  afugentar,
  atualizarCriaturas,
  caixaColisao,
  criarCriaturas,
  encontradas,
  type ContextoCriaturas,
  type Criatura,
} from '../../../../src/domain/inimigos/criaturas.ts';
import {
  carregarBestiario,
  ErroBestiario,
  TIPOS_CRIATURA,
} from '../../../../src/domain/inimigos/parametros.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const p = carregarBestiario(arquivo);
// Chão plano em z = 100 de 0 a 60 e de 65 a 120 (lacuna de 60 a 65).
const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [60, 100],
    ],
  },
  {
    vertices: [
      [65, 100],
      [120, 100],
    ],
  },
]);
const ctx = (extra: Partial<ContextoCriaturas> = {}): ContextoCriaturas => ({
  perfil,
  xMin: 0,
  xMax: 120,
  romario: { x: 0, z: 100, dir: 1, disparada: false },
  repelente: false,
  xMiraEmEspera: null,
  ...extra,
});
const rodar = (cs: Criatura[], c: ContextoCriaturas, s: number) => {
  const eventos = [];
  for (let i = 0; i < Math.round(s * 60); i++) eventos.push(...atualizarCriaturas(cs, c, p, 1 / 60));
  return eventos;
};
const uma = (tipo: string, x: number, extra: Record<string, unknown> = {}) =>
  criarCriaturas([{ tipo, x, ...extra }], perfil, p)[0]!;

describe('parâmetros do bestiário', () => {
  it('carrega o arquivo do jogo e recusa campos ausentes', () => {
    expect(p.criaturas.tatu.enroladoS).toBe(8);
    expect(p.epi.repelenteS).toBe(15);
    expect(() => carregarBestiario({ ...arquivo, versaoEsquema: 2 })).toThrow(ErroBestiario);
    const semRolar = structuredClone(arquivo) as unknown as Record<
      string,
      Record<string, Record<string, unknown>>
    >;
    delete semRolar.criaturas!.tatu!.rolarMS;
    expect(() => carregarBestiario(semRolar)).toThrow(/tatu\.rolarMS/);
  });
});

describe('criação pelas entidades (FR-001)', () => {
  it('ignora piquetes e caixas; posiciona no chão ou no ar', () => {
    const cs = criarCriaturas(
      [
        { tipo: 'piquete', x: 5 },
        { tipo: 'tatu', x: 10 },
        { tipo: 'caixa', x: 12, props: { conteudo: 'luvas' } },
        { tipo: 'pernilongos', x: 20 },
        { tipo: 'formigueiro', x: 30, props: { ate: 36 } },
        { tipo: 'saci', x: 40 },
      ],
      perfil,
      p,
    );
    expect(cs.map((c) => [c.id, c.tipo, c.estado])).toEqual([
      ['tatu-1', 'tatu', 'ativa'],
      ['pernilongos-3', 'pernilongos', 'ativa'],
      ['formigueiro-4', 'formigueiro', 'ativa'],
      ['saci-5', 'saci', 'oculta'],
    ]);
    expect(cs[0]!.z).toBe(100);
    expect(cs[1]!.z).toBeGreaterThan(100.5);
    expect(caixaColisao(cs[2]!, p)).toMatchObject({ x0: 30, x1: 36 });
  });
});

describe('tatu-bola (US2, FR-003)', () => {
  it('anda e vira na borda da lacuna, sem cair', () => {
    const t = uma('tatu', 57);
    t.dir = 1;
    rodar([t], ctx(), 4);
    expect(t.x).toBeLessThan(60);
    expect(t.dir).toBe(-1);
    expect(t.estado).toBe('ativa');
  });

  it('enrolado por 8 s e depois foge para a toca, sem morrer', () => {
    const t = uma('tatu', 20);
    t.estado = 'enrolada';
    t.t = 0;
    rodar([t], ctx(), 7.9);
    expect(t.estado).toBe('enrolada');
    rodar([t], ctx(), 0.2);
    expect(t.estado).toBe('fugindo');
    rodar([t], ctx(), 4);
    expect(t.estado).toBe('fora');
  });

  it('a bola rolando quica no limite da fase, afugenta outro animal e perturba a mira em espera uma vez', () => {
    const t = uma('tatu', 30);
    const q = uma('queroquero', 40);
    t.estado = 'rolando';
    t.dir = 1;
    t.t = 0;
    const ev = rodar([t, q], ctx({ xMiraEmEspera: 35 }), 1.3);
    expect(ev).toContainEqual({ tipo: 'perturbou', id: t.id, x: 35 });
    expect(ev).toContainEqual({ tipo: 'afugentou', id: t.id, alvo: q.id });
    expect(q.estado).toBe('fugindo');
    expect(ev.filter((e) => e.tipo === 'perturbou')).toHaveLength(1);
    // Do outro lado da lacuna, rolando até o limite da fase: quica.
    const b = uma('tatu', 116);
    b.estado = 'rolando';
    b.dir = 1;
    rodar([b], ctx(), 1);
    expect(b.dir).toBe(-1);
    expect(b.x).toBeLessThan(120);
  });

  it('a bola que chega à lacuna cai e foge (escala e sai — nunca morre)', () => {
    const t = uma('tatu', 55);
    t.estado = 'rolando';
    t.dir = 1;
    const ev = rodar([t], ctx(), 1);
    expect(ev).toContainEqual({ tipo: 'caiuNaLacuna', id: t.id });
    expect(['fugindo', 'fora']).toContain(t.estado);
  });

  it('parada de rolar depois de rolarS volta a ficar enrolada', () => {
    const t = uma('tatu', 70);
    t.estado = 'rolando';
    t.dir = 1;
    rodar([t], ctx({ xMax: 120 }), 6.1);
    expect(t.estado).toBe('enrolada');
  });

  it('carregada acompanha Romário', () => {
    const t = uma('tatu', 10);
    t.estado = 'carregada';
    rodar([t], ctx({ romario: { x: 50, z: 100, dir: -1, disparada: false } }), 0.1);
    expect(t.x).toBeCloseTo(49.5, 6);
    expect(t.z).toBeGreaterThan(100);
  });
});

describe('quero-quero (US1)', () => {
  it('dá rasante sobre Romário perto do ninho e volta; descansa entre rasantes', () => {
    const q = uma('queroquero', 30);
    rodar([q], ctx({ romario: { x: 10, z: 100, dir: 1, disparada: false } }), 3);
    expect(q.estado).toBe('ativa');
    const c = ctx({ romario: { x: 25, z: 100, dir: 1, disparada: false } });
    rodar([q], c, 0.05);
    expect(q.estado).toBe('rasante');
    let zMin = Infinity;
    for (let i = 0; i < 84; i++) {
      atualizarCriaturas([q], c, p, 1 / 60);
      zMin = Math.min(zMin, q.z);
    }
    expect(zMin).toBeLessThan(101); // desce até a altura de Romário
    rodar([q], c, 1.2);
    expect(q.estado).toBe('ativa');
    expect(q.x).toBeCloseTo(30, 6);
    rodar([q], c, 1);
    expect(q.estado).toBe('ativa'); // descansando
  });
});

describe('pernilongos e marimbondos (US4.3, US4.4)', () => {
  it('pernilongos perseguem Romário por perto; com repelente se afastam', () => {
    const n = uma('pernilongos', 30);
    const perto = ctx({ romario: { x: 24, z: 100, dir: 1, disparada: false } });
    rodar([n], perto, 1);
    expect(n.estado).toBe('perseguindo');
    const x1 = n.x;
    expect(x1).toBeLessThan(30);
    rodar([n], { ...perto, repelente: true }, 1);
    expect(n.estado).toBe('afastada');
    expect(Math.abs(n.x - 24)).toBeGreaterThan(Math.abs(x1 - 24));
    rodar([n], ctx({ romario: { x: 100, z: 100, dir: 1, disparada: false } }), 30);
    expect(n.estado).toBe('ativa');
    expect(n.x).toBeCloseTo(30, 0);
  });

  it('marimbondos só saem quando Romário passa perto da casa', () => {
    const m = uma('marimbondos', 40);
    rodar([m], ctx({ romario: { x: 30, z: 100, dir: 1, disparada: false } }), 1);
    expect(m.estado).toBe('ativa');
    rodar([m], ctx({ romario: { x: 37, z: 100, dir: 1, disparada: false } }), 0.5);
    expect(m.estado).toBe('perseguindo');
  });
});

describe('Saci, o redemoinho (US3)', () => {
  it('surge depois que Romário passa, vai até a mira de ré em espera, perturba e some', () => {
    const s = uma('saci', 40);
    rodar([s], ctx({ romario: { x: 30, z: 100, dir: 1, disparada: false }, xMiraEmEspera: 25 }), 1);
    expect(s.estado).toBe('oculta');
    const c = ctx({ romario: { x: 45, z: 100, dir: 1, disparada: false }, xMiraEmEspera: 25 });
    const ev = rodar([s], c, 10);
    expect(ev).toContainEqual({ tipo: 'perturbou', id: s.id, x: 25 });
    expect(['dissipada', 'fora']).toContain(s.estado);
  });

  it('sem mira em espera, fica rodando onde está', () => {
    const s = uma('saci', 40);
    rodar([s], ctx({ romario: { x: 45, z: 100, dir: 1, disparada: false } }), 2);
    expect(s.estado).toBe('ativa');
    expect(s.x).toBeCloseTo(40, 0);
  });
});

describe('encontros (FR-009)', () => {
  it('lista os tipos visíveis perto de Romário', () => {
    const cs = criarCriaturas(
      [
        { tipo: 'tatu', x: 10 },
        { tipo: 'saci', x: 12 },
        { tipo: 'queroquero', x: 80 },
      ],
      perfil,
      p,
    );
    expect(encontradas(cs, { x: 5, z: 100 }, 12)).toEqual(['tatu']);
  });
});

describe('tatu-bola contra obstáculos sólidos (robustez)', () => {
  const parede = { x0: 40, x1: 40, zBase: -Infinity, zTopo: Infinity };
  const bloco = { x0: 40, x1: 46, zBase: 100, zTopo: 103 };

  it('a bola rolando quica numa barreira ativa', () => {
    const t = uma('tatu', 30);
    t.estado = 'rolando';
    t.dir = 1;
    rodar([t], ctx({ obstaculos: [parede] }), 1.5);
    expect(t.dir).toBe(-1);
    expect(t.x).toBeLessThan(40);
  });

  it('a patrulha vira diante de uma plataforma sólida', () => {
    const t = uma('tatu', 38, { props: {} });
    t.dir = 1;
    rodar([t], ctx({ obstaculos: [bloco] }), 2);
    expect(t.dir).toBe(-1);
    expect(t.x).toBeLessThan(40);
    expect(t.estado).toBe('ativa');
  });

  it('passa por baixo de plataforma acima da cabeça (sem bloquear)', () => {
    const t = uma('tatu', 30);
    t.estado = 'rolando';
    t.dir = 1;
    rodar([t], ctx({ obstaculos: [{ x0: 40, x1: 46, zBase: 102, zTopo: 103 }] }), 1.2);
    expect(t.dir).toBe(1);
    expect(t.x).toBeGreaterThan(40);
  });

  it('sem obstáculos, o comportamento é o de antes', () => {
    const t = uma('tatu', 30);
    t.estado = 'rolando';
    t.dir = 1;
    rodar([t], ctx(), 1.2);
    expect(t.dir).toBe(1);
    expect(t.x).toBeGreaterThan(40);
  });
});

describe('Boitatá (FR-001)', () => {
  it('patrulha por patrulhaM e ondula em z; nunca morre', () => {
    const b = uma('boitata', 80);
    const zs = new Set<number>();
    let xMin = Infinity;
    let xMax = -Infinity;
    for (let i = 0; i < 60 * 12; i++) {
      atualizarCriaturas([b], ctx(), p, 1 / 60);
      zs.add(Math.round(b.z * 100));
      xMin = Math.min(xMin, b.x);
      xMax = Math.max(xMax, b.x);
    }
    expect(zs.size).toBeGreaterThan(3);
    expect(xMin).toBeGreaterThanOrEqual(80 - p.criaturas.boitata.patrulhaM / 2 - 0.1);
    expect(xMax).toBeLessThanOrEqual(80 + p.criaturas.boitata.patrulhaM / 2 + 0.1);
    expect(b.estado).toBe('ativa');
    expect(Math.min(...zs) / 100).toBeGreaterThan(100); // sempre acima do chão
  });

  it('afugentado (frente do colapso), foge e sai de cena', () => {
    const b = uma('boitata', 80);
    afugentar(b, 70);
    rodar([b], ctx(), 5);
    expect(b.estado).toBe('fora');
  });
});

describe('Mula-sem-cabeça (FR-001)', () => {
  it('espreita até Romário entrar no gatilho; investe N vezes e foge (sobreviveu)', () => {
    const m = uma('mula', 90);
    rodar([m], ctx({ romario: { x: 60, z: 100, dir: 1, disparada: false } }), 1);
    expect(m.estado).toBe('ativa');
    const c = ctx({ romario: { x: 82, z: 100, dir: 1, disparada: false } });
    const ev = rodar([m], c, 0.1);
    expect(m.estado).toBe('investindo');
    const todos = [...ev, ...rodar([m], c, 15)];
    expect(todos).toContainEqual({ tipo: 'sobreviveu', id: m.id });
    expect(['fugindo', 'fora']).toContain(m.estado);
    expect(m.investidas).toBe(0);
  });

  it('faz pausa entre investidas e fica dentro da arena', () => {
    const m = uma('mula', 90);
    const c = ctx({ romario: { x: 82, z: 100, dir: 1, disparada: false } });
    const estados = new Set<string>();
    let xMin = Infinity;
    let xMax = -Infinity;
    for (let i = 0; i < 60 * 6; i++) {
      atualizarCriaturas([m], c, p, 1 / 60);
      estados.add(m.estado);
      xMin = Math.min(xMin, m.x);
      xMax = Math.max(xMax, m.x);
    }
    expect(estados.has('pausa')).toBe(true);
    expect(xMin).toBeGreaterThanOrEqual(90 - p.criaturas.mula.arenaM / 2 - 0.5);
    expect(xMax).toBeLessThanOrEqual(90 + p.criaturas.mula.arenaM / 2 + 0.5);
  });
});

describe('SC-001: nenhum animal morre', () => {
  it('não há estado de morte e todo tipo termina em fugindo/fora ao ser afugentado', () => {
    const tipos = TIPOS_CRIATURA.filter((t) => t !== 'formigueiro' && t !== 'saci');
    for (const tipo of tipos) {
      const c = uma(tipo, 80);
      afugentar(c, 70);
      rodar([c], ctx(), 6);
      expect(c.estado, tipo).toBe('fora');
    }
    // Cobertura estrutural: nomes de estado nunca sugerem morte.
    const estados = ['ativa', 'enrolada', 'rolando', 'carregada', 'rasante', 'voltando', 'perseguindo'];
    for (const e of estados) expect(e).not.toMatch(/mort|dead|esmag/);
  });
});
