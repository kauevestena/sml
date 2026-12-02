# Research: Fundação de plataforma

**Feature**: `001-fundacao-plataforma` | **Date**: 2026-12-01

## 1. Engine / framework

**Decision**: Phaser 4 (npm `phaser` 4.2.x, MIT) + TypeScript + Vite.

**Rationale**: build estático pequeno, publicado direto no GitHub Pages sem passo de exportação; maior ecossistema
de jogos 2D web; leitura nativa de mapas Tiled; roda em modo headless para testes; código-fonte texto puro
(revisável em PR e adequado a desenvolvimento orientado por specs). Phaser 4 é estável desde abril de 2026.

**Alternatives considered**:

| Opção | Licença | Por que não |
|---|---|---|
| Godot 4.x (GDScript) | MIT | Export web pesado (wasm ≈ 10 MB gz), só WebGL2, cenas `.tscn` menos revisáveis, testes mais trabalhosos. Vantagem perdida: rampas nativas (resolvidas aqui com terreno z(x) próprio). |
| GDevelop | MIT | Lógica em *event sheets*; mecânicas de topografia sob medida ficariam desajeitadas; ruim para SDD. |
| Kaplay (ex-Kaboom) | MIT | Ótimo para protótipo; física simplista e menos controle fino do "feel". |
| Excalibur.js | BSD-2 | TS nativo e limpo, mas ecossistema e exemplos de platformer menores. |
| Defold | Licença própria (não-OSI) | Licença; menos material em PT; Lua. |
| Engine própria em Canvas | — | Reinventar loader, áudio, cenas, entrada, escala. |
| SuperTux / UltraTux / TheXTech / Secret Maryo Chronicles | GPLv3 | GPL incompatível com o MIT do repo; os dois últimos carregam identidade de jogos Nintendo. Só como referência de design. |

## 2. Física do personagem

**Decision**: controlador cinemático próprio em `src/domain/fisica/` (TS puro), passo fixo 60 Hz, subpixels de
1/16 px, sem usar Arcade Physics nem Matter.js para o jogador.

**Rationale**: Arcade Physics não suporta rampas; Matter.js dá sensação "flutuante" e difícil de calibrar.
Platformers clássicos de 16 bits usam integração simples por quadro com tabelas de velocidade — fácil de
reproduzir e testar de forma determinística.

**Valores iniciais** (ordem de grandeza da documentação pública da comunidade de TAS — ex.: TASVideos, recursos de
*Super Mario World*: subpixels de 1/16 px, velocidade de corrida ≈ 36/16 px/quadro, disparada ≈ 48–49/16):
ver `data-model.md` (`ParametrosFisica`). São **pontos de partida** a calibrar em playtest; nenhum código ou asset
de terceiros é usado.

**Técnicas modernas adicionadas**: coyote time, jump buffer, correção de canto (escorregar 1–3 px ao bater a
quina da cabeça), limite de sub-passos.

## 3. Representação do terreno

**Decision**: perfil longitudinal z(x) como lista de trechos de polilinha (metros), lacunas = abismos; plataformas
AABB separadas.

**Rationale**: coincide com o objeto de estudo (perfil longitudinal de nivelamento); torna triviais o cálculo de
leituras, da linha de visada (o máximo de uma polilinha num intervalo está num vértice ou extremo) e o desenho do
perfil no relatório; colisão de rampa = "pé" do personagem segue z(x).

**Alternatives**: tiles de rampa (45°/22,5°) — limitam greides a poucos valores e complicam o cálculo de visadas;
polígonos genéricos com física — custo alto sem benefício.

## 4. Formato e editor de fases

**Decision**: formato JSON próprio (`contracts/fase.schema.json`) + script de conversão a partir do Tiled
(`scripts/tiled-para-fase.ts`), usando camadas de objetos (polilinha do perfil, retângulos, pontos).

**Rationale**: esquema estável, validável e legível em diffs; o Tiled é só ferramenta de autoria.
LDtk (MIT) é alternativa válida, mas o suporte a polilinhas livres do Tiled encaixa melhor no perfil z(x).

## 5. Entrada

**Decision**: camada de ações (`mover`, `pular`, `correr`, `instalar`, `pausa`) com três fontes: teclado
(Phaser Keyboard), Gamepad (Phaser Gamepad, *standard mapping*) e toque (botões virtuais próprios via Pointer).
Sem Ctrl/Cmd/Alt nas teclas padrão (conflitam com atalhos do navegador, ex.: Ctrl+W fecha a aba).

## 6. Escala e renderização

**Decision**: resolução interna 384×216; `pixelArt: true`, `roundPixels: true`; zoom inteiro calculado no
redimensionamento com faixas pretas ("letterbox").

## 7. Internacionalização

**Decision**: mini-módulo próprio `src/i18n/` com catálogos JSON `pt-BR.json` e `en.json` e teste que compara as
chaves. **Alternative**: i18next — desnecessário para o volume de texto (Princípio VIII).

## 8. Testes

**Decision**: Vitest (domínio, cobertura ≥ 90 %); Playwright (fumaça: página carrega, canvas desenha, uma fase de
teste inicia com Phaser em modo normal; screenshots só para depuração); Phaser em modo `HEADLESS` para testes de
integração de cenas quando necessário.

## 9. Deploy

**Decision**: GitHub Actions — CI (typecheck, lint, test, build) em PRs; `actions/deploy-pages` a partir da `main`.
Vite `base: '/str/'`. Nada depende de cabeçalhos HTTP customizados (o Pages não permite COOP/COEP), logo nada de
`SharedArrayBuffer`.

## 10. Fora de escopo (YAGNI)

PWA/offline com service worker, ranking online, editor de fases embutido — reavaliar após o MVP.
