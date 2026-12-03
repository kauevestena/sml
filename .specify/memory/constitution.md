<!--
Sync Impact Report
- Versão: 1.0.2 → 1.0.3 (PATCH)
- Alteração: Princípios II e III passam a cobrir também **Luizão** e **Teiúzito**, personagens do modo de disputa em
  tela dividida (spec 009; decisão do autor, 2026-12-03). Itens novos no checklist do III (emblema sem letra, sem
  alusão a personagens existentes).
- Princípios modificados: nenhum em substância (escopo dos Princípios II e III ampliado a novos personagens).
- Templates: plan-template.md ✅ | spec-template.md ✅ | tasks-template.md ✅
- TODOs: nenhum
- Histórico: 1.0.2 (2026-12-02) — parceiro renomeado de "Teiúzinho" para "Lagartonho"; 1.0.1 (2026-12-02) — "Lagartoshi" → "Teiúzinho", removida a nota sobre alusão de nome no checklist do
  Princípio III; 1.0.0 (2026-12-01) — criação dos princípios I–VIII e das seções de restrições, fluxo e governança.
-->

# Constituição do STR — Super Topógrafo Romário

Jogo didático de plataforma, para navegador, que ensina **nivelamento geométrico pelo método das visadas
iguais** e **nivelamento trigonométrico** (Topografia II). O jogador é Romário, um topógrafo de uniforme
laranja de alta visibilidade, acompanhado de **Lagartonho**, um lagarto teiú (lagarto-do-papo-amarelo) auxiliar
de topografia. No modo de disputa em tela dividida (spec 009), o segundo jogador é **Luizão**, de uniforme
amarelo-limão fluorescente, acompanhado de **Teiúzito**, outro teiú auxiliar, com a mesma função de Lagartonho.

## Princípios Fundamentais

### I. Correção Didática (INEGOCIÁVEL)

- Toda regra topográfica aplicada pelo jogo MUST ter fonte citada (Veiga, Zanetti & Faggion, 2012 —
  *Fundamentos de Topografia*, UFPR; e/ou ABNT NBR 13133:1994) com página/item.
- Valores normativos MUST viver em arquivo de parâmetros (`regras`), nunca espalhados no código.
- Qualquer valor que **não** venha de norma/apostila MUST ser rotulado como "parâmetro de jogo" no arquivo de
  parâmetros e na documentação.
- Cálculos (desnível, distância estadimétrica, tolerância, nivelamento trigonométrico) MUST reproduzir os
  exemplos resolvidos da apostila em testes automatizados.
- Simplificações didáticas (ex.: vista 2D, mira sempre a prumo quando fincada parada) MUST ser explicitadas em
  `docs/` como simplificações, não apresentadas como prática real.

### II. Segurança do Trabalho como Exemplo

- Romário, Lagartonho, Luizão e Teiúzito MUST aparecer sempre com os EPIs básicos (capacete com jugular, camisa de manga longa e
  calça de campo com faixas refletivas, botina). O jogo nunca mostra prática insegura como vantajosa.
- Cada EPI MUST ter tooltip/explicação curta (ex.: "Romário utiliza capacete visando a segurança do trabalho").
- Barreiras de segurança (fita zebrada, guarda-corpo) são parte das mecânicas e do discurso didático.

### III. Originalidade e Respeito à Propriedade Intelectual (INEGOCIÁVEL)

O jogo pode ter mecânicas de gênero de plataforma clássica (correr, pular, pisar, chutar objeto, mapa-múndi),
mas MUST NOT reproduzir nomes, personagens, arte, música, efeitos sonoros, fases ou visual de jogos existentes.
Checklist obrigatório em toda revisão de arte/áudio/fase:

- [ ] Nenhum sprite, tile, fonte, som ou música derivado de jogos Nintendo (ou de terceiros sem licença).
- [ ] Romário não usa boné com letra nem macacão; uniforme laranja de alta visibilidade com faixas refletivas e
      capacete de segurança; não se assemelha fisicamente a pessoas reais (inclusive ao ex-jogador Romário).
- [ ] Lagartonho é um teiú (padrão preto e branco, papo amarelo), **não é montável**, não tem sela e **não come
      inimigos com a língua**. O mesmo vale para Teiúzito.
- [ ] Luizão não usa boné, macacão nem a letra "L" no emblema (símbolo próprio de nível de bolha); não se parece
      fisicamente com pessoas reais nem aparece como variação de cor de Romário; Luizão e Teiúzito não aludem a
      personagens existentes (inclusive à dupla de irmãos de jogos clássicos).
- [ ] Tatu-bola não se assemelha a mascotes registrados (ex.: Fuleco, Copa 2014).
- [ ] Layout de fases e do mapa-múndi são originais (nenhuma fase "recriada").
- [ ] Todo asset de terceiros tem licença compatível registrada em `ASSETS.md` (preferência CC0; CC-BY com crédito).

### IV. Domínio Puro e Testado Primeiro

- A lógica de topografia, física do personagem e regras de jogo MUST ficar em `src/domain/` como TypeScript puro,
  **sem dependência do Phaser**, determinística (RNG com semente) e coberta por testes unitários (Vitest).
- Para o domínio, testes são escritos antes da implementação (vermelho → verde → refatorar).
- A camada Phaser (`src/game/`) só desenha, lê entrada e orquestra o domínio.

### V. Web Estática, Leve e Offline-amigável

- Deploy exclusivamente estático no GitHub Pages; sem backend, sem contas, sem coleta de dados pessoais,
  sem analytics de terceiros. Progresso salvo em `localStorage`.
- Sem dependência de cabeçalhos HTTP customizados (o Pages não os permite) — nada de `SharedArrayBuffer`.
- Orçamento: download inicial ≤ 3 MB (gzip), excluindo músicas carregadas sob demanda; primeira fase jogável em
  ≤ 5 s numa conexão de 10 Mbit/s; 60 fps estáveis em notebook de laboratório típico.

### VI. Sensação de Plataforma Clássica

- Física com passo fixo de 60 Hz, unidades em pixels/quadro com subpixels, parâmetros em arquivo
  (aceleração, velocidades de andar/correr/disparada, pulo variável, gravidades, coyote time, jump buffer).
- A sensação MUST ser validada por playtest registrado (ver specs) antes de considerar a fundação pronta.

### VII. Acessível, Inclusivo e Culturalmente Respeitoso

- Interface bilíngue PT-BR/EN; teclado remapeável (sem atalhos com Ctrl), gamepad e toque.
- Informação nunca transmitida só por cor (destaques com padrão/hachura e texto).
- Folclore e fauna brasileiros tratados com respeito: **nenhum animal é morto** — inimigos são afugentados,
  se enrolam ou fogem; personagens humanos do folclore não são alvo de "pisão".
- Conteúdo adequado para sala de aula de graduação.

### VIII. Simplicidade

- Só implementar o que uma spec aprovada pede (YAGNI). Complexidade extra MUST ser justificada na seção
  "Complexity Tracking" do `plan.md`.

## Restrições Técnicas

- **Stack**: Phaser 4 + TypeScript (strict) + Vite; Vitest (unitário); Playwright (fumaça e2e); ESLint + Prettier.
- **Mapas**: arquivos JSON versionados (formato definido em `specs/001-fundacao-plataforma/contracts/`),
  editáveis no Tiled.
- **Licenças**: código MIT (ver `LICENSE`); assets com licença registrada; **proibido** incorporar código GPL
  (SuperTux, TheXTech etc. podem ser estudados, não copiados).
- **Escala**: 1 m = 16 px (1 tile); resolução interna 384×216 com escala inteira.
- **Navegadores-alvo**: duas últimas versões de Chrome, Edge, Firefox e Safari (desktop), Chrome Android e
  Safari iOS.

## Fluxo de Desenvolvimento

- Fluxo Spec Kit: `/speckit-specify` → `/speckit-clarify` → `/speckit-plan` → `/speckit-tasks` →
  `/speckit-analyze` → `/speckit-implement`, uma feature por diretório em `specs/NNN-nome/`.
- Commits e PRs referenciam IDs de requisitos (ex.: `FR-012`, `SC-003`) e tarefas (`T014`).
- CI obrigatório em todo PR: typecheck, lint, testes unitários, build; deploy no Pages a partir de `main`.
- Mudanças em regras normativas exigem citação de fonte no PR.

## Governança

- Esta constituição prevalece sobre outras práticas do repositório. Toda spec/plan MUST passar pelo
  "Constitution Check" do `plan.md`.
- Emendas: PR que altera este arquivo, com justificativa, atualização do Sync Impact Report e da versão
  (SemVer: MAJOR remove/redefine princípio; MINOR adiciona princípio/seção; PATCH esclarece texto).
- Revisões de arte, áudio e fases MUST anexar o checklist do Princípio III preenchido.

**Version**: 1.0.3 | **Ratified**: 2026-12-01 | **Last Amended**: 2026-12-03
