import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import type { RNDef } from '../../../../src/domain/fase/carregarFase.ts';
import { Levantamento } from '../../../../src/domain/nivelamento/levantamento.ts';
import { carregarRegras, type Regras } from '../../../../src/domain/nivelamento/regras.ts';
import { NivelamentoFase, secoesDaFase } from '../../../../src/domain/nivelamento/secoes.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const regras = carregarRegras(arquivo);
const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [120, 101],
      [500, 101],
    ],
  },
]);
const rns: RNDef[] = [
  { id: 'RN-B', x: 420, cota: 101, tipo: 'final' },
  { id: 'RN-A', x: 10, cota: 100 + 10 / 120, tipo: 'inicial' },
  { id: 'RN-X', x: 200, cota: 101, tipo: 'alternativa' },
  { id: 'RN-M', x: 150, cota: 101, tipo: 'intermediaria' },
];
const terreno = { perfil, obstaculos: [], obstrucoes: [] };
const nova = (r: Regras = regras, retomada?: ConstructorParameters<typeof NivelamentoFase>[0]['retomada']) =>
  new NivelamentoFase({ terreno, regras: r, rns, abismos: [], semente: 7, vCorrerPxQ: 2.25, retomada });

/** Finca sempre no fim da faixa (ou na RN final da seção) até fechar. */
function percorrer(lev: Levantamento): void {
  while (!lev.resultado) {
    const fim = lev.cfg.rnFinal.x;
    const ultimo = lev.faixa.intervalos.at(-1)!;
    const r = lev.instalar(ultimo.x1 >= fim - 1e-6 ? fim : ultimo.x1, 0, true);
    if (!r.ok) throw new Error(r.regra);
  }
}

describe('seções da fase (FR-007)', () => {
  it('RN inicial → intermediárias → final, ordenadas por x; alternativas ficam de fora (006)', () => {
    const s = secoesDaFase(rns);
    expect(s.map((x) => [x.indice, x.rnInicial.id, x.rnFinal.id])).toEqual([
      [0, 'RN-A', 'RN-M'],
      [1, 'RN-M', 'RN-B'],
    ]);
  });

  it('fase sem intermediária tem uma seção só', () => {
    const s = secoesDaFase(rns.filter((r) => r.tipo !== 'intermediaria'));
    expect(s).toHaveLength(1);
    expect(s[0]!.rnFinal.id).toBe('RN-B');
  });
});

describe('nivelamento por seções e checkpoint (US4.1)', () => {
  it('a seção 0 sorteia exatamente como um levantamento avulso (compatível com a 002/003)', () => {
    const nf = nova();
    const avulso = new Levantamento({
      terreno,
      regras,
      rnInicial: nf.secoes[0]!.rnInicial,
      rnFinal: nf.secoes[0]!.rnFinal,
      abismos: [],
      semente: 7,
      vCorrerPxQ: 2.25,
    });
    percorrer(nf.atual);
    percorrer(avulso);
    expect(nf.atual.lances).toEqual(avulso.lances);
  });

  it('fechar na intermediária vira checkpoint; a próxima seção começa nela com a mira que ficou lá', () => {
    const nf = nova();
    expect(nf.checkpoint).toBeNull();
    expect(nf.ultima).toBe(false);
    percorrer(nf.atual);
    const anterior = nf.atual;
    const ultimo = anterior.lances.at(-1)!;
    expect(ultimo.pontoVante.nome).toBe('RN-M');
    const miraNaRn = anterior.re.miraId;
    expect(nf.concluirSecao()).toBe('proxima');
    expect(nf.checkpoint).toMatchObject({ id: 'RN-M', x: 150 });
    expect(nf.indice).toBe(1);
    expect(nf.ultima).toBe(true);
    const lev = nf.atual;
    expect(lev).not.toBe(anterior);
    expect(lev.cfg.rnInicial.id).toBe('RN-M');
    expect(nf.fechadas[0]!.miraNaRnFinal).toBe(miraNaRn);
    expect(lev.re).toMatchObject({ nome: 'RN-M', x: 150, miraId: miraNaRn });
    expect(lev.aljava).toBe(miraNaRn === 1 ? 2 : 1);
    expect(lev.tentativa).toBe(1);
    // Numeração contínua de lances e PMs.
    const r = lev.instalar(lev.faixa.intervalos.at(-1)!.x1, 0, true);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.lance.n).toBe(anterior.lances.length + 1);
      expect(r.lance.pontoVante.nome).toBe(`PM${anterior.lances.length + 1}`);
    }
  });

  it('a última seção termina a fase; estrelas = mínimo e caderneta recomeça na cota da RN', () => {
    const nf = nova();
    percorrer(nf.atual);
    nf.concluirSecao();
    percorrer(nf.atual);
    expect(nf.concluirSecao()).toBe('fim');
    expect(nf.fechadas).toHaveLength(2);
    expect(nf.estrelas).toBe(Math.min(...nf.fechadas.map((f) => f.resultado.estrelas)));
    expect(nf.situacao).toBe('aprovado');
    const linhas = nf.linhasCaderneta();
    expect(linhas).toHaveLength(nf.lancesTodos.length);
    const n0 = nf.fechadas[0]!.lances.length;
    const primeiraDaSegunda = nf.fechadas[1]!.lances[0]!;
    expect(linhas[n0]!.cotaM).toBeCloseTo(101 + primeiraDaSegunda.desnivelM, 3);
    expect(() => nf.concluirSecao()).toThrow();
  });

  it('não conclui seção aberta nem rejeitada; reiniciar recomeça a seção com nova tentativa', () => {
    const nf = nova();
    expect(() => nf.concluirSecao()).toThrow(/aberta/);
    const rigorosa = nova({ ...regras, limiteErroGrosseiroM: 0.000001 });
    percorrer(rigorosa.atual);
    expect(rigorosa.atual.resultado?.situacao).toBe('rejeitado');
    expect(() => rigorosa.concluirSecao()).toThrow(/rejeitada/);
    rigorosa.reiniciarSecao();
    expect(rigorosa.atual.tentativa).toBe(2);
    expect(rigorosa.atual.lances).toHaveLength(0);
    expect(rigorosa.atual.re.nome).toBe('RN-A');
  });

  it('fora da tolerância conclui com 0 estrelas e situação "foraTolerancia"', () => {
    const nf = nova({ ...regras, tolFechamentoNmm: 0.0001 });
    percorrer(nf.atual);
    nf.concluirSecao();
    percorrer(nf.atual);
    nf.concluirSecao();
    expect(nf.estrelas).toBe(0);
    expect(nf.situacao).toBe('foraTolerancia');
  });

  it('retomada: recomeça no checkpoint com as seções fechadas preservadas', () => {
    const nf = nova();
    percorrer(nf.atual);
    nf.concluirSecao();
    nf.atual.instalar(nf.atual.faixa.intervalos[0]!.x1, 0, true);
    const ret = nf.retomada();
    expect(ret.tentativa).toBe(2);
    const outra = nova(regras, ret);
    expect(outra.indice).toBe(1);
    expect(outra.checkpoint?.id).toBe('RN-M');
    expect(outra.fechadas).toEqual(nf.fechadas);
    expect(outra.atual.tentativa).toBe(2);
    expect(outra.atual.lances).toHaveLength(0);
    expect(outra.atual.re.miraId).toBe(nf.fechadas[0]!.miraNaRnFinal);
    expect(outra.lancesTodos).toHaveLength(nf.fechadas[0]!.lances.length);
  });

  it('seções diferentes sorteiam erros diferentes', () => {
    const a = nova();
    percorrer(a.atual);
    a.concluirSecao();
    const sec1 = a.atual;
    const mesmaGeometria = new Levantamento({ ...sec1.cfg, secao: 0 });
    percorrer(sec1);
    percorrer(mesmaGeometria);
    expect(sec1.lances.map((l) => l.desnivelM)).not.toEqual(mesmaGeometria.lances.map((l) => l.desnivelM));
  });
});

describe('erro por lance nas seções (spec 009, FR-009)', () => {
  const comErroPorLance = () =>
    new NivelamentoFase({
      terreno,
      regras,
      rns,
      abismos: [],
      semente: 7,
      vCorrerPxQ: 2.25,
      erroPorLance: true,
    });

  it('dois jogadores com a mesma semente recebem os mesmos erros por lance, e outra semente muda', () => {
    const a = comErroPorLance();
    const b = comErroPorLance();
    percorrer(a.atual);
    percorrer(b.atual);
    expect(a.atual.lances).toEqual(b.atual.lances);
    const outra = new NivelamentoFase({
      terreno,
      regras,
      rns,
      abismos: [],
      semente: 8,
      vCorrerPxQ: 2.25,
      erroPorLance: true,
    });
    percorrer(outra.atual);
    expect(outra.atual.lances).not.toEqual(a.atual.lances);
  });
});

describe('RN alternativa — saída secreta (spec 006, FR-003)', () => {
  const comAlt: RNDef[] = [
    ...rns.filter((r) => r.tipo !== 'alternativa'),
    { id: 'RN-S', x: 300, cota: 101, tipo: 'alternativa' },
  ];
  const fase = () =>
    new NivelamentoFase({ terreno, regras, rns: comAlt, abismos: [], semente: 7, vCorrerPxQ: 2.25 });

  it('fica só na última seção, entre a RN de partida e a final', () => {
    const s = secoesDaFase(comAlt);
    expect(s[0]!.rnAlternativa).toBeUndefined();
    expect(s[1]!.rnAlternativa).toMatchObject({ id: 'RN-S', x: 300 });
    expect(secoesDaFase(rns)[1]!.rnAlternativa).toMatchObject({ id: 'RN-X' });
  });

  it('fechar na alternativa termina a fase com saída "alternativa" e Ec contra a cota dela', () => {
    const nf = fase();
    percorrer(nf.atual);
    nf.concluirSecao();
    const lev = nf.atual;
    expect(nf.terminaAoFechar).toBe(true);
    while (!lev.resultado) {
      const u = lev.faixa.intervalos.at(-1)!;
      const r = lev.instalar(u.x1 >= 300 ? 300 : u.x1, 0, true);
      if (!r.ok) throw new Error(r.regra);
    }
    expect(lev.saida).toBe('alternativa');
    expect(lev.lances.at(-1)!.pontoVante.nome).toBe('RN-S');
    expect(lev.resultado!.cotaConhecidaM).toBe(101);
    expect(nf.concluirSecao()).toBe('fim');
    expect(nf.saidaFase).toBe('alternativa');
    expect(nf.fechadas.at(-1)!.rnFinal.id).toBe('RN-S');
    expect(nf.terminada).toBe(true);
    expect(nf.linhasCaderneta()).toHaveLength(nf.lancesTodos.length);
  });

  it('pela RN final, a saída é "final"', () => {
    const nf = fase();
    percorrer(nf.atual);
    nf.concluirSecao();
    const lev = nf.atual;
    while (!lev.resultado) {
      const u = lev.faixa.intervalos.at(-1)!;
      // Evita a alternativa: finca longe dela.
      const alvo = u.x1 >= 420 - 1e-6 ? 420 : Math.abs(u.x1 - 300) <= 1.5 ? u.x1 - 3 : u.x1;
      const r = lev.instalar(alvo, 0, true);
      if (!r.ok) throw new Error(r.regra);
    }
    nf.concluirSecao();
    expect(nf.saidaFase).toBe('final');
  });
});
