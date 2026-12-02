# Research: Modos de jogo, dificuldades, vidas e checkpoints

**Feature**: `004-modos-dificuldade` | **Date**: 2026-12-02

Todos os valores desta feature são **parâmetros de jogo** (`"tipo": "jogo"`): não há norma para o ritmo de um
colapso imaginário. Eles ficam em `public/data/modos.json`, validado pelo `validar-fases`, e serão calibrados em
playtest (SC-001).

## 1. Dependências ainda não implementadas (005, 006)

| Item da 004 | Depende de | Decisão agora |
|---|---|---|
| Inimigos só no Difícil (FR-005, US3) | 005 | A dificuldade tem a chave `inimigos`, e `entidadesAtivas()` filtra as entidades de inimigo por ela. Instanciar inimigos fica para a 005. |
| +1 vida a cada 100 piquetes (FR-006, US4.3) | 005 FR-008 | Piquete coletável **mínimo** (entidade `piquete` da fase, sem física), para a regra ter efeito e ser testável. A 005 completa (caixas, sons). |
| "Volta ao mapa" (US4.2, FR-009/010) | 006 | Cena `Mapa` provisória: lista das fases do save com estrelas e tempos. O save guarda `mapa.posicao` (última fase) e `mapa.concluidas`; revelar caminhos é da 006. |
| Dano sem proteção como derrota (FR-004) | 005 | A derrota tem o motivo `dano` no domínio; nada o dispara ainda. |

## 2. Dois saves, duas chaves (FR-009, SC-003, SC-004)

- `str.save.treinamento` e `str.save.speedrun`, cada um um JSON com `versao` (ver `contracts/save.schema.json`).
- Chaves separadas: corromper ou apagar um save não afeta o outro.
- A leitura normaliza campo a campo. Um campo inválido volta ao padrão, e o resto do save se mantém, para nunca
  travar o jogo (edge case da 006).
- A escrita acontece a cada mudança: vida perdida, piquete coletado, fase concluída, dificuldade escolhida.
  - Recarregar a página no meio da fase não devolve vidas perdidas (SC-003).
  - Falha de escrita (modo privado, cota) é ignorada, como já acontece na configuração.

## 3. Vidas e piquetes pertencem ao save (FR-006)

A spec diz que o game over volta ao mapa "com vidas restauradas ao padrão", o que só faz sentido se as vidas
passam de uma fase para a outra. Por isso, **vidas e piquetes ficam no save Speedrun**, não na sessão da fase:
- começam com 5 vidas e 0 piquetes;
- a cada 100 piquetes, +1 vida, e o contador volta a 0;
- no game over, as vidas voltam a 5 e os piquetes se mantêm.

No Treinamento os piquetes também são contados, mas não viram vida e o HUD não mostra vidas.

Os piquetes já coletados na fase continuam coletados depois de uma derrota, para não virarem fonte de vidas
infinitas. Ao sair e reentrar na fase, eles reaparecem.

## 4. Frente de colapso (FR-003)

- **Partida:**
  - no início da fase, `limites.xMin`;
  - depois de uma derrota com checkpoint, `x_checkpoint − recuoCheckpointM` (5 m), nunca antes de `xMin`.
- **Avanço:** começa só depois do tempo de graça da dificuldade. O HUD mostra a contagem e, na largada, um aviso.
- **Velocidade constante:** Fácil 2,0 m/s, Médio 3,0 m/s e Difícil 3,5 m/s, como na tabela da spec. Para
  comparar: correr ≈ 8,4 m/s.
- **Pausa:** a frente avança no passo fixo da física, então congela junto com a pausa e com a perda de foco
  (edge case).
- **Visual:**
  - as colunas de terreno atrás da frente somem (recorte das texturas pelo x da frente) e soltam blocos que
    caem;
  - decoração, plataformas, marcos e miras atrás da frente caem e somem;
  - o céu e o parallax continuam;
  - como o recorte depende só do x atual, voltar a frente num reinício restaura tudo.

## 5. Ponto protegido e derrota (FR-004, US2.2)

O draft fala em ser derrotado "se você não instalar as réguas a tempo". Por isso, o que a frente não pode alcançar
é a **mira de que o levantamento ainda depende**:

| Estado do controle | Ponto protegido |
|---|---|
| `livre`, `prisma`, `mirando`, `voando`, `retornando` | ré atual (último PM; nela vai a estação no trigonométrico) |
| `indo`, `lendoRe` | ré do lance em leitura |
| `medindo` | ré do lance trigonométrico (onde está a estação) |
| `lendoVante`, `devolvendo` | novo PM (a ré antiga já foi lida) |
| `fim` | nenhum |

Há derrota, nesta ordem de verificação, quando:
1. **colapso**: `xFrente ≥ xProtegido`;
2. **alcançado**: `xFrente ≥ xRomario`;
3. **queda**: Romário cai num abismo ou numa lacuna (só no Speedrun);
4. **rejeitado**: a seção é rejeitada por erro grosseiro (FR-004 e 002 FR-017c).

O motivo `dano` fica reservado à 005. Lagartonho nunca é derrotado: se a frente chega a ele, ele salta para a
frente dela (edge case).

## 6. Seções e checkpoints (FR-007, US4.1)

- **Seções:** as RNs `inicial`, `intermediaria`… e `final`, ordenadas por x, definem as seções; as `alternativa`
  são da 006. Cada seção é um `Levantamento` (002/003) com:
  - a numeração de lances e PMs continuando a anterior;
  - a mira que ficou na RN;
  - uma semente própria por seção (os erros do instrumento são os mesmos, porque o equipamento é o mesmo);
  - o seu próprio fechamento, com t = n·√k da seção. Fechar em RNs intermediárias é a prática de campo:
    seções curtas, ajustadas cada uma à sua RN (Veiga p. 194).
- **Fechamento numa RN intermediária:**
  - aprovado ou fora da tolerância: aviso com Ec, t e estrelas da seção; a RN vira **checkpoint**, a próxima seção
    começa nela, e a mira de ré antiga volta à aljava como num lance comum;
  - rejeitado: a seção recomeça na própria RN inicial. No Treinamento é sem custo; no Speedrun é derrota.
- **Resultado da fase:**
  - estrelas = mínimo entre as seções;
  - situação = a pior entre as seções, com fora da tolerância valendo 0 estrelas e ainda concluindo;
  - a caderneta junta as seções, e cada uma recomeça na cota conhecida da sua RN.
- **Tela de resultado:** a rejeição deixa de abrir a tela, porque a seção recomeça dentro da fase. A tela de
  resultado passa a ser só de conclusão.

## 7. Reinício depois da derrota

1. Romário pisca e cai, aparece "−1 vida" e espera 1,2 s.
2. Com vidas sobrando, a cena reinicia com a **retomada**, que leva:
   - as seções já fechadas;
   - o checkpoint;
   - a próxima tentativa;
   - o tempo acumulado;
   - os piquetes coletados.
3. Romário reaparece no checkpoint, com o mesmo afastamento da RN inicial ao ponto de partida, ou no início da
   fase. As fitas dos abismos já medidos continuam recolhidas.
4. Com 0 vidas, aparece a tela "Fim de jogo". Depois, o jogo volta ao Mapa e o save fica com 5 vidas.

No **Treinamento** nada disso acontece. A queda leva ao último PM, como na 002 e na 003. A seção rejeitada
recomeça na sua RN pela mesma retomada, sem custo.

O **tempo da fase** conta desde a entrada, incluindo as derrotas e excluindo as pausas. "Reiniciar" pelo pause
zera o tempo e o checkpoint, sem custo de vida.

## 8. Mostrar motivos (US1.3; 002 US3)

- A etiqueta de motivo perto dos trechos inválidos vira uma opção por save, `mostrarMotivos`:
  - ligada no Treinamento;
  - desligada no Speedrun.
- Ela pode ser trocada no menu de pausa, e a troca é salva no save ativo.
- A mensagem de recusa ao tentar instalar fora da faixa (002 FR-013) aparece sempre.

## 9. Recordes (FR-009, US5.3)

- Por fase e por chave:
  - no Treinamento, `treinamento`;
  - no Speedrun, `facil`, `medio` ou `dificil`.
- O melhor tempo e as melhores estrelas são guardados **independentemente**, porque podem vir de corridas
  diferentes. A data é a da última melhora.
- Só a conclusão da fase grava recorde. A fase entra em `mapa.concluidas` no save em que foi concluída (FR-010).

## 10. Corrida de referência, o "fantasma" calculado (SC-002)

Gravar entradas reais quebraria a cada recalibração de física. Por isso, o "fantasma" é uma **corrida de
referência calculada** no domínio, com os mesmos tempos de animação do jogo (`tempos.ts`):

- Romário corre a 8,4 m/s, sem aceleração.
- O lance geométrico em x_v:
  - Lagartonho corre até o nível a 32,5 m/s, de 0,25 s a 1,8 s;
  - a ré fica protegida até a leitura da vante começar, 1,15 s depois da chegada dele;
  - a aljava volta 2,75 s depois da chegada (fim da leitura mais o retorno da mira).
- O lance trigonométrico:
  - Romário para na fita;
  - a estação chega ao PM enquanto ele mira, em pelo menos 1,25 s;
  - o voo dura 1,2 s e a medição 1,5 s;
  - a ré fica protegida até o fim da medição.
- A cada lance, escolhe-se a vante **mais distante** da faixa (amostrada a cada 0,5 m) cuja razão
  t_frente(ré) / t_leitura(ré) seja ≥ 1 + margem. Se nenhuma vante cumprir, escolhe-se a de maior razão.
- A **margem** da fase é o mínimo, em todos os lances, de t_frente / t_evento − 1. Ela também cobre o caso
  em que a frente alcança Romário, porque Romário está sempre à frente da ré.

O `validar-fases` imprime a margem por dificuldade e falha se ela ficar abaixo de 20 % no Difícil.

## 11. Escolha da dificuldade e fluxo de telas (FR-001)

1. **Título:** aparecem Treinamento e Speedrun, cada um com o resumo do save (fases concluídas, estrelas e, no
   Speedrun, vidas), mais Opções e Idioma.
2. **Mapa provisório:** mostra as fases com estrelas e melhor tempo, mais "Voltar ao título".
   - No Speedrun, ao escolher a fase, abre o submenu Fácil/Médio/Difícil, com a última escolha pré-selecionada
     e uma linha sobre velocidade e inimigos.
3. **Pause, "Sair":** vai para o Mapa. Para trocar de save, só pelo título; para trocar de dificuldade, só saindo
   para o Mapa (edge cases).
4. **URL direta:** `?fase=…` continua levando direto à fase, para o e2e e para o professor. O padrão é o
   Treinamento, e `&modo=speedrun&dificuldade=facil` escolhe o Speedrun.
