# Data Model: Fundação de plataforma

**Feature**: `001-fundacao-plataforma` | **Date**: 2026-12-01

Unidades: física em **px/quadro** (60 quadros/s) no arquivo e em **ponto fixo de 1/256 px** no controlador; mundo
em **metros** nos arquivos de fase (1 m = 16 px).

## ParametrosFisica (`public/data/fisica.json`)

Valores **iniciais**, a calibrar em playtest (Princípio VI). Ver `research.md` §2.

| Campo | Valor inicial | Unidade | Observação |
|---|---|---|---|
| `andarVelMax` | 1.25 | px/quadro | ≈ 4,7 m/s |
| `correrVelMax` | 2.25 | px/quadro | ≈ 8,4 m/s |
| `disparadaVelMax` | 3.0 | px/quadro | ≈ 11,3 m/s |
| `disparadaQuadros` | 112 | quadros | correndo no chão na vel. máx. para encher o medidor (~1,9 s) |
| `aceleracaoChao` | 0.09375 | px/quadro² | 1,5/16 |
| `atritoChao` | 0.0625 | px/quadro² | sem entrada |
| `derrapagem` | 0.1875 | px/quadro² | entrada oposta ao movimento |
| `aceleracaoAr` | 0.09375 | px/quadro² | |
| `puloVelInicial` | `[{ "velXAte": 1.0, "vy": -5.0 }, { "velXAte": 2.0, "vy": -5.25 }, { "velXAte": 2.75, "vy": -5.5 }, { "velXAte": 99, "vy": -5.75 }]` | px/quadro | maior com mais velocidade horizontal |
| `gravidadeSegurando` | 0.1875 | px/quadro² | subindo com "pular" segurado |
| `gravidade` | 0.375 | px/quadro² | demais casos |
| `quedaMax` | 4.0 | px/quadro | |
| `coyoteQuadros` | 6 | quadros | |
| `bufferPuloQuadros` | 6 | quadros | |
| `correcaoCantoPx` | 3 | px | |
| `snapDescidaPx` | 4 | px | |
| `greideMaxCaminhavel` | 1.0 | m/m | 100 % |
| `fatorSubida` | 0.5 | — | vMax·(1 − fator·greide) subindo |
| `fatorDescida` | 0.25 | — | vMax·(1 + fator·greide) descendo |
| `hitbox` | `{ "largura": 12, "altura": 28 }` | px | ≈ 0,75 × 1,75 m |

Conferência: pulo parado segurado ≈ 67 px (≈ 4,2 m); pulo correndo cobre ≈ 7 m na horizontal; em disparada ≈ 10 m
(define a largura máxima de abismos puláveis — spec 003).

## PerfilTerreno

- `trechos: Trecho[]` — ordenados por x, sem sobreposição; espaço entre trechos = lacuna (abismo).
- `Trecho.vertices: [x: number, z: number][]` — metros, x estritamente crescente, z = cota (mesmo referencial das RNs).
- Operações: `z(x)`, `greide(x)` (do segmento; vértice usa o segmento à direita), `emLacuna(x)`,
  `maxZ(a, b)` (máximo num intervalo = máximo entre extremos e vértices internos), `trechoDe(x)`.
- Validação: ≥ 2 vértices por trecho; |greide| ≤ `greideMaxCaminhavel` (aviso acima de 25 % — spec 007).

## Plataforma

- `x`, `zTopo`, `largura`, `altura` (m); `tipo`: `"solida"` | `"atravessavel"`.

## EstadoJogador

- `x`, `y` (inteiros em 1/256 px; `x` = centro, `y` = pé), `vx`, `vy` (1/256 px/quadro), `noChao`, `apoio`
  (terreno/plataforma), `direcao` (±1), `medidorDisparada`, `quadrosCoyote`, `quadrosBufferPulo`, `pulando`,
  `quadrosAtravessar`, `estado`
  (`parado|andando|correndo|disparada|derrapando|subindo|caindo`).
- Transições disparam eventos de domínio: `pulou`, `aterrissou`, `caiuNaLacuna`, `bateuCabeca`.

## AcoesEntrada

- `mover: -1|0|1` (e `cima`, `baixo`), `pular`, `correr`, `instalar`, `pausa` — cada uma com `pressionado`,
  `segurado`, `solto` por quadro.

## Configuracoes (`localStorage["str.config"]`)

```json
{
  "versao": 1,
  "idioma": "pt-BR",
  "teclado": { "esquerda": ["ArrowLeft", "KeyA"], "direita": ["ArrowRight", "KeyD"], "cima": ["ArrowUp", "KeyW"],
               "baixo": ["ArrowDown", "KeyS"], "pular": ["KeyZ", "Space"], "correr": ["KeyX", "ShiftLeft"],
               "instalar": ["KeyC"], "pausa": ["Escape", "Enter"] },
  "volumes": { "musica": 0.7, "efeitos": 0.8 },
  "toque": { "opacidade": 0.5, "tamanho": 1.0 }
}
```

- Regras: nenhuma ação sem tecla; uma tecla não pode servir a duas ações; Ctrl/Meta/Alt rejeitados.
- Migração por `versao`; JSON inválido → padrões (sem travar).

## Fase (subconjunto usado nesta feature)

Ver `contracts/fase.schema.json`. Campos usados aqui: `id`, `nome`, `perfil`, `plataformas`, `limites`, `inicio`.
Os demais (RNs, obstáculos, abismos marcados, entidades) são consumidos pelas specs 002–007.
