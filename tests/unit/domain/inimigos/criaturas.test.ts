import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/inimigos.json' with { type: 'json' };
import {
  criaturasDaFase,
  ESTADOS_CRIATURA,
  passoCriaturas,
  type ContextoPassoCriaturas,
  type JogadorCriaturas,
} from '../../../../src/domain/inimigos/criaturas.ts';
import { aplicarEpi, criarEstadoEpi, type EstadoEpi } from '../../../../src/domain/inimigos/epi.ts';
import { carregarParametrosInimigos } from '../../../../src/domain/inimigos/parametros.ts';
import { criarMundo } from '../../../../src/domain/terreno/mundo.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const params = carregarParametrosInimigos(arquivo);
const DT = 1 / 60;

const perfilComAbismo = new Perfil([
  {
    vertices: [
      [0, 100],
      [60, 100],
    ],
  },
  {
    vertices: [
      [66, 100],
      [120, 100],
    ],
  },
]);

function criarAmbiente(plataformas: { x: number; zTopo: number; largura: number; altura: number }[] = []) {
  return criarMundo({
    perfil: perfilComAbismo,
    plataformas: plataformas.map((pl) => ({ ...pl, tipo: 'solida' as const })),
    limites: { xMin: 0, xMax: 120, zQueda: 92 },
    zRef: 114,
  });
}

const jogadorBase = (parcial: Partial<JogadorCriaturas> = {}): JogadorCriaturas => ({
  xM: 5,
  zM: 100,
  vyPxQ: 0,
  noChao: true,
  direcao: 1,
  correndo: false,
  emDisparada: false,
  ...parcial,
});

function ctx(
  parcial: Omit<Partial<ContextoPassoCriaturas>, 'jogador'> & {
    jogador?: Partial<JogadorCriaturas>;
    epi?: EstadoEpi;
  } = {},
): ContextoPassoCriaturas {
  const mundo = parcial.mundo ?? criarAmbiente();
  return {
    dtS: parcial.dtS ?? DT,
    mundo,
    perfil: parcial.perfil ?? perfilComAbismo,
    jogador: jogadorBase(parcial.jogador),
    epi: parcial.epi ?? criarEstadoEpi(),
    xMiraRe: parcial.xMiraRe ?? 10,
    xFrenteColapso: parcial.xFrenteColapso ?? null,
  };
}

describe('SC-001 e Princípio VII: 0 estados de morte', () => {
  it('os estados possíveis de criatura não incluem morte', () => {
    expect(ESTADOS_CRIATURA).toEqual(['ativa', 'enrolada', 'rolando', 'carregada', 'fugindo', 'inativa']);
    for (const estado of ESTADOS_CRIATURA) {
      expect(estado).not.toMatch(/mort/i);
    }
  });
});

describe('US1 — Pisão e afugentamento (quero-quero e dano lateral)', () => {
  it('quero-quero faz rasante ao aproximar; pisar nele o afugenta voando e gera pisão (US1.1)', () => {
    const lista = criaturasDaFase([{ tipo: 'quero-quero', x: 30 }], perfilComAbismo, params);
    expect(lista).toHaveLength(1);
    const ave = lista[0]!;
    // Romário se aproxima: quero-quero entra em rasante e registra encontro.
    let evs = passoCriaturas(lista, ctx({ jogador: { xM: 24, zM: 100 } }), params);
    expect(evs.some((e) => e.tipo === 'encontro' && e.especie === 'quero-quero')).toBe(true);
    for (let i = 0; i < 30; i++) passoCriaturas(lista, ctx({ jogador: { xM: 24, zM: 100 } }), params);
    expect(ave.subestado).not.toBe('pousado');

    // Romário cai sobre o quero-quero: pisão + afugentamento (voa para longe).
    evs = passoCriaturas(
      lista,
      ctx({ jogador: { xM: ave.x, zM: ave.z + 0.5, vyPxQ: 2.5, noChao: false } }),
      params,
    );
    expect(evs.some((e) => e.tipo === 'pisao' && e.especie === 'quero-quero')).toBe(true);
    expect(evs.some((e) => e.tipo === 'afugentou' && e.causa === 'pisao')).toBe(true);
    expect(ave.estado).toBe('fugindo');

    // Após o tempo de fuga, fica inativa (fora da tela), nunca morta.
    for (let i = 0; i < 120; i++) passoCriaturas(lista, ctx(), params);
    expect(ave.estado).toBe('inativa');
  });

  it('contato lateral com inimigo ativo causa derrota sem perneira e absorção com perneira (US1.2, US4.2)', () => {
    const lista = criaturasDaFase([{ tipo: 'formigueiro', x: 20 }], perfilComAbismo, params);
    const semEpi = criarEstadoEpi();
    const ev1 = passoCriaturas(lista, ctx({ jogador: { xM: 20, zM: 100 }, epi: semEpi }), params);
    expect(ev1).toContainEqual({
      tipo: 'dano',
      criaturaId: 'criatura-0',
      especie: 'formigueiro',
      resultado: 'derrota',
    });

    const comPerneira = criarEstadoEpi();
    aplicarEpi(comPerneira, 'perneira', params);
    const ev2 = passoCriaturas(lista, ctx({ jogador: { xM: 20, zM: 100 }, epi: comPerneira }), params);
    expect(ev2).toContainEqual({
      tipo: 'dano',
      criaturaId: 'criatura-0',
      especie: 'formigueiro',
      resultado: 'absorvido',
    });
    expect(comPerneira.perneira).toBe(false);
    expect(comPerneira.invulneravelRestanteS).toBe(2);
  });
});

describe('US2 — Tatu-bola: patrulha, enrolar, chutar, quicar, carregar e perturbar mira', () => {
  it('anda e vira na borda do abismo; pisado enrola por 8 s e depois foge para a toca (US2.1)', () => {
    const lista = criaturasDaFase(
      [{ tipo: 'tatu-bola', x: 59.4, props: { direcao: 1 } }],
      perfilComAbismo,
      params,
    );
    const tatu = lista[0]!;
    for (let i = 0; i < 30; i++) passoCriaturas(lista, ctx(), params);
    // Virou antes da lacuna em x = 60.
    expect(tatu.direcao).toBe(-1);
    expect(tatu.x).toBeLessThan(60);

    // Pisão enrola o tatu-bola.
    const ev = passoCriaturas(
      lista,
      ctx({ jogador: { xM: tatu.x, zM: 100.4, vyPxQ: 2.0, noChao: false } }),
      params,
    );
    expect(ev.some((e) => e.tipo === 'pisao' && e.especie === 'tatu-bola')).toBe(true);
    expect(tatu.estado).toBe('enrolada');

    // Após 8 s parado, desenrola e foge para a toca sem ferir Romário.
    passoCriaturas(lista, ctx({ dtS: 8.1, jogador: { xM: tatu.x, zM: 100 } }), params);
    expect(tatu.estado).toBe('fugindo');
  });

  it('chutado rola, afugenta outros inimigos, perturba a mira de ré, quica em parede e foge na borda de abismo (US2.2, US2.3, FR-003)', () => {
    const mundo = criarAmbiente([{ x: 18, zTopo: 102, largura: 1, altura: 2 }]); // parede em x = 18..19
    const lista = criaturasDaFase(
      [
        { tipo: 'tatu-bola', x: 35 },
        { tipo: 'quero-quero', x: 24 },
      ],
      perfilComAbismo,
      params,
    );
    const tatu = lista[0]!;
    const ave = lista[1]!;
    // Enrola o tatu.
    passoCriaturas(lista, ctx({ mundo, jogador: { xM: 35, zM: 100.4, vyPxQ: 2, noChao: false } }), params);
    expect(tatu.estado).toBe('enrolada');

    // Romário encosta pela direita -> chuta para a esquerda (direção -1).
    const evChute = passoCriaturas(
      lista,
      ctx({ mundo, jogador: { xM: 35.3, zM: 100, direcao: -1 } }),
      params,
    );
    expect(evChute).toContainEqual({ tipo: 'chuteTatu', criaturaId: tatu.id, direcao: -1 });
    expect(tatu.estado).toBe('rolando');

    // Rolando para a esquerda: passa pelo quero-quero (x=30, afugenta), pela mira de ré (x=25, perturba) e quica na parede (x=19).
    const acumulados = [];
    for (let i = 0; i < 150; i++) {
      acumulados.push(...passoCriaturas(lista, ctx({ mundo, xMiraRe: 25 }), params));
    }
    expect(ave.estado === 'fugindo' || ave.estado === 'inativa').toBe(true);
    expect(acumulados).toContainEqual({
      tipo: 'afugentou',
      criaturaId: ave.id,
      especie: 'quero-quero',
      causa: 'tatu',
    });
    expect(acumulados).toContainEqual({
      tipo: 'perturbouPm',
      criaturaId: tatu.id,
      causa: 'tatu-bola',
      xMira: 25,
    });
    // Quicou na parede em x = 19 e passou a rolar para a direita!
    expect(tatu.direcao).toBe(1);

    // Continua rolando até a borda do abismo em x = 60 -> foge (nunca cai morto, edge case 2).
    for (let i = 0; i < 300; i++) passoCriaturas(lista, ctx({ mundo, xMiraRe: 25 }), params);
    expect(tatu.estado === 'fugindo' || tatu.estado === 'inativa').toBe(true);
  });

  it('com luvas de raspa e botão correr segurado, Romário carrega e arremessa o tatu enrolado (US2.4)', () => {
    const lista = criaturasDaFase([{ tipo: 'tatu-bola', x: 25 }], perfilComAbismo, params);
    const tatu = lista[0]!;
    const epi = criarEstadoEpi();
    aplicarEpi(epi, 'luvas', params);

    passoCriaturas(lista, ctx({ epi, jogador: { xM: 25, zM: 100.4, vyPxQ: 2, noChao: false } }), params);
    expect(tatu.estado).toBe('enrolada');

    // Encosta segurando correr: pega o tatu.
    const evPegar = passoCriaturas(
      lista,
      ctx({ epi, jogador: { xM: 25, zM: 100, correndo: true, direcao: 1 } }),
      params,
    );
    expect(evPegar).toContainEqual({ tipo: 'pegouTatu', criaturaId: tatu.id });
    expect(tatu.estado).toBe('carregada');

    // Anda carregando: o tatu acompanha Romário.
    passoCriaturas(lista, ctx({ epi, jogador: { xM: 32, zM: 100, correndo: true, direcao: 1 } }), params);
    expect(tatu.x).toBeGreaterThan(32);

    // Solta correr: arremessa à frente!
    const evSoltar = passoCriaturas(
      lista,
      ctx({ epi, jogador: { xM: 32, zM: 100, correndo: false, direcao: 1 } }),
      params,
    );
    expect(evSoltar).toContainEqual({ tipo: 'arremessouTatu', criaturaId: tatu.id, direcao: 1 });
    expect(tatu.estado).toBe('rolando');
    expect(tatu.direcao).toBe(1);
  });
});

describe('US3 — Saci (redemoinho): perturba PM ou dissipa em disparada', () => {
  it('avança até a mira de ré, perturba o PM e some; não é pisável nem tira vida (US3.1)', () => {
    const lista = criaturasDaFase([{ tipo: 'saci', x: 22 }], perfilComAbismo, params);
    const saci = lista[0]!;
    // Pular sobre o Saci sem disparada não o pisa nem causa dano.
    const evPulo = passoCriaturas(
      lista,
      ctx({ xMiraRe: 18, jogador: { xM: 22, zM: 100.4, vyPxQ: 2, noChao: false } }),
      params,
    );
    expect(evPulo.some((e) => e.tipo === 'pisao' || e.tipo === 'dano')).toBe(false);
    expect(saci.estado).toBe('ativa');

    const evs = [];
    for (let i = 0; i < 160; i++) {
      evs.push(...passoCriaturas(lista, ctx({ xMiraRe: 18, jogador: { xM: 26, zM: 100 } }), params));
    }
    expect(evs).toContainEqual({
      tipo: 'perturbouPm',
      criaturaId: saci.id,
      causa: 'saci',
      xMira: 18,
    });
    expect(saci.estado === 'fugindo' || saci.estado === 'inativa').toBe(true);
  });

  it('atravessar o redemoinho em disparada o dissipa antes de alcançar a mira (US3.2)', () => {
    const lista = criaturasDaFase([{ tipo: 'saci', x: 25 }], perfilComAbismo, params);
    const saci = lista[0]!;
    const ev = passoCriaturas(
      lista,
      ctx({
        xMiraRe: 15,
        jogador: { xM: 25, zM: 100, correndo: true, emDisparada: true },
      }),
      params,
    );
    expect(ev).toContainEqual({
      tipo: 'afugentou',
      criaturaId: saci.id,
      especie: 'saci',
      causa: 'disparada',
    });
    expect(saci.estado).toBe('fugindo');
  });
});

describe('US4 e FR-001 — Pernilongos, marimbondos, Boitatá, Mula-sem-cabeça e frente de colapso', () => {
  it('pernilongos e marimbondos perseguem e dão dano sem repelente, mas fogem com repelente (US4.3, US4.4)', () => {
    const lista = criaturasDaFase(
      [
        { tipo: 'pernilongos', x: 25 },
        { tipo: 'marimbondos', x: 40 },
      ],
      perfilComAbismo,
      params,
    );
    const [pern, marim] = lista;
    // Sem repelente: pernilongos se aproximam de Romário em x = 20.
    for (let i = 0; i < 60; i++) passoCriaturas(lista, ctx({ jogador: { xM: 20, zM: 100 } }), params);
    expect(pern!.x).toBeLessThan(25);

    // Com repelente: ambos se afastam de Romário e não causam dano mesmo sobrepostos.
    const epi = criarEstadoEpi();
    aplicarEpi(epi, 'repelente', params);
    const xAntes = pern!.x;
    const ev = passoCriaturas(lista, ctx({ epi, dtS: 0.5, jogador: { xM: pern!.x - 0.1, zM: 100 } }), params);
    expect(ev.some((e) => e.tipo === 'dano')).toBe(false);
    expect(pern!.x).toBeGreaterThan(xAntes);

    const evM = passoCriaturas(
      lista,
      ctx({ epi, dtS: 0.5, jogador: { xM: marim!.x - 0.2, zM: 101 } }),
      params,
    );
    expect(evM.some((e) => e.tipo === 'dano')).toBe(false);
    expect(marim!.x).toBeGreaterThan(40);
  });

  it('Boitatá patrulha em trajetória ondulada e Mula-sem-cabeça foge após concluir suas investidas (FR-001)', () => {
    const lista = criaturasDaFase(
      [
        { tipo: 'boitata', x: 30 },
        { tipo: 'mula-sem-cabeca', x: 85 },
      ],
      perfilComAbismo,
      params,
    );
    const [boitata, mula] = lista;
    const zs = new Set<number>();
    for (let i = 0; i < 60; i++) {
      passoCriaturas(lista, ctx({ jogador: { xM: 80, zM: 100 } }), params);
      zs.add(Math.round(boitata!.z * 100));
    }
    expect(zs.size).toBeGreaterThan(3);

    // Simula tempo suficiente para as 3 investidas da Mula-sem-cabeça (sem tocar nela, pulando alto).
    const evs = [];
    for (let i = 0; i < 600; i++) {
      evs.push(...passoCriaturas(lista, ctx({ jogador: { xM: 80, zM: 104 } }), params));
    }
    expect(evs).toContainEqual({
      tipo: 'afugentou',
      criaturaId: mula!.id,
      especie: 'mula-sem-cabeca',
      causa: 'sobreviveu',
    });
    expect(mula!.estado === 'fugindo' || mula!.estado === 'inativa').toBe(true);
  });

  it('criaturas alcançadas pela frente de colapso fogem (nunca morrem)', () => {
    const lista = criaturasDaFase([{ tipo: 'tatu-bola', x: 15 }], perfilComAbismo, params);
    passoCriaturas(lista, ctx({ xFrenteColapso: 14.8 }), params);
    expect(lista[0]!.estado).toBe('fugindo');
  });

  it('marimbondos perseguem ao aproximar e voltam à casa quando Romário se afasta; tatu carregado afugenta inimigo e bola rolando para ao pisar', () => {
    const mundoComBarreira = criarMundo({
      perfil: perfilComAbismo,
      plataformas: [],
      limites: { xMin: 0, xMax: 120, zQueda: 92 },
      zRef: 114,
      barreiras: [{ id: 'b1', x: 50 }],
    });
    const lista = criaturasDaFase(
      [
        { tipo: 'marimbondos', x: 30 },
        { tipo: 'tatu-bola', x: 40 },
        { tipo: 'quero-quero', x: 44 },
      ],
      perfilComAbismo,
      params,
    );
    const [marim, tatu, ave] = lista;
    // Aproxima da casa: enxame sai e persegue.
    for (let i = 0; i < 40; i++) passoCriaturas(lista, ctx({ jogador: { xM: 26, zM: 100 } }), params);
    expect(marim!.x).toBeLessThan(30);
    // Afasta bastante: enxame volta à casa.
    for (let i = 0; i < 180; i++) passoCriaturas(lista, ctx({ jogador: { xM: 2, zM: 100 } }), params);
    expect(marim!.subestado).toBe('espreita');

    // Enrola o tatu, carrega com luvas e encosta o tatu carregado na ave -> ambos fogem!
    const epi = criarEstadoEpi();
    aplicarEpi(epi, 'luvas', params);
    passoCriaturas(lista, ctx({ epi, jogador: { xM: tatu!.x, zM: 100.4, vyPxQ: 2, noChao: false } }), params);
    passoCriaturas(
      lista,
      ctx({ epi, jogador: { xM: tatu!.x, zM: 100, correndo: true, direcao: 1 } }),
      params,
    );
    expect(tatu!.estado).toBe('carregada');
    const evChoque = passoCriaturas(
      lista,
      ctx({ epi, jogador: { xM: ave!.x - 0.4, zM: 100, correndo: true, direcao: 1 } }),
      params,
    );
    expect(evChoque.some((e) => e.tipo === 'afugentou' && e.causa === 'tatu')).toBe(true);

    // Bola rolando contra barreira quica, e pisão sobre bola rolando volta a enrolá-la parada.
    const lista2 = criaturasDaFase([{ tipo: 'tatu-bola', x: 48 }], perfilComAbismo, params);
    const t2 = lista2[0]!;
    passoCriaturas(
      lista2,
      ctx({ mundo: mundoComBarreira, jogador: { xM: 48, zM: 100.4, vyPxQ: 2, noChao: false } }),
      params,
    );
    passoCriaturas(
      lista2,
      ctx({ mundo: mundoComBarreira, jogador: { xM: 47.7, zM: 100, direcao: 1 } }),
      params,
    );
    expect(t2.estado).toBe('rolando');
    for (let i = 0; i < 30; i++) passoCriaturas(lista2, ctx({ mundo: mundoComBarreira }), params);
    expect(t2.direcao).toBe(-1); // quicou na barreira em x = 50
    passoCriaturas(
      lista2,
      ctx({ mundo: mundoComBarreira, jogador: { xM: t2.x, zM: 100.4, vyPxQ: 2, noChao: false } }),
      params,
    );
    expect(t2.estado).toBe('enrolada');
  });
});
