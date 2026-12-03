import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/bestiario.json' with { type: 'json' };
import { criarCriaturas, type Criatura } from '../../../../src/domain/inimigos/criaturas.ts';
import { criarEPI } from '../../../../src/domain/inimigos/epi.ts';
import { interagir, type RomarioInteracao } from '../../../../src/domain/inimigos/interacoes.ts';
import { carregarBestiario } from '../../../../src/domain/inimigos/parametros.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const p = carregarBestiario(arquivo);
const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [100, 100],
    ],
  },
]);
const uma = (tipo: string, x: number, extra: Record<string, unknown> = {}): Criatura =>
  criarCriaturas([{ tipo, x, ...extra }], perfil, p)[0]!;
const rom = (extra: Partial<RomarioInteracao> = {}): RomarioInteracao => ({
  x: 20,
  z: 100,
  zAnterior: 100,
  caindo: false,
  noChao: true,
  disparada: false,
  dir: 1,
  ...extra,
});
const pulandoEm = (c: Criatura, topo: number) =>
  rom({ x: c.x, z: topo - 0.05, zAnterior: topo + 0.05, caindo: true, noChao: false });

describe('pisão e contato (US1, FR-002)', () => {
  it('pisar no quero-quero o faz fugir voando; Romário quica', () => {
    const q = uma('queroquero', 20);
    const ev = interagir([q], pulandoEm(q, 100.6), criarEPI(), false, perfil, p);
    expect(ev).toEqual([{ tipo: 'pisou', id: q.id }]);
    expect(q.estado).toBe('fugindo');
  });

  it('contato lateral com animal ativo é dano', () => {
    const q = uma('queroquero', 20.5);
    expect(interagir([q], rom(), criarEPI(), false, perfil, p)).toEqual([{ tipo: 'dano', id: q.id }]);
    expect(q.estado).toBe('ativa');
  });

  it('sem sobreposição, nada acontece', () => {
    const q = uma('queroquero', 23);
    expect(interagir([q], rom(), criarEPI(), false, perfil, p)).toEqual([]);
  });

  it('saúvas, pernilongos e marimbondos nunca são pisáveis', () => {
    for (const tipo of ['pernilongos', 'marimbondos']) {
      const c = uma(tipo, 20, { z: 101 });
      const ev = interagir([c], pulandoEm(c, 102), criarEPI(), false, perfil, p);
      expect(ev, tipo).toEqual([{ tipo: 'dano', id: c.id }]);
    }
  });

  it('trilha de saúvas: dano só com Romário no chão sobre ela', () => {
    const f = uma('formigueiro', 18, { props: { ate: 24 } });
    expect(interagir([f], rom(), criarEPI(), false, perfil, p)).toEqual([{ tipo: 'dano', id: f.id }]);
    expect(interagir([f], rom({ z: 101.5, noChao: false }), criarEPI(), false, perfil, p)).toEqual([]);
    expect(interagir([f], rom({ x: 30 }), criarEPI(), false, perfil, p)).toEqual([]);
  });

  it('com repelente, pernilongos e marimbondos não ferem (fogem — US4.3)', () => {
    const n = uma('pernilongos', 20, { z: 100.5 });
    const epi = { ...criarEPI(), repelenteS: 5 };
    expect(interagir([n], rom(), epi, false, perfil, p)).toEqual([]);
  });

  it('criaturas fugindo, ocultas ou fora de cena não interagem', () => {
    const q = uma('queroquero', 20);
    q.estado = 'fugindo';
    const s = uma('saci', 20);
    expect(interagir([q, s], rom(), criarEPI(), false, perfil, p)).toEqual([]);
  });
});

describe('tatu-bola (US2, FR-003)', () => {
  it('pisado, enrola', () => {
    const t = uma('tatu', 20);
    expect(interagir([t], pulandoEm(t, 100.55), criarEPI(), false, perfil, p)).toEqual([
      { tipo: 'pisou', id: t.id },
    ]);
    expect(t.estado).toBe('enrolada');
  });

  it('encostar na bola parada a chuta para o lado oposto, sem dano', () => {
    const t = uma('tatu', 20.6);
    t.estado = 'enrolada';
    expect(interagir([t], rom({ x: 20 }), criarEPI(), false, perfil, p)).toEqual([
      { tipo: 'chutou', id: t.id },
    ]);
    expect(t).toMatchObject({ estado: 'rolando', dir: 1 });
    const u = uma('tatu', 19.4);
    u.estado = 'enrolada';
    interagir([u], rom({ x: 20 }), criarEPI(), false, perfil, p);
    expect(u.dir).toBe(-1);
  });

  it('pisar na bola parada também a chuta (na direção de Romário) e quica', () => {
    const t = uma('tatu', 20);
    t.estado = 'enrolada';
    const ev = interagir([t], { ...pulandoEm(t, 100.55), dir: -1 }, criarEPI(), false, perfil, p);
    expect(ev).toEqual([
      { tipo: 'pisou', id: t.id },
      { tipo: 'chutou', id: t.id },
    ]);
    expect(t).toMatchObject({ estado: 'rolando', dir: -1 });
  });

  it('a bola rolando não fere; pisar nela a faz parar', () => {
    const t = uma('tatu', 20.5);
    t.estado = 'rolando';
    expect(interagir([t], rom(), criarEPI(), false, perfil, p)).toEqual([]);
    expect(interagir([t], pulandoEm(t, 100.55), criarEPI(), false, perfil, p)).toEqual([
      { tipo: 'pisou', id: t.id },
    ]);
    expect(t.estado).toBe('enrolada');
  });

  it('com luvas e correr segurado, pega a bola; ao soltar, arremessa (US2.4)', () => {
    const t = uma('tatu', 20.5);
    t.estado = 'enrolada';
    const epi = { ...criarEPI(), luvas: true };
    expect(interagir([t], rom(), epi, true, perfil, p)).toEqual([{ tipo: 'pegou', id: t.id }]);
    expect(t.estado).toBe('carregada');
    expect(epi.carregando).toBe(t.id);
    // Segurando: continua nas mãos.
    expect(interagir([t], rom(), epi, true, perfil, p)).toEqual([]);
    const ev = interagir([t], rom({ dir: -1 }), epi, false, perfil, p);
    expect(ev).toEqual([{ tipo: 'arremessou', id: t.id }]);
    expect(t).toMatchObject({ estado: 'rolando', dir: -1 });
    expect(epi.carregando).toBeNull();
  });

  it('sem luvas, correr segurado só chuta', () => {
    const t = uma('tatu', 20.5);
    t.estado = 'enrolada';
    expect(interagir([t], rom(), criarEPI(), true, perfil, p)).toEqual([{ tipo: 'chutou', id: t.id }]);
  });
});

describe('Saci (US3)', () => {
  it('não fere e não é alvo de pisão; em disparada, Romário o dissipa', () => {
    const s = uma('saci', 20);
    s.estado = 'ativa';
    expect(interagir([s], rom(), criarEPI(), false, perfil, p)).toEqual([]);
    expect(interagir([s], pulandoEm(s, 102), criarEPI(), false, perfil, p)).toEqual([]);
    expect(interagir([s], rom({ disparada: true }), criarEPI(), false, perfil, p)).toEqual([
      { tipo: 'dissipou', id: s.id },
    ]);
    expect(s.estado).toBe('dissipada');
  });
});

describe('janela de graça do chute (robustez)', () => {
  it('logo após enrolar o tatu, tocar na bola ainda não a chuta', () => {
    const t = uma('tatu', 20);
    interagir([t], pulandoEm(t, 100.55), criarEPI(), false, perfil, p);
    expect(t.estado).toBe('enrolada');
    expect(t.gracaS).toBeGreaterThan(0);
    // No quadro seguinte Romário ainda sobe, tocando a bola.
    expect(interagir([t], rom({ x: 20, z: 100.4, noChao: false }), criarEPI(), false, perfil, p)).toEqual([]);
    expect(t.estado).toBe('enrolada');
    t.gracaS = 0;
    expect(interagir([t], rom({ x: 20, z: 100.4, noChao: false }), criarEPI(), false, perfil, p)).toEqual([
      { tipo: 'chutou', id: t.id },
    ]);
  });

  it('a bola arremessada não é parada pelo próprio arremessador', () => {
    const t = uma('tatu', 20.5);
    t.estado = 'enrolada';
    const epi = criarEPI();
    epi.luvas = true;
    interagir([t], rom(), epi, true, perfil, p);
    expect(t.estado).toBe('carregada');
    interagir([t], rom(), epi, false, perfil, p);
    expect(t.estado).toBe('rolando');
    expect(t.gracaS).toBeGreaterThan(0);
    // Romário pula logo em seguida sobre a bola: nada acontece durante a graça.
    expect(interagir([t], pulandoEm(t, 100.55), epi, false, perfil, p)).toEqual([]);
    expect(t.estado).toBe('rolando');
  });

  it('depois da graça, pisar na bola parada ainda a chuta (comportamento anterior)', () => {
    const t = uma('tatu', 20);
    t.estado = 'enrolada';
    t.gracaS = 0;
    const ev = interagir([t], { ...pulandoEm(t, 100.55), dir: -1 }, criarEPI(), false, perfil, p);
    expect(ev).toEqual([
      { tipo: 'pisou', id: t.id },
      { tipo: 'chutou', id: t.id },
    ]);
  });
});

describe('Boitatá e Mula-sem-cabeça (nunca pisáveis)', () => {
  it.each(['boitata', 'mula'])('%s fere no contato, até com pisão, e nunca é afugentado por ele', (tipo) => {
    const c = uma(tipo, 20);
    const b = { z1: c.z + p.criaturas[tipo as 'boitata' | 'mula'].altura };
    const ev = interagir([c], pulandoEm(c, b.z1), criarEPI(), false, perfil, p);
    expect(ev).toEqual([{ tipo: 'dano', id: c.id }]);
    expect(c.estado).toBe('ativa');
  });

  it.each(['boitata', 'mula'])('o repelente não protege contra %s', (tipo) => {
    const c = uma(tipo, 20);
    const epi = criarEPI();
    epi.repelenteS = 10;
    expect(interagir([c], rom({ x: c.x, z: c.z }), epi, false, perfil, p)).toEqual([
      { tipo: 'dano', id: c.id },
    ]);
  });
});
