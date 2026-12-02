# Research: Bestiário brasileiro, pisão, tatu-bola e EPIs como power-ups

**Feature**: `005-inimigos-epi` | **Date**: 2026-12-02

## 1. Escopo e ativação por modo/dificuldade (FR-001, FR-005, FR-006; spec 004 FR-005)

- **Decision**: Inimigos e caixas de equipamento só são instanciados quando `regrasPartida.inimigos === true`
  (unicamente em **Speedrun Difícil**). Em Treinamento, Fácil e Médio, `entidadesAtivas()` já descarta tudo exceto
  `piquete`. Os EPIs básicos continuam permanentes em todos os modos, e todos os EPIs (básicos e complementares) e
  o Bestiário ficam acessíveis nos menus (Título, Mapa e Pausa).
- **Rationale**: Alinha `spec 004` FR-005 com `spec 005` FR-006 e `docs/decisoes.md` §4 (decisão do autor de
  2026-12-02: caixas só no Difícil; nos demais modos os EPIs aparecem no menu com tooltip).
- **Alternatives considered**: Caixas em Fácil/Médio apenas decorativas — descartado por criar expectativa mecânica
  sem inimigos correspondentes.

## 2. Nenhum animal morre — estados de afugentamento (Princípio VII, FR-002, SC-001)

- **Decision**: Não existe estado "morto" nem animação de morte no domínio ou na arte. Toda neutralização leva ao
  estado `fugindo` (voa para o alto, corre para a toca, escala para fora ou dissipa o redemoinho) seguido de
  `inativa` quando sai de cena:
  - **Quero-quero** pisado ou atingido pelo tatu: bate asas e voa para cima/fora da tela.
  - **Tatu-bola** pisado: entra em `enrolada` (defesa natural de *Tolypeutes tricinctus*) por `enroladoS` (8 s);
    esgotado o tempo parado, desenrola e entra em `fugindo` rumo à toca (sem ferir Romário ao desenrolar).
  - **Inimigo empurrado ao abismo ou alcançado pela frente de colapso**: entra em `fugindo` (salta/voa/escala),
    nunca cai morto no abismo (edge case 2).
  - **Saci**: aparece exclusivamente como um **redemoinho** de folhas e poeira (nunca humanoide pisável — Princípio
    VII); em disparada, dissipa-se com risada textual no aviso.
  - **Mula-sem-cabeça**: tratada apenas como criatura folclórica ígnea que faz investidas horizontais contadas (3
    investidas) e depois foge (`fugindo`), sem explorar elementos religiosos da lenda.
- **Rationale**: Cumpre integralmente o Princípio VII e SC-001 (0 animações de morte).

## 3. Física e interações no domínio puro (Princípio IV, FR-001..FR-003)

- **Decision**: Toda a simulação de criaturas, caixas e EPIs fica em `src/domain/inimigos/`, em coordenadas métricas
  (`x`, `z` em metros; passo fixo de `1/60 s`), sem depender de Phaser:
  - **Pisão vs. contato lateral**: há pisão quando a criatura é `pisavel` (`tatu-bola` em `ativa` ou `rolando` fora
    da graça de chute; `quero-quero` em `ativa`) e Romário está descendo (`vyPxQ > 0`) com o pé na metade superior
    da criatura (`zRomario >= zCriatura + 0.45 * altura`). O pisão emite evento `pisao`, que aplica impulso vertical
    `pisaoVyPxQ` (`-4,5 px/quadro`; segurando Pular, `controlador.ts` mantém `gravidadeSegurando`, resultando num
    quique mais alto, fiel aos platformers de 16 bits).
  - **Tatu-bola enrolado (`enrolada`)**:
    - Com **luvas de raspa** (`epi.luvas === true`) e botão **Correr / ação** segurado (`correndo === true`):
      Romário pega e carrega a bola (`carregada`); ao soltar Correr, arremessa-a à frente (`rolando`) com graça de
      toque (`0,25 s`) para não atingir o próprio Romário no quadro do arremesso.
    - Sem luvas ou sem segurar Correr: encostar chuta a bola na direção oposta (`rolando`, `10 m/s`), também com
      `0,25 s` de graça.
  - **Tatu-bola rolando (`rolando`)**: acompanha `perfil.z(x)`, quica em paredes sólidas, barreiras ativas e degraus
    íngremes; ao chegar à borda de um abismo, entra em `fugindo` (edge case 2); afugenta outras criaturas móveis no
    caminho; ao cruzar a mira de ré, perturba o PM; se passar por Lagartonho, este dá um pulinho sem interromper a
    leitura (edge case 3).
- **Rationale**: Determinístico, 100 % testável em Vitest sem canvas/navegador e desacoplado da renderização.

## 4. Perturbação do ponto de mudança (FR-004; Veiga et al. 2012, p. 209–210)

- **Decision**: Quando o tatu-bola rolando ou o redemoinho do Saci atinge a mira de ré (`|x - xRe| <= alcance`), o
  levantamento sorteia um deslocamento vertical em `regras.erro.perturbacaoPmMm` (`[5, 30] mm`, já presente em
  `public/data/regras.json`) usando o RNG determinístico da seção (`lev.perturbarRe()`), uma única vez por PM
  (`re.perturbacaoMm === 0`).
  - No lance geométrico seguinte, `simularLance` já soma `perturbacaoMm` à leitura de ré e inclui `'perturbado'` em
    `alertas` (implementado na spec 002).
  - No lance trigonométrico seguinte, `simularLanceTrig` passa também a incorporar `perturbacaoMm` de `pontoRe` no
    desnível observado e a emitir `'perturbado'` na caderneta.
  - Um aviso imediato no HUD e uma nota didática na tela de resultado explicam que o ponto de mudança não pode se
    mover entre a leitura de vante e a de ré (Veiga et al. 2012, p. 209–210; papel da sapata).
- **Rationale**: Reaproveita o gancho deixado pela spec 002 em `PontoMudanca.perturbacaoMm` e `AlertaLance`,
  cobrindo tanto lances geométricos quanto trigonométricos com fonte bibliográfica explícita.

## 5. EPIs e caixas de equipamento (FR-005..FR-007, US4)

- **Decision**:
  - **EPIs básicos (permanentes, NR-6)**: capacete com jugular, camisa de manga longa com faixas refletivas, calça
    de campo com faixas refletivas e botina de segurança. Romário nunca perde os EPIs básicos ao sofrer dano (edge
    case 4).
  - **EPIs complementares (power-ups acumuláveis)**:
    1. **Perneira** (`perneira`): absorve 1 contato de dano; ao absorver, é consumida e concede `2,0 s` de
       invulnerabilidade piscando (`invulneravelS: 2`). Sem perneira (e fora da invulnerabilidade), o dano causa
       derrota por motivo `'dano'` (−1 vida no Speedrun, retomando no checkpoint).
    2. **Luvas de raspa** (`luvas`): permitem carregar o tatu-bola enrolado segurando Correr e arremessá-lo ao
       soltar; duram até o fim da tentativa.
    3. **Repelente** (`repelente`): dura `15,0 s` (`repelenteS: 15`); enquanto ativo, nuvens de **pernilongos** e
       enxames de **marimbondos** fogem de Romário e não causam dano.
  - **Abertura da caixa**: caixas pousadas no chão/plataforma abrem com um aperto do botão de ação (`correr`,
    rotulado "Correr / ação" / "Run / action") quando Romário está a até `1,1 m`, ou com `instalar` quando fora da
    faixa válida e longe da troca de prisma, exibindo etiqueta de tecla sobre a caixa fechada e tooltip de segurança
    ao coletar. As caixas abertas não sobrevivem como fonte infinita numa mesma tentativa, mas reaparecem após
    derrota para o jogador não ficar sem proteção após voltar ao checkpoint.
- **Rationale**: Identidade própria (sem blocos golpeados por baixo — FR-007) e ergonomia sem adicionar nova tecla.

## 6. Bestiário e fichas de EPIs (FR-005, FR-006, FR-009)

- **Decision**: Criar a tela HTML `Bestiario` acessível na **Pausa**, no **Mapa** e no **Título** ("EPIs e
  Bestiário"):
  - Aba/seção **EPIs**: lista sempre visível dos 4 EPIs básicos e dos 3 complementares, com ícone em pixel art e
    explicação de segurança do trabalho (NR-6) em PT-BR e EN (cumpre FR-005, FR-006 e SC-003).
  - Aba/seção **Bestiário**: lista das 8 criaturas; cada criatura é desbloqueada no `Save` (`bestiario: string[]`)
    assim que Romário se aproxima dela em jogo (primeiro encontro — FR-009), exibindo sprite, bioma, comportamento,
    curiosidade cultural/ecológica e nota de conservação (ex.: *Tolypeutes tricinctus* vulnerável/ameaçado). No
    Título, mostra a união dos encontros dos saves.
- **Rationale**: Permite estudar todos os EPIs mesmo no Treinamento (FR-006) e recompensa os encontros no Difícil
  (FR-009), já deixando pronto o gancho da "Base de campo" da spec 006 (FR-006 da 006).

