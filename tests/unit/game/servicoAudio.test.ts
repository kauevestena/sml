import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { carregarEfeitos } from '../../../src/domain/audio/efeitos.ts';
import { carregarPartitura } from '../../../src/domain/audio/partitura.ts';
import { FAIXAS, faixaDaFase } from '../../../src/game/audio/faixas.ts';
import { ServicoAudio } from '../../../src/game/audio/servico.ts';

/** Contexto de áudio falso: registra nós e permite avançar o relógio. */
function falso() {
  const no = (extra: Record<string, unknown> = {}) => {
    const n: Record<string, unknown> = {
      connect: (alvo: unknown) => alvo,
      disconnect: () => undefined,
      start: () => undefined,
      stop: () => undefined,
      ...extra,
    };
    return n;
  };
  const param = () => ({
    value: 0,
    setValueAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
    exponentialRampToValueAtTime: () => undefined,
    cancelScheduledValues: () => undefined,
  });
  const ctx = {
    currentTime: 0,
    state: 'suspended' as string,
    sampleRate: 8000,
    destination: no(),
    nosCriados: 0,
    resume() {
      ctx.state = 'running';
      return Promise.resolve();
    },
    suspend() {
      ctx.state = 'suspended';
      return Promise.resolve();
    },
    close: () => Promise.resolve(),
    createGain: () => {
      ctx.nosCriados++;
      return no({ gain: param() });
    },
    createOscillator: () => {
      ctx.nosCriados++;
      return no({ frequency: param(), detune: param(), setPeriodicWave: () => undefined, type: 'sine' });
    },
    createBiquadFilter: () => no({ frequency: param(), Q: param(), type: 'lowpass' }),
    createBuffer: (_c: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => no({ loop: false, buffer: null }),
    createPeriodicWave: () => ({}),
    createStereoPanner: () => no({ pan: param() }),
  };
  return ctx;
}

function servico(volumes = { musica: 0.7, efeitos: 0.8 }) {
  const ctx = falso();
  const s = new ServicoAudio(
    () => volumes,
    () => ctx as unknown as AudioContext,
  );
  const partituras = FAIXAS.map((id) =>
    carregarPartitura(JSON.parse(readFileSync(`public/data/musica/${id}.json`, 'utf8'))),
  );
  const efeitos = carregarEfeitos(JSON.parse(readFileSync('public/data/musica/efeitos.json', 'utf8')));
  s.carregar(partituras, efeitos);
  return { s, ctx };
}

describe('serviço de áudio (spec 008, FR-015)', () => {
  it('antes do primeiro gesto não existe contexto nem som; a faixa pedida fica pendente', () => {
    const { s, ctx } = servico();
    s.tocarFaixa('titulo');
    s.efeito('instalar');
    expect(s.diagnostico()).toMatchObject({
      ativo: false,
      estadoContexto: 'inexistente',
      faixa: null,
      pendente: 'titulo',
    });
    expect(ctx.nosCriados).toBe(0);
  });

  it('o gesto ativa o contexto e começa a faixa pendente', () => {
    const { s } = servico();
    s.tocarFaixa('titulo');
    s.ativar();
    expect(s.diagnostico()).toMatchObject({ ativo: true, faixa: 'titulo', pendente: null });
    s.destruir();
  });

  it('pedir a mesma faixa de novo não a reinicia (cena que recomeça mantém a música)', () => {
    const { s, ctx } = servico();
    s.ativar();
    ctx.state = 'running';
    s.tocarFaixa('fase-mundo1');
    ctx.currentTime = 3;
    s.tocarFaixa('fase-mundo1');
    expect(s.diagnostico().faixa).toBe('fase-mundo1');
    s.destruir();
  });

  it('faixa sem laço (derrota) não é cortada por faixa de fundo: ela entra depois', () => {
    const { s, ctx } = servico();
    s.ativar();
    s.tocarFaixa('fase-mundo1');
    s.tocarFaixa('derrota');
    expect(s.diagnostico().faixa).toBe('derrota');
    ctx.currentTime = 1;
    s.tocarFaixa('fase-mundo1');
    expect(s.diagnostico()).toMatchObject({ faixa: 'derrota', pendente: 'fase-mundo1' });
    s.destruir();
  });

  it('efeitos só tocam com o contexto rodando, aceitam pan e contam', () => {
    const { s, ctx } = servico();
    s.ativar();
    ctx.state = 'suspended';
    s.efeito('piquete');
    expect(s.diagnostico().efeitosTocados).toBe(0);
    ctx.state = 'running';
    s.efeito('piquete', -1);
    s.efeito('pisao', 1);
    expect(s.diagnostico().efeitosTocados).toBe(2);
    expect(() => s.efeito('inexistente')).toThrow(/inexistente/);
    s.destruir();
  });

  it('o volume zero silencia só o seu canal', () => {
    const volumes = { musica: 0, efeitos: 0.8 };
    const { s } = servico(volumes);
    s.ativar();
    expect(s.diagnostico().volumes).toEqual({ musica: 0, efeitos: 0.8 });
    s.destruir();
  });

  it('a lista de faixas do jogo coincide com os arquivos de partitura', () => {
    const arquivos = readdirSync('public/data/musica')
      .filter((a) => a.endsWith('.json') && a !== 'efeitos.json')
      .map((a) => a.replace('.json', ''))
      .sort();
    expect([...FAIXAS].sort()).toEqual(arquivos);
  });

  it('faixaDaFase: Mundo 2 usa a faixa da serra; o resto, a do cerrado', () => {
    expect([0, 1, 2].map(faixaDaFase)).toEqual(['fase-mundo1', 'fase-mundo1', 'fase-mundo2']);
  });
});
