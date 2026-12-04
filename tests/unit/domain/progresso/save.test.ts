import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/modos.json' with { type: 'json' };
import { carregarParametrosModos } from '../../../../src/domain/modos/modos.ts';
import {
  coletarPiquetes,
  ehSaveNovo,
  escolherDificuldade,
  lerSave,
  moverNoMapa,
  normalizarSave,
  perderVida,
  registrarConclusao,
  resumoSave,
  saveNovo,
  temProgresso,
  type Save,
} from '../../../../src/domain/progresso/save.ts';

const p = carregarParametrosModos(arquivo);

describe('save novo (FR-009, US5)', () => {
  it('Treinamento: motivos ligados; Speedrun: motivos desligados; ambos no início', () => {
    const tr = saveNovo('treinamento', p);
    const sr = saveNovo('speedrun', p);
    expect(tr).toEqual({
      versao: 1,
      tipo: 'treinamento',
      vidas: 5,
      piquetes: 0,
      ultimaDificuldade: 'facil',
      mostrarMotivos: true,
      mapa: { posicao: null, concluidas: [], saidas: [], arestasVistas: [] },
      recordes: {},
    });
    expect(sr.tipo).toBe('speedrun');
    expect(sr.mostrarMotivos).toBe(false);
  });
});

describe('leitura segura (SC-003; edge case da 006)', () => {
  it('JSON ausente, inválido ou de outra versão vira save novo', () => {
    expect(lerSave(null, 'speedrun', p)).toEqual(saveNovo('speedrun', p));
    expect(lerSave('{quebrado', 'speedrun', p)).toEqual(saveNovo('speedrun', p));
    expect(lerSave('[]', 'speedrun', p)).toEqual(saveNovo('speedrun', p));
    expect(lerSave(JSON.stringify({ versao: 9 }), 'speedrun', p)).toEqual(saveNovo('speedrun', p));
  });

  it('ida e volta por JSON preserva tudo', () => {
    let s = saveNovo('speedrun', p);
    s = registrarConclusao(s, 'teste-002', 'medio', { tempoS: 80.5, estrelas: 2 }, '2026-12-02').save;
    s = escolherDificuldade(s, 'dificil');
    s = perderVida(s, p).save;
    expect(lerSave(JSON.stringify(s), 'speedrun', p)).toEqual(s);
  });

  it('campo inválido volta ao padrão sem perder o resto', () => {
    const bruto = {
      versao: 1,
      tipo: 'speedrun',
      vidas: -3,
      piquetes: 'muitos',
      ultimaDificuldade: 'impossivel',
      mostrarMotivos: 'sim',
      mapa: { posicao: 7, concluidas: ['teste-001', 3, 'teste-001', 'teste-002'] },
      recordes: {
        'teste-001': {
          facil: { tempoS: 50, estrelas: 3, data: '2026-12-01' },
          medio: { tempoS: -1, estrelas: 9, data: 'ontem' },
          turbo: { tempoS: 1, estrelas: 1, data: '2026-12-01' },
        },
        'teste-002': 'nada',
      },
    };
    const s = normalizarSave(bruto, 'speedrun', p);
    expect(s.vidas).toBe(5);
    expect(s.piquetes).toBe(0);
    expect(s.ultimaDificuldade).toBe('facil');
    expect(s.mostrarMotivos).toBe(false);
    expect(s.mapa).toEqual({
      posicao: null,
      concluidas: ['teste-001', 'teste-002'],
      saidas: ['teste-001:final', 'teste-002:final'],
      arestasVistas: [],
    });
    expect(s.recordes).toEqual({ 'teste-001': { facil: { tempoS: 50, estrelas: 3, data: '2026-12-01' } } });
  });

  it('um save de Treinamento lido como Speedrun não é aceito (saves independentes, SC-004)', () => {
    const tr = saveNovo('treinamento', p);
    const outro = registrarConclusao(
      tr,
      'teste-001',
      'treinamento',
      { tempoS: 10, estrelas: 3 },
      '2026-12-02',
    );
    expect(lerSave(JSON.stringify(outro.save), 'speedrun', p)).toEqual(saveNovo('speedrun', p));
  });
});

describe('vidas e piquetes (FR-006, US4.2, US4.3)', () => {
  it('perder vida desconta; na última, fim de jogo e vidas restauradas', () => {
    let s: Save = saveNovo('speedrun', p);
    for (let i = 4; i >= 1; i--) {
      const r = perderVida(s, p);
      expect(r.fimDeJogo).toBe(false);
      expect(r.save.vidas).toBe(i);
      s = r.save;
    }
    const fim = perderVida(s, p);
    expect(fim.fimDeJogo).toBe(true);
    expect(fim.save.vidas).toBe(5);
  });

  it('a cada 100 piquetes, +1 vida e o contador volta', () => {
    let s = saveNovo('speedrun', p);
    let r = coletarPiquetes(s, 99, p);
    expect(r).toMatchObject({ vidasGanhas: 0 });
    expect(r.save.piquetes).toBe(99);
    r = coletarPiquetes(r.save, 1, p);
    expect(r.vidasGanhas).toBe(1);
    expect(r.save).toMatchObject({ piquetes: 0, vidas: 6 });
    s = coletarPiquetes(r.save, 250, p).save;
    expect(s).toMatchObject({ piquetes: 50, vidas: 8 });
  });

  it('no Treinamento os piquetes contam, mas não viram vida', () => {
    const r = coletarPiquetes(saveNovo('treinamento', p), 120, p);
    expect(r.vidasGanhas).toBe(0);
    expect(r.save).toMatchObject({ piquetes: 20, vidas: 5 });
  });

  it('as funções não alteram o save recebido', () => {
    const s = saveNovo('speedrun', p);
    const copia = structuredClone(s);
    perderVida(s, p);
    coletarPiquetes(s, 150, p);
    registrarConclusao(s, 'x', 'facil', { tempoS: 1, estrelas: 1 }, '2026-12-02');
    expect(s).toEqual(copia);
  });
});

describe('recordes e conclusão (FR-009, FR-010, US5.2, US5.3)', () => {
  it('guarda melhor tempo e melhores estrelas por fase × dificuldade, independentes', () => {
    let s = saveNovo('speedrun', p);
    let r = registrarConclusao(s, 'teste-002', 'facil', { tempoS: 90, estrelas: 1 }, '2026-12-01');
    expect(r).toMatchObject({ novoTempo: true, novasEstrelas: true });
    s = r.save;
    r = registrarConclusao(s, 'teste-002', 'facil', { tempoS: 100, estrelas: 3 }, '2026-12-02');
    expect(r).toMatchObject({ novoTempo: false, novasEstrelas: true });
    s = r.save;
    expect(s.recordes['teste-002']?.facil).toEqual({ tempoS: 90, estrelas: 3, data: '2026-12-02' });
    r = registrarConclusao(s, 'teste-002', 'facil', { tempoS: 95, estrelas: 2 }, '2026-12-03');
    expect(r).toMatchObject({ novoTempo: false, novasEstrelas: false });
    expect(r.save.recordes['teste-002']?.facil?.data).toBe('2026-12-02');
    s = registrarConclusao(r.save, 'teste-002', 'dificil', { tempoS: 120, estrelas: 0 }, '2026-12-03').save;
    expect(s.recordes['teste-002']?.dificil).toEqual({ tempoS: 120, estrelas: 0, data: '2026-12-03' });
    expect(s.recordes['teste-002']?.facil?.tempoS).toBe(90);
  });

  it('concluir marca a fase e a saída só neste save, sem duplicar', () => {
    let s = saveNovo('treinamento', p);
    s = registrarConclusao(s, 'teste-001', 'treinamento', { tempoS: 20, estrelas: 0 }, '2026-12-02').save;
    s = registrarConclusao(s, 'teste-001', 'treinamento', { tempoS: 19, estrelas: 0 }, '2026-12-02').save;
    expect(s.mapa).toEqual({
      posicao: null,
      concluidas: ['teste-001'],
      saidas: ['teste-001:final'],
      arestasVistas: [],
    });
    expect(saveNovo('speedrun', p).mapa.concluidas).toEqual([]);
  });

  it('a dificuldade escolhida fica pré-selecionada (FR-001)', () => {
    expect(escolherDificuldade(saveNovo('speedrun', p), 'medio').ultimaDificuldade).toBe('medio');
  });

  it('resumo para a tela de título (US5.1)', () => {
    let s = saveNovo('speedrun', p);
    s = registrarConclusao(s, 'a', 'facil', { tempoS: 1, estrelas: 2 }, '2026-12-02').save;
    s = registrarConclusao(s, 'a', 'dificil', { tempoS: 1, estrelas: 3 }, '2026-12-02').save;
    s = registrarConclusao(s, 'b', 'medio', { tempoS: 1, estrelas: 1 }, '2026-12-02').save;
    expect(resumoSave(s)).toEqual({ concluidas: 2, estrelas: 4, vidas: 5, novo: false });
    expect(resumoSave(saveNovo('treinamento', p)).novo).toBe(true);
  });
});

describe('progresso para a tela de abertura (spec 008 US7, FR-022)', () => {
  it('save novo não tem progresso e é novo', () => {
    for (const modo of ['treinamento', 'speedrun'] as const) {
      expect(temProgresso(saveNovo(modo, p), p)).toBe(false);
      expect(ehSaveNovo(saveNovo(modo, p), p)).toBe(true);
    }
  });

  it('concluir fase, coletar piquete ou perder vida é progresso', () => {
    const tr = saveNovo('treinamento', p);
    const sr = saveNovo('speedrun', p);
    const concluido = registrarConclusao(
      tr,
      'a',
      'treinamento',
      { tempoS: 9, estrelas: 1 },
      '2026-12-04',
    ).save;
    expect(temProgresso(concluido, p)).toBe(true);
    expect(temProgresso(coletarPiquetes(sr, 1, p).save, p)).toBe(true);
    expect(temProgresso(perderVida(sr, p).save, p)).toBe(true);
  });

  it('andar no mapa ou mudar preferências não é progresso, mas o save deixa de ser novo', () => {
    const andou = moverNoMapa(saveNovo('treinamento', p), '1-1');
    expect(temProgresso(andou, p)).toBe(false);
    expect(ehSaveNovo(andou, p)).toBe(false);
    const dificuldade = escolherDificuldade(saveNovo('speedrun', p), 'dificil');
    expect(temProgresso(dificuldade, p)).toBe(false);
    expect(ehSaveNovo(dificuldade, p)).toBe(false);
  });

  it('ehSaveNovo não depende da ordem das chaves (save lido do armazenamento)', () => {
    const lido = lerSave(JSON.stringify(saveNovo('speedrun', p)), 'speedrun', p);
    expect(ehSaveNovo(lido, p)).toBe(true);
    const embaralhado = JSON.parse(
      '{"recordes":{},"mapa":{"arestasVistas":[],"saidas":[],"concluidas":[],"posicao":null},"mostrarMotivos":false,' +
        '"ultimaDificuldade":"facil","piquetes":0,"vidas":5,"tipo":"speedrun","versao":1}',
    ) as Save;
    expect(ehSaveNovo(embaralhado, p)).toBe(true);
  });
});
