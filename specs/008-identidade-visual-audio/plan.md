# Implementation Plan: Identidade visual, personagens e áudio

**Branch**: `008-identidade-visual-audio` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

## Summary

A 008 reúne arte e áudio. A arte de Romário, Lagartonho, dos mundos e da UI já existe como pixel art procedural
(`src/game/arte/`); o que faltava de novo é a **trilha sonora** (US4), feita nesta etapa. Os itens visuais
restantes (animações mínimas, Luizão/Teiúzito, contraste do HUD, testes às cegas) ficam em tarefas próprias.

- **Partituras** em `public/data/musica/*.json` (esquema `contracts/musica.schema.json`, `tipo jogo`): título, mapa,
  fase do Mundo 1 (baião), fase do Mundo 2 (choro), vitória e derrota; `efeitos.json` com as receitas dos efeitos.
- **Domínio** (`src/domain/audio/`, TypeScript puro e determinístico): carregadores, escala e terças/sextas paralelas,
  viola caipira (cebolão, cordas duplas, rasqueado) e **sequenciador** (andamento, laço sem emenda, transposição,
  variação por semente).
- **Jogo** (`src/game/audio/`): sintetizador Web Audio (pulso, triângulo, ruído e viola) e serviço de áudio (gesto
  inicial, aba oculta, volumes, pan, faixas por cena).
- **Ligação:** título e mapa tocam a sua faixa; a fase toca a do mundo; instalar, recusar, pisão, piquete, fita, seção e
  conclusão têm efeito; derrota e vitória têm faixa própria; Opções ganham os volumes de música e de efeitos.

## Technical Context

TypeScript, Web Audio API; nenhuma dependência nova. O Phaser segue com `noAudio` (o serviço próprio cuida do som).

## Constitution Check

| Princípio | Gate | Status |
|---|---|---|
| III. Originalidade/IP | Tudo sintetizado; melodias novas; "classic platformer" só como estilo; registro em `ASSETS.md` | ✅ (teste às cegas pendente, SC-004) |
| IV. Domínio puro testado | Sequenciador, viola, escala, partitura e efeitos testados antes | ✅ |
| VII. Acessibilidade | Nenhum aviso depende só de som: todo efeito tem aviso visual no HUD; volumes e mudo nas Opções | ✅ |

## Project Structure

```text
public/data/musica/*.json              # 6 faixas + efeitos
specs/008-.../contracts/{musica,efeitos}.schema.json
src/domain/audio/{escala,viola,partitura,efeitos,sequenciador}.ts
src/game/audio/{faixas,sintetizador,servico}.ts
tests/unit/domain/audio/*  tests/unit/game/servicoAudio.test.ts  tests/e2e/audio.spec.ts
```

## Notas

- Afinação tipo cebolão em Ré (A3 D4 F#4 A4 D5); os cursos graves têm a segunda corda em oitava.
- A faixa que já toca não reinicia quando a cena recomeça; vitória/derrota não são cortadas por faixas de fundo.
- `validar-fases` valida as partituras e os efeitos (esquema + carregadores).
