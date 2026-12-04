# Implementation Plan: Disputa em tela dividida (Velocidade, Precisão e Pontos)

**Branch**: `009-versus-tela-dividida` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

## Summary

Duas pistas de levantamento sobre a mesma fase, uma por jogador. A entrega é dividida em três etapas (um PR cada):

- **A. Domínio e dados** (`src/domain/versus/`, `public/data/versus.json`): pontuação, decisão dos três modos,
  sessão (contagem, relógio, penalidades, janela final, limite de segurança), itens, placar, sementes por lance e
  `t_ref`; o `Levantamento` ganha `erroPorLance` (opcional) para a justiça entre pistas. `validar-fases` confere
  `versus.json` e o `t_ref` das 12 fases nas três dificuldades.
- **B. Entrada de dois jogadores:** atribuição de dispositivos ("aperte um botão"), conjuntos de teclas P1/P2,
  remapeamento por jogador sem conflito entre os conjuntos, preferências em chave própria de `localStorage`.
- **C. Duas pistas na tela:** lobby, tela dividida (empilhada e lado a lado), HUD por pista, itens, pausa conjunta,
  resultado com revanche e placar, e2e.

## Decisões de arquitetura

- **Uma cena Phaser por pista.** A `CenaFase` já é autossuficiente; em vez de duas câmeras numa cena, rodam duas
  instâncias (`Pista1`, `Pista2`) cada uma com sua câmera/`viewport` de 384×216. Cada pista recebe, nos dados de
  `init`, um **contexto de pista**: seu `ControladorEntrada`, sua camada de HUD (HTML posicionada sobre a metade),
  sem toque e sem salvar nos saves. Isso evita refatorar a cena em "mundo" e "apresentação".
- **Sem vidas:** o modo de disputa troca a "derrota" do Speedrun por "volta ao último ponto seguro + penalidade de
  tempo" (FR-007); a conclusão não grava recorde nem save.
- **Erros iguais para os dois:** `Levantamento` com `erroPorLance` sorteia cada lance a partir de (semente da disputa,
  seção, tentativa, nº do lance); a perturbação por item usa fluxo próprio e não desloca os sorteios do rival.
- **`t_ref`** vem da corrida de referência (`tempoReferenciaS`), calculada ao entrar na disputa (≈ 50 ms) e conferida
  no `validar-fases`.
- **Tela:** o jogo passa a ter tamanho lógico variável (384×432 empilhado ou 768×216 lado a lado) só na cena de
  disputa; o `ajustarEscala` usa o tamanho atual do canvas.

## Technical Context

TypeScript, Phaser 3; nenhuma dependência nova. `src/domain/versus/` é puro e determinístico.

## Constitution Check

| Princípio | Gate | Status |
|---|---|---|
| I. Correção Didática | Tolerância e fechamento continuam os da 002; nenhum valor normativo novo | ✅ |
| II. Segurança do Trabalho | Luizão e Teiúzito com EPIs básicos (etapa C) | ⏳ |
| III. Originalidade/IP | Luizão/Teiúzito originais (008 US5, etapa C) | ⏳ |
| IV. Domínio puro testado | `src/domain/versus/` testado antes | ✅ (etapa A) |
| V. Sem backend | Só preferências locais, sem ranking | ✅ |
| VII. Acessibilidade | P1/P2 por rótulo e borda com padrão, não só cor (etapa C) | ⏳ |

## Project Structure

```text
public/data/versus.json                      # parâmetros (tipo jogo)
specs/009-.../contracts/versus.schema.json
src/domain/versus/{parametros,pontuacao,decisao,sessao,itens,placar,semente,referencia}.ts
src/domain/nivelamento/levantamento.ts       # erroPorLance (opcional)
tests/unit/domain/versus/*
```
