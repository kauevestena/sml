/**
 * Serviço de áudio (spec 008, FR-013, FR-015, FR-016): toca faixas (laço sem emenda), efeitos com pan e
 * respeita os volumes das Opções. O som só começa depois do primeiro gesto do usuário e pausa com a aba oculta.
 */
import { passosDoEfeito, type Efeitos } from '../../domain/audio/efeitos.ts';
import type { Partitura } from '../../domain/audio/partitura.ts';
import { Sequenciador } from '../../domain/audio/sequenciador.ts';
import { Sintetizador } from './sintetizador.ts';

export interface Volumes {
  readonly musica: number;
  readonly efeitos: number;
}

/** Janela de agendamento à frente do relógio de áudio e período do agendador. */
const JANELA_S = 0.3;
const PERIODO_MS = 60;
const FADE_S = 0.25;
const ATRASO_INICIO_S = 0.08;
/** Folga de ganho do mestre para somar vozes sem estourar. */
const HEADROOM = 0.5;

export interface Diagnostico {
  readonly ativo: boolean;
  readonly estadoContexto: string;
  readonly faixa: string | null;
  readonly pendente: string | null;
  readonly efeitosTocados: number;
  readonly volumes: Volumes;
}

interface Tocando {
  readonly id: string;
  readonly partitura: Partitura;
  readonly seq: Sequenciador;
  readonly saida: GainNode;
  readonly fimS: number;
}

export class ServicoAudio {
  private faixas = new Map<string, Partitura>();
  private efeitosDef: Efeitos = {};
  private ctx: AudioContext | null = null;
  private sint: Sintetizador | null = null;
  private mestreMusica: GainNode | null = null;
  private mestreEfeitos: GainNode | null = null;
  private tocando: Tocando | null = null;
  private pendente: { id: string; semente: number } | null = null;
  private temporizador: ReturnType<typeof setInterval> | null = null;
  private efeitosTocados = 0;
  private tentouAtivar = false;

  private readonly volumes: () => Volumes;
  private readonly fabricarContexto: () => AudioContext;

  constructor(volumes: () => Volumes, fabricarContexto: () => AudioContext = () => new AudioContext()) {
    this.volumes = volumes;
    this.fabricarContexto = fabricarContexto;
  }

  carregar(partituras: readonly Partitura[], efeitos: Efeitos): void {
    this.faixas = new Map(partituras.map((p) => [p.id, p]));
    this.efeitosDef = efeitos;
  }

  /** Liga os ouvintes do primeiro gesto e da visibilidade da aba. Devolve a função que os remove. */
  conectarJanela(alvo: Window & typeof globalThis = window): () => void {
    const gesto = () => this.ativar();
    const eventos = ['pointerdown', 'keydown', 'touchstart'] as const;
    for (const e of eventos) alvo.addEventListener(e, gesto, { passive: true });
    const visibilidade = () => {
      if (!this.ctx) return;
      if (alvo.document.hidden) void this.ctx.suspend();
      else void this.ctx.resume();
    };
    alvo.document.addEventListener('visibilitychange', visibilidade);
    return () => {
      for (const e of eventos) alvo.removeEventListener(e, gesto);
      alvo.document.removeEventListener('visibilitychange', visibilidade);
    };
  }

  /** Cria o contexto (só após um gesto, pela política dos navegadores) e começa a faixa pedida antes dele. */
  ativar(): void {
    if (this.ctx || this.tentouAtivar) return;
    this.tentouAtivar = true;
    try {
      const ctx = this.fabricarContexto();
      this.ctx = ctx;
      this.sint = new Sintetizador(ctx);
      this.mestreMusica = ctx.createGain();
      this.mestreEfeitos = ctx.createGain();
      this.mestreMusica.connect(ctx.destination);
      this.mestreEfeitos.connect(ctx.destination);
      this.aplicarVolumes();
      void ctx.resume();
      this.temporizador = setInterval(() => this.agendar(), PERIODO_MS);
      if (this.pendente) {
        const { id, semente } = this.pendente;
        this.pendente = null;
        this.iniciar(id, semente, ctx.currentTime + ATRASO_INICIO_S);
      }
    } catch {
      // Sem Web Audio (navegador antigo ou bloqueado): o jogo segue mudo.
      this.ctx = null;
    }
  }

  aplicarVolumes(): void {
    const v = this.volumes();
    // Curva quadrática: percepção de volume mais uniforme no controle de 0–100 %.
    if (this.mestreMusica) this.mestreMusica.gain.value = v.musica * v.musica * HEADROOM;
    if (this.mestreEfeitos) this.mestreEfeitos.gain.value = v.efeitos * v.efeitos * HEADROOM;
  }

  /**
   * Pede uma faixa. A mesma faixa já tocando continua (cenas que reiniciam não cortam a música); faixas sem laço
   * (vitória, derrota) não são cortadas por faixas de fundo: estas entram quando elas terminam.
   */
  tocarFaixa(id: string, semente = 1): void {
    if (!this.faixas.has(id)) return;
    if (this.tocando?.id === id && !this.tocando.seq.terminou) return;
    if (!this.ctx) {
      this.pendente = { id, semente };
      return;
    }
    const agora = this.ctx.currentTime;
    const cur = this.tocando;
    const nova = this.faixas.get(id)!;
    if (cur && !cur.partitura.laco && agora < cur.fimS && nova.laco) {
      this.pendente = { id, semente };
      return;
    }
    this.iniciar(id, semente, agora + ATRASO_INICIO_S);
  }

  parar(): void {
    this.pendente = null;
    this.encerrarAtual();
  }

  private iniciar(id: string, semente: number, inicioS: number): void {
    const ctx = this.ctx!;
    const p = this.faixas.get(id)!;
    this.encerrarAtual();
    const saida = ctx.createGain();
    saida.connect(this.mestreMusica!);
    const seq = new Sequenciador(p, { semente, inicioS });
    this.tocando = { id, partitura: p, seq, saida, fimS: inicioS + seq.duracaoDaVoltaS };
  }

  private encerrarAtual(): void {
    const cur = this.tocando;
    if (!cur || !this.ctx) {
      this.tocando = null;
      return;
    }
    const t = this.ctx.currentTime;
    cur.saida.gain.cancelScheduledValues(t);
    cur.saida.gain.setValueAtTime(cur.saida.gain.value, t);
    cur.saida.gain.linearRampToValueAtTime(0, t + FADE_S);
    setTimeout(() => cur.saida.disconnect(), (FADE_S + 0.1) * 1000);
    this.tocando = null;
  }

  private agendar(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sint || ctx.state !== 'running') return;
    // Faixa sem laço terminou: entra a de fundo pendente.
    if (this.pendente && (!this.tocando || ctx.currentTime >= this.tocando.fimS)) {
      const { id, semente } = this.pendente;
      this.pendente = null;
      this.iniciar(id, semente, ctx.currentTime + ATRASO_INICIO_S);
    }
    const cur = this.tocando;
    if (!cur) return;
    // Se a aba ficou parada por muito tempo, o relógio passou do começo: recomeça sem rajada de notas atrasadas.
    for (const e of cur.seq.coletar(ctx.currentTime + JANELA_S))
      if (e.tS >= ctx.currentTime - 0.02) this.sint.nota(e, cur.saida);
  }

  /** Efeito curto, com pan em [-1, 1] (a spec 009 usa para as duas pistas). */
  efeito(nome: string, pan = 0): void {
    const ctx = this.ctx;
    if (!ctx || !this.sint || !this.mestreEfeitos || ctx.state !== 'running') return;
    const passos = passosDoEfeito(this.efeitosDef, nome);
    let saida: AudioNode = this.mestreEfeitos;
    if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      p.connect(this.mestreEfeitos);
      saida = p;
    }
    this.sint.efeito(passos, ctx.currentTime + 0.005, saida);
    this.efeitosTocados++;
  }

  diagnostico(): Diagnostico {
    return {
      ativo: this.ctx !== null,
      estadoContexto: this.ctx?.state ?? 'inexistente',
      faixa: this.tocando?.id ?? null,
      pendente: this.pendente?.id ?? null,
      efeitosTocados: this.efeitosTocados,
      volumes: this.volumes(),
    };
  }

  destruir(): void {
    if (this.temporizador) clearInterval(this.temporizador);
    this.temporizador = null;
    void this.ctx?.close();
    this.ctx = null;
  }
}
