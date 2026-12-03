/**
 * Romário × criaturas (spec 005, FR-002, FR-003, US1–US3, research §2): pisão (afugenta; o tatu enrola), dano no
 * contato lateral, chute e carregamento da bola do tatu, dissipação do Saci em disparada. Nenhum animal morre.
 */
import type { Perfil } from '../terreno/perfil.ts';
import { afugentar, ativaEmCena, caixaColisao, chutar, type Criatura } from './criaturas.ts';
import type { EstadoEPI } from './epi.ts';
import type { ParametrosBestiario } from './parametros.ts';

/** Hitbox de Romário (spec 001: 12 × 28 px). */
export const LARGURA_ROMARIO_M = 0.75;
export const ALTURA_ROMARIO_M = 1.75;
/** O pé pode estar até isto abaixo do topo da criatura no quadro anterior para valer como pisão. */
const TOLERANCIA_PISAO_M = 0.1;
/** Romário sobre a trilha de saúvas: pé a até isto acima do chão. */
const PE_NO_CHAO_M = 0.15;

export interface RomarioInteracao {
  readonly x: number;
  /** Pé (m) agora e no quadro anterior. */
  readonly z: number;
  readonly zAnterior: number;
  readonly caindo: boolean;
  readonly noChao: boolean;
  readonly disparada: boolean;
  readonly dir: 1 | -1;
}

export type EventoInteracao =
  | { readonly tipo: 'pisou'; readonly id: string }
  | { readonly tipo: 'dano'; readonly id: string }
  | { readonly tipo: 'chutou'; readonly id: string }
  | { readonly tipo: 'pegou'; readonly id: string }
  | { readonly tipo: 'arremessou'; readonly id: string }
  | { readonly tipo: 'dissipou'; readonly id: string };

/** Nuvens: ferem no contato, mas fogem do repelente. */
const NUVENS = new Set(['pernilongos', 'marimbondos']);
/** Criaturas de fogo: ferem no contato (pisão não vale) e o repelente não as afasta. */
const SEMPRE_FEREM = new Set(['boitata', 'mula']);

/**
 * Resolve um quadro de contato. Muta as criaturas e `epi.carregando`; devolve os eventos (o dano é aplicado por
 * quem chama, com `sofrerDano`).
 */
export function interagir(
  criaturas: Criatura[],
  r: RomarioInteracao,
  epi: EstadoEPI,
  segurandoCorrer: boolean,
  perfil: Perfil,
  p: ParametrosBestiario,
): EventoInteracao[] {
  const eventos: EventoInteracao[] = [];
  // Soltar o botão de correr arremessa a bola carregada.
  if (epi.carregando && !segurandoCorrer) {
    const c = criaturas.find((x) => x.id === epi.carregando);
    epi.carregando = null;
    if (c) {
      c.x = r.x + r.dir * 0.8;
      c.z = perfil.z(c.x) ?? r.z;
      chutar(c, r.dir);
      c.gracaS = p.epi.gracaChuteS;
      eventos.push({ tipo: 'arremessou', id: c.id });
    }
  }
  const rx0 = r.x - LARGURA_ROMARIO_M / 2;
  const rx1 = r.x + LARGURA_ROMARIO_M / 2;
  for (const c of criaturas) {
    if (!ativaEmCena(c) || c.estado === 'carregada') continue;
    const b = caixaColisao(c, p);
    if (c.tipo === 'formigueiro') {
      const chao = perfil.z(r.x);
      if (r.noChao && chao !== null && r.z - chao <= PE_NO_CHAO_M && rx1 > b.x0 && rx0 < b.x1)
        eventos.push({ tipo: 'dano', id: c.id });
      continue;
    }
    const toca = rx0 < b.x1 && b.x0 < rx1 && r.z < b.z1 && b.z0 < r.z + ALTURA_ROMARIO_M;
    if (!toca) continue;
    const pisao = r.caindo && r.zAnterior >= b.z1 - TOLERANCIA_PISAO_M;
    if (c.tipo === 'saci') {
      if (r.disparada) {
        c.estado = 'dissipada';
        c.t = 0;
        eventos.push({ tipo: 'dissipou', id: c.id });
      }
      continue;
    }
    if (SEMPRE_FEREM.has(c.tipo)) {
      eventos.push({ tipo: 'dano', id: c.id });
      continue;
    }
    if (NUVENS.has(c.tipo)) {
      if (epi.repelenteS <= 0) eventos.push({ tipo: 'dano', id: c.id });
      continue;
    }
    if (c.tipo === 'queroquero') {
      if (pisao) {
        afugentar(c, r.x);
        eventos.push({ tipo: 'pisou', id: c.id });
      } else eventos.push({ tipo: 'dano', id: c.id });
      continue;
    }
    // Tatu-bola. Na janela de graça (recém-enrolada ou arremessada) a bola ignora o contato de Romário.
    if (c.gracaS > 0 && (c.estado === 'enrolada' || c.estado === 'rolando')) continue;
    if (c.estado === 'ativa') {
      if (pisao) {
        c.estado = 'enrolada';
        c.t = 0;
        c.gracaS = p.epi.gracaChuteS;
        eventos.push({ tipo: 'pisou', id: c.id });
      } else eventos.push({ tipo: 'dano', id: c.id });
    } else if (c.estado === 'enrolada') {
      if (!pisao && epi.luvas && segurandoCorrer && epi.carregando === null) {
        c.estado = 'carregada';
        c.t = 0;
        epi.carregando = c.id;
        eventos.push({ tipo: 'pegou', id: c.id });
      } else {
        if (pisao) eventos.push({ tipo: 'pisou', id: c.id });
        chutar(c, pisao ? r.dir : c.x >= r.x ? 1 : -1);
        eventos.push({ tipo: 'chutou', id: c.id });
      }
    } else if (c.estado === 'rolando' && pisao) {
      c.estado = 'enrolada';
      c.t = 0;
      eventos.push({ tipo: 'pisou', id: c.id });
    }
  }
  return eventos;
}
