/**
 * Sintetizador Web Audio (spec 008, FR-011, FR-012, FR-016): pulso, triângulo e ruído de 8 bits e a viola caipira
 * (cordas dedilhadas ou raspadas). Não decide o quê tocar: recebe eventos do sequenciador do domínio.
 */
import type { PassoEfeito } from '../../domain/audio/efeitos.ts';
import type { EventoNota } from '../../domain/audio/sequenciador.ts';

const ATAQUE_S = 0.004;

export class Sintetizador {
  private readonly pulsos = new Map<number, PeriodicWave>();
  private ruidoBuf: AudioBuffer | null = null;

  private readonly ctx: AudioContext;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
  }

  /** Onda de pulso com a largura dada (série de Fourier: |c_n| = 2|sin(nπD)|/(nπ)). */
  private pulso(duty: number): PeriodicWave {
    let w = this.pulsos.get(duty);
    if (!w) {
      const n = 48;
      const real = new Float32Array(n + 1);
      const imag = new Float32Array(n + 1);
      for (let k = 1; k <= n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
      w = this.ctx.createPeriodicWave(real, imag);
      this.pulsos.set(duty, w);
    }
    return w;
  }

  private ruido(): AudioBuffer {
    if (!this.ruidoBuf) {
      const b = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const d = b.getChannelData(0);
      // Ruído determinístico (LCG): o som é o mesmo a cada execução.
      let x = 12345;
      for (let i = 0; i < d.length; i++) {
        x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
        d[i] = x / 2147483648 - 1;
      }
      this.ruidoBuf = b;
    }
    return this.ruidoBuf;
  }

  /** Toca um evento do sequenciador na saída dada (o instante vem em `e.tS`, relógio do contexto). */
  nota(e: EventoNota, saida: AudioNode): void {
    if (e.instrumento === 'viola') return this.viola(e, saida);
    if (e.instrumento === 'ruido') return this.chiado(e.tS, e.durS, e.hz, e.ganho, saida);
    const osc = this.ctx.createOscillator();
    if (e.instrumento === 'pulso') osc.setPeriodicWave(this.pulso(e.duty));
    else osc.type = 'triangle';
    osc.frequency.value = e.hz;
    const g = this.ctx.createGain();
    const fim = e.tS + Math.max(e.durS * 0.92, 0.04);
    g.gain.setValueAtTime(0.0001, e.tS);
    g.gain.linearRampToValueAtTime(e.ganho, e.tS + ATAQUE_S);
    g.gain.setValueAtTime(e.ganho, Math.max(e.tS + ATAQUE_S, fim - 0.02));
    g.gain.linearRampToValueAtTime(0.0001, fim);
    osc.connect(g).connect(saida);
    osc.start(e.tS);
    osc.stop(fim + 0.02);
  }

  /** Viola: uma corda (dessintonizada) com brilho de palheta que decai; o rasqueado ataca mais macio. */
  private viola(e: EventoNota, saida: AudioNode): void {
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = e.hz;
    osc.detune.value = e.cents;
    const filtro = this.ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    const rasq = e.ataque === 'rasqueado';
    filtro.frequency.setValueAtTime(Math.min(9000, e.hz * (rasq ? 4 : 6)), e.tS);
    filtro.frequency.exponentialRampToValueAtTime(Math.max(300, e.hz * 1.6), e.tS + 0.14);
    filtro.Q.value = 0.7;
    const g = this.ctx.createGain();
    const decaimento = Math.min(1.1, Math.max(0.18, e.durS * 1.3));
    g.gain.setValueAtTime(0.0001, e.tS);
    g.gain.linearRampToValueAtTime(e.ganho, e.tS + (rasq ? 0.012 : ATAQUE_S));
    g.gain.exponentialRampToValueAtTime(0.0001, e.tS + decaimento);
    osc.connect(filtro).connect(g).connect(saida);
    osc.start(e.tS);
    osc.stop(e.tS + decaimento + 0.02);
  }

  /** Percussão/ruído: faixa de ruído filtrada, mais aguda quanto maior a nota. */
  private chiado(t: number, dur: number, hz: number, ganho: number, saida: AudioNode, hzFim?: number): void {
    const fonte = this.ctx.createBufferSource();
    fonte.buffer = this.ruido();
    fonte.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = hz > 2000 ? 'highpass' : 'bandpass';
    f.frequency.setValueAtTime(hz > 2000 ? 5000 : hz, t);
    if (hzFim && hz <= 2000) f.frequency.exponentialRampToValueAtTime(hzFim, t + dur);
    f.Q.value = hz > 2000 ? 0.7 : 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(ganho, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, 0.03));
    fonte.connect(f).connect(g).connect(saida);
    fonte.start(t);
    fonte.stop(t + Math.max(dur, 0.03) + 0.02);
  }

  /** Efeito curto: passos com varredura de frequência, em `saida` (que pode ter pan). */
  efeito(passos: readonly PassoEfeito[], t0: number, saida: AudioNode): void {
    for (const p of passos) {
      const t = t0 + p.atraso;
      if (p.onda === 'ruido') {
        this.chiado(t, p.dur, p.f0, p.ganho, saida, p.f1);
        continue;
      }
      const osc = this.ctx.createOscillator();
      if (p.onda === 'pulso') osc.setPeriodicWave(this.pulso(p.duty));
      else osc.type = 'triangle';
      osc.frequency.setValueAtTime(p.f0, t);
      osc.frequency.exponentialRampToValueAtTime(p.f1, t + p.dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(p.ganho, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + p.dur);
      osc.connect(g).connect(saida);
      osc.start(t);
      osc.stop(t + p.dur + 0.02);
    }
  }
}
