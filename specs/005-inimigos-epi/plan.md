# Implementation Plan: Bestiário brasileiro, pisão, tatu-bola e EPIs como power-ups

**Branch**: `005-inimigos-epi` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

## Summary

Implementa o bestiário brasileiro e folclórico (8 criaturas: tatu-bola, quero-quero, formigueiro de saúvas,
pernilongos, marimbondos, redemoinho do Saci, Boitatá e Mula-sem-cabeça), ativos exclusivamente no **Speedrun
Difícil**, sem nenhuma animação de morte (pisão e interações apenas afugentam ou enrolam). O **tatu-bola** enrola
ao ser pisado, pode ser chutado ou carregado/arremessado com **luvas de raspa**, afugenta outras criaturas e
perturba a mira de ré (assim como o redemoinho do **Saci**, dissipável em disparada), somando 5–30 mm de erro ao
lance e registrando o alerta na caderneta (Veiga et al. 2012, p. 209–210). Os **EPIs básicos** (NR-6) permanecem
sempre visíveis e os **EPIs complementares** (**perneira**, **luvas de raspa** e **repelente**) saem de **caixas
de equipamento** abertas com o botão de ação no Difícil, além de contar com a tela **EPIs e Bestiário** (acessível
no Título, Mapa e Pausa) com fichas culturais/ecológicas desbloqueadas ao primeiro encontro.

## Technical Context

Igual à 004: TypeScript 6.0 (strict), Phaser 4.2.1, Vite 8.4, Vitest 5.1 (cobertura V8), Playwright 1.63, Ajv 8.20.
Nenhuma dependência externa nova; toda a arte em pixel art de 16 bits gerada por código em `src/game/arte/`.

## Constitution Check

| Princípio | Gate | Status |
|---|---|---|
| I. Correção Didática | Perturbação do PM fundamentada em Veiga et al. 2012, p. 209–210; `perturbacaoPmMm: [5, 30]` em `regras.json`; parâmetros de IA/EPI rotulados `"tipo": "jogo"` em `inimigos.json` | ✅ |
| II. Segurança do Trabalho | EPIs básicos permanentes com tooltips (NR-6); Romário nunca perde EPI básico ao sofrer dano; EPIs complementares com função real de campo | ✅ |
| III. Originalidade/IP | Bestiário da fauna/folclore brasileiros; tatu-bola naturalista (*Tolypeutes tricinctus*, sem semelhança com Fuleco); caixas abertas com botão de ação (não blocos golpeados por baixo); tudo registrado em `ASSETS.md` | ✅ |
| IV. Domínio puro testado | `src/domain/inimigos/**`, extensão de `levantamento.ts` e `save.ts` em TypeScript puro, determinístico, com testes Vitest escritos antes | ✅ |
| V. Web estática | Bestiário salvo em `localStorage`; orçamento de tamanho inalterado (< 0,5 MB gzip) | ✅ |
| VI. Sensação clássica | Quique no pisão em 60 Hz com altura sensível ao botão Pular; invulnerabilidade piscando de 2 s; chute e arremesso responsivos | ✅ |
| VII. Acessível e respeitoso | 0 animações de morte (SC-001); Saci é redemoinho não pisável; fichas de conservação; interface bilíngue PT-BR/EN | ✅ |
| VIII. Simplicidade | Catálogo único alimenta domínio, cena e enciclopédia; sem teclas novas (reaproveita Correr/ação e Instalar) | ✅ |

## Source Code (incremento)

```text
public/data/inimigos.json                        # parâmetros de jogo: pisão, EPIs e 8 criaturas
public/data/fases/teste-005.json                 # fase de teste com nivelamento, criaturas e caixas
specs/001-fundacao-plataforma/contracts/fase.schema.json  # enum e validação de entidades (caixa, criaturas)
specs/004-modos-dificuldade/contracts/save.schema.json    # campo bestiario no save
specs/005-inimigos-epi/contracts/inimigos.schema.json     # esquema de inimigos.json
src/domain/inimigos/catalogo.ts                  # tipos e metadados das 8 criaturas e 7 EPIs
src/domain/inimigos/parametros.ts                # carga e validação de inimigos.json
src/domain/inimigos/epi.ts                       # EstadoEpi, perneira/luvas/repelente, caixas de equipamento
src/domain/inimigos/criaturas.ts                 # máquina de estados, IA, pisão, tatu-bola, Saci e eventos
src/domain/nivelamento/levantamento.ts           # perturbarRe() determinístico (5–30 mm)
src/domain/nivelamento/trigonometrico.ts         # propagação de perturbacaoMm e alerta no trigonométrico
src/domain/progresso/save.ts                     # bestiario[] e encontrarCriatura()
src/game/arte/inimigos.ts                        # sprites 16 bits das 8 criaturas, caixa e ícones de EPI
src/game/arte/texturas.ts                        # registro das novas texturas e animações
src/game/inimigos/ControleInimigos.ts            # sprites das criaturas/caixas, avisos e integração com a cena
src/game/scenes/Bestiario.ts                     # tela HTML bilíngue de EPIs (NR-6) e Bestiário (FR-005/006/009)
src/game/scenes/{Boot,FaseTeste,Hud,Pausa,Mapa,Titulo}.ts # carga, passo fixo, HUD de EPIs e acesso ao Bestiário
src/game/nivelamento/{ControleLevantamento,Resultado}.ts  # mira perturbada, pulo de Lagartonho e nota didática
src/i18n/{pt-BR,en}.json                         # textos de EPIs, criaturas, avisos, derrotas e enciclopédia
scripts/{validar-fases,tiled-para-fase}.ts       # validação de inimigos.json/entidades e conversão do Tiled
tests/unit/domain/inimigos/*.test.ts             # testes unitários TDD do domínio
tests/e2e/inimigos.spec.ts                       # testes e2e de pisão, tatu-bola, Saci, EPIs e Bestiário
```

## Key Design Notes

- **Ativação estrita no Difícil**: `CenaFase` instancia `ControleInimigos` somente quando `partida.inimigos` é
  verdadeiro (`modo === 'speedrun' && dificuldade === 'dificil'`). Também adicionamos entidades de criaturas e
  caixas em `teste-004.json` (além da dedicada `teste-005.json`) para validar que Treinamento/Fácil/Médio continuam
  limpos na mesma fase.
- **Perturbação do PM**: `ControleLevantamento.perturbarMiraEm(xM)` sacode visualmente o sprite da mira atingida,
  chama `lev.perturbarRe()` e exibe o aviso didático com referência a Veiga et al. (2012, p. 209–210). Na tela de
  resultado, lances com alerta `perturbado` exibem nota explicativa dedicada.
- **Lagartonho intocável**: quando o tatu-bola rolando cruza `lagarto.x`, `ControleLevantamento.pularTatu(xM)` faz
  um pequeno arco vertical no sprite sem cancelar o tween de caminhada nem os timers de leitura (edge case 3).
- **HUD e feedback visual**: o canto direito do HUD exibe os EPIs complementares ativos (`Perneira`, `Luvas`,
  `Repelente Xs`); Romário pisca durante os `2 s` de invulnerabilidade após perder a perneira e exibe partículas
  sutis quando o repelente está ativo.

## Complexity Tracking

Nenhuma violação da constituição. Todas as 8 criaturas da tabela de `FR-001` são implementadas num único módulo de
domínio enxuto (`criaturas.ts`) parametrizado por `public/data/inimigos.json`.

