# Data Model: Bestiário brasileiro, pisão, tatu-bola e EPIs como power-ups

**Feature**: `005-inimigos-epi`

## Parâmetros (`public/data/bestiario.json`, `contracts/bestiario.schema.json`)

Por criatura: tamanho da caixa de colisão (`largura`, `altura` em m) e parâmetros de comportamento (research §3).
EPIs: `invulneravelS` (2), `repelenteS` (15), `alcanceCaixaM` (1) e `quiqueSemPulo` (0,7). Todos são `tipo jogo`.

## Entidades da fase (esquema de fase, `entidades[]`)

| `tipo` | Campos | Observação |
|---|---|---|
| `tatu`, `queroquero`, `pernilongos`, `marimbondos`, `saci` | `x`, `z` opcional | `z` omitido = no chão (voadores: a altura de voo vem dos parâmetros) |
| `formigueiro` | `x`, `props.ate` (m) | trilha de `x` a `props.ate` |
| `caixa` | `x`, `props.conteudo` ∈ `perneira`, `luvas`, `repelente` | só no Difícil |
| `piquete` | `x`, `z` opcional | spec 004 |

## Domínio (`src/domain/inimigos/`)

```ts
type TipoCriatura = 'tatu' | 'queroquero' | 'formigueiro' | 'pernilongos' | 'marimbondos' | 'saci';
type EstadoCriatura =
  | 'ativa' | 'enrolada' | 'rolando' | 'carregada'      // tatu
  | 'rasante' | 'voltando'                              // quero-quero, marimbondos
  | 'perseguindo' | 'afastada'                          // pernilongos, marimbondos
  | 'oculta' | 'fugindo' | 'dissipada' | 'fora';        // 'fora' = saiu de cena

interface Criatura {
  id: string; tipo: TipoCriatura; estado: EstadoCriatura;
  x: number; z: number;          // base da caixa (m)
  dir: 1 | -1; t: number;        // tempo no estado (s)
  x0: number; z0: number;        // origem: ninho, casa, toca
  x1: number;                    // fim da trilha (formigueiro) ou alvo do rasante
  perturbouEm: number | null;    // x da última mira perturbada (uma vez por mira)
}

interface ContextoCriaturas {
  perfil: Perfil; xMin: number; xMax: number;
  romario: { x: number; z: number; disparada: boolean };
  repelente: boolean;
  xMiraEmEspera: number | null;  // mira de ré que espera a próxima leitura
}

type EventoCriatura =
  | { tipo: 'perturbou'; id: string; x: number }
  | { tipo: 'afugentou'; id: string; alvo: string }
  | { tipo: 'caiuNaLacuna'; id: string }
  | { tipo: 'passouPor'; id: string; x: number };  // a bola passou por x (Lagartonho pula)

// atualizarCriaturas(criaturas, ctx, p, dt) → EventoCriatura[]
// interagir(criaturas, romario, epi, segurandoCorrer, p) → EventoInteracao[]
//   'pisou' | 'dano' | 'chutou' | 'pegou' | 'arremessou' | 'dissipou'
```

```ts
interface EstadoEPI {
  perneira: boolean; luvas: boolean;
  repelenteS: number; invulneravelS: number;
  carregando: string | null;      // id do tatu nas mãos
}
// sofrerDano(e, p) → 'imune' | 'perneira' | 'derrota'
// receberEPI(e, tipo, p) · avancarEPI(e, dt)
// caixaAoAlcance(caixas, abertas, x, z, p) → Caixa | null
```

## Progresso (`src/domain/progresso/bestiario.ts`)

Chave global `str.bestiario`: `{ versao: 1, encontradas: TipoCriatura[] }`, lida de forma tolerante.

## Levantamento

`perturbarRe(rng?) → { ok: true; mm } | { ok: false; motivo: 'rn' | 'jaPerturbado' | 'encerrado' }`: grava o erro
no ponto de ré em espera, usando um novo objeto, para não alterar o lance anterior.
