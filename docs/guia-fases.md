# Guia: criar uma fase (para professores e autores)

Meta (spec 007, SC-003): quem nunca mexeu no projeto cria e joga uma fase simples em **até 30 minutos**.
Não é preciso programar: a fase é um arquivo JSON, e o [Tiled](https://www.mapeditor.org) (gratuito) serve de
editor visual. O jogo não depende do Tiled em tempo de execução.

## Caminho rápido (Tiled → fase)

1. **Novo mapa** no Tiled: ortogonal, tiles de 16 × 16 px, 1 m = 16 px, eixo y para baixo.
2. **Propriedades do mapa:** `id` (ex.: `teste-900`), `mundo` (0–2), `nomePt`, `nomeEn`, `zReferencia` (cota, em
   metros, na linha y = 0; padrão 120). Opcionais: `visadaMaxM` (≤ 80; menor = mais decisões e menos caminhada) e
   `nivelamento = false` (fase só de plataforma).
3. **Camadas de objetos** (o nome da camada importa):

   | Camada | O que desenhar | Propriedades |
   |---|---|---|
   | `perfil` | Polilinhas do terreno. **Cada polilinha é um trecho**; o vão entre duas polilinhas vira um **abismo** (nivelamento trigonométrico). | — |
   | `plataformas` | Retângulos | `tipo` = `solida` ou `atravessavel` |
   | `marcadores` | Pontos: `inicio` (Romário) e as RNs (o nome é o id) | RN: `tipo` = `inicial`, `final`, `intermediaria` (checkpoint) ou `alternativa` (saída secreta). A cota vem do perfil. |
   | `obstaculos` | Retângulos onde não se instala nível nem mira (só o intervalo em x importa) | `tipo` = `agua`, `rocha` ou `lama` |
   | `obstrucoes` | Retângulos que bloqueiam a linha de visada (o **topo** do retângulo é a cota) | `tipo` = `rocha` ou `construcao` |
   | `entidades` | Pontos cujo nome é o tipo: `piquete`, `caixa`, `tatu`, `queroquero`, `formigueiro`, `pernilongos`, `marimbondos`, `saci`, `boitata`, `mula` | `caixa`: `conteudo`; `formigueiro`: `ate` (x final, em m); `z` (cota) opcional |

4. **Converta** e **valide:**

   ```bash
   npm run tiled-para-fase -- minha-fase.tmj public/data/fases/teste-900.json
   npm run validar-fases
   ```

5. **Jogue** direto pelo endereço: `http://localhost:5173/?fase=teste-900` (com `npm run dev`). Para ligar a fase ao
   mapa-múndi, aponte o campo `fase` de um nó de `public/data/mapa.json` para o `id` e acrescente o id a
   `FASES_CAMPANHA` em `src/game/fases.ts` (fases soltas entram em `FASES_DISPONIVEIS`).

## O que o validador confere

`npm run validar-fases` (roda no CI) checa o esquema, a consistência geométrica (RNs sobre o perfil, abismos
iguais às lacunas) e a **nivelabilidade**: existe uma sequência de lances válidos da RN inicial à final, usando o
trigonométrico só onde há abismo. Também mostra, por fase:

- número mínimo de lances e de lances trigonométricos;
- **tempo mínimo estimado** do jogador de referência;
- **margem sobre o colapso** em cada dificuldade (no Difícil precisa ser ≥ 20 %: senão a fase reprova).

Avisos (não reprovam): lance com mais de 15 s de caminhada sem decisão (risco de **tédio**) e tempo mínimo fora de
25–180 s.

## Receita de uma fase boa

- **Desafiadora, nunca entediante nem impossível.** Se der tédio, reduza `visadaMaxM`, encurte a fase ou
  adicione um obstáculo; se der impossível, suavize o greide ou encurte os trechos íngremes.
- **Greide ≤ 25 %** (realismo; Princípio I). Rampas mais íngremes só como plataformas decorativas.
- **Extensão** entre 200 e 1200 m (≈ 4–20 lances).
- **Fases íngremes** pedem um **prelúdio suave** no começo (a frente do colapso sai em 4–8 s) para o Difícil caber.
- **Obstruções de visada** baixas (topo ≤ 1 m acima do chão do nível): a linha de visada passa a 1,5 m do chão.
- Declare **piquetes** e uma **caixa de equipamento**; criaturas só nas fases não bônus (e Boitatá/Mula só no
  Mundo 2). Nenhum animal morre no jogo.
- Cada valor numérico de regra fica em `public/data/regras.json`; o que for só de jogo é `"tipo": "jogo"`.
- Textos (nome, "conteúdo didático" do mapa) vão **só** nos catálogos `src/i18n/pt-BR.json` e `en.json`.
