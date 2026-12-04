/**
 * Nomes dos dispositivos e das ações de cada jogador na disputa (spec 009, FR-011): textos do lobby, da pausa e das
 * dicas do HUD.
 */
import type { Fonte, Jogador } from '../../domain/versus/atribuicao.ts';
import { t } from '../../i18n/i18n.ts';
import type { TeclasDisputa } from '../input/mapeamentoDisputa.ts';
import { nomeDaTecla } from '../scenes/Opcoes.ts';

export const PERSONAGENS = ['romario', 'luizao'] as const;
export const AUXILIARES = ['lagartonho', 'teiuzito'] as const;

export const nomeDoJogador = (j: Jogador): string => t('disputa.jogador', { n: j + 1 });

export const nomeComPersonagem = (j: Jogador): string =>
  t('disputa.jogadorComPersonagem', {
    jogador: nomeDoJogador(j),
    personagem: t(`personagem.${PERSONAGENS[j]}`),
  });

/** Tecla de "correr" do jogador (a que o põe no lugar no lobby). */
export const teclaDeEntrar = (teclas: TeclasDisputa, j: Jogador): string => nomeDaTecla(teclas[j].correr);

export function nomeDoDispositivo(fonte: Fonte | null, teclas: TeclasDisputa, j: Jogador): string {
  if (!fonte) return t('disputa.dispositivo.vazio', { tecla: teclaDeEntrar(teclas, j) });
  return fonte.tipo === 'teclado'
    ? t('disputa.dispositivo.teclado')
    : t('disputa.dispositivo.controle', { n: fonte.indice + 1 });
}

/** Nome do botão ou da tecla de uma ação, conforme o dispositivo do jogador. */
export function nomeDaAcao(
  fonte: Fonte | null,
  teclas: TeclasDisputa,
  j: Jogador,
  acao: 'correr' | 'instalar' | 'item',
): string {
  return fonte?.tipo === 'gamepad' ? t(`disputa.botao.${acao}`) : nomeDaTecla(teclas[j][acao]);
}
