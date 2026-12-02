# Data Model: Modos de jogo, dificuldades, vidas e checkpoints

**Feature**: `004-modos-dificuldade`

## Parâmetros dos modos (`public/data/modos.json`, `contracts/modos.schema.json`)

| Campo | Tipo | Valor inicial | Uso |
|---|---|---|---|
| `vidasIniciais` | inteiro ≥ 1 | 5 | save novo e depois do game over (FR-006) |
| `piquetesPorVida` | inteiro ≥ 1 | 100 | +1 vida (FR-006) |
| `recuoCheckpointM` | número ≥ 0 | 5 | a frente recomeça esta distância atrás do checkpoint |
| `margemReferencia` | número ≥ 0 | 0,2 | SC-002 (Difícil) |
| `dificuldades.{facil,medio,dificil}` | `{ gracaS, velocidadeMS, inimigos }` | 8/2,0/não · 5/3,0/não · 4/3,5/sim | FR-003, FR-005 |

## Domínio (`src/domain/modos/`)

```ts
type Modo = 'treinamento' | 'speedrun';
type Dificuldade = 'facil' | 'medio' | 'dificil';

interface RegrasPartida {            // regrasDaPartida(modo, dificuldade, parametros)
  colapso: { gracaS: number; velocidadeMS: number } | null;   // null no Treinamento
  inimigos: boolean;                 // só Speedrun Difícil (FR-005)
  vidas: boolean;                    // derrotas custam vida (só Speedrun)
  quedaDerrota: boolean;             // cair no abismo derrota (Speedrun) ou leva ao último PM (Treinamento)
}

interface FrenteColapso { x0: number; x: number; gracaS: number; velocidadeMS: number; tempoS: number }
// criarFrente(x0, regras) · avancarFrente(f, dtS) · emGraca(f) · restanteGracaS(f)
// xInicialFrente(xMin, checkpoint | null, recuo)

type MotivoDerrota = 'colapso' | 'alcancado' | 'queda' | 'rejeitado' | 'dano';
// verificarDerrota({ xFrente, xProtegido, xRomario }) → 'colapso' | 'alcancado' | null
// pontoProtegido(estado, { xReAtual, xReLance }) → x | null   (tabela da research §5)
```

## Progresso (`src/domain/progresso/save.ts`, `contracts/save.schema.json`)

```ts
interface Recorde { tempoS: number | null; estrelas: 0 | 1 | 2 | 3; data: string /* AAAA-MM-DD */ }
type ChaveRecorde = 'treinamento' | Dificuldade;

interface Save {
  versao: 1;
  tipo: Modo;
  vidas: number;                     // usado só no Speedrun
  piquetes: number;                  // 0 … piquetesPorVida − 1
  ultimaDificuldade: Dificuldade;    // pré-seleção (FR-001)
  mostrarMotivos: boolean;           // padrão: true no Treinamento, false no Speedrun
  mapa: { posicao: string | null; concluidas: string[] };
  recordes: Record<string /* faseId */, Partial<Record<ChaveRecorde, Recorde>>>;
}
```

Operações puras, que devolvem um novo save:
- `saveNovo(tipo, p)`;
- `normalizarSave(bruto, tipo, p)`: campo inválido → padrão;
- `perderVida(save, p)` → `{ save, fimDeJogo }`: no fim de jogo, as vidas voltam a `vidasIniciais`;
- `coletarPiquetes(save, n, p)` → `{ save, vidasGanhas }`;
- `registrarConclusao(save, faseId, chave, { tempoS, estrelas }, data)` → `{ save, novoTempo, novasEstrelas }`;
- `resumoSave(save)` → `{ concluidas, estrelas, vidas }`.

## Seções (`src/domain/nivelamento/secoes.ts`)

```ts
interface SecaoDef { indice: number; rnInicial: RNSecao; rnFinal: RNSecao }
// secoesDaFase(def): RNs inicial, intermediárias e final ordenadas por x

interface SecaoFechada { indice: number; lances: Lance[]; resultado: ResultadoFechamento; tentativa: number }
interface RetomadaNivelamento { fechadas: SecaoFechada[]; tentativa: number }

class NivelamentoFase {
  secoes: SecaoDef[]; fechadas: SecaoFechada[]; atual: Levantamento;
  get checkpoint(): RNSecao | null;   // RN final da última seção fechada
  get ultima(): boolean;
  concluirSecao(): 'proxima' | 'fim';  // só com resultado não rejeitado
  reiniciarSecao(): void;
  retomada(): RetomadaNivelamento;
  get estrelas(); get situacao(); linhasCaderneta();
}
```

`ConfigLevantamento` ganha campos opcionais:
- `lancesAnteriores`: numeração contínua de lances e PMs;
- `miraInicial`: a mira que já está na RN;
- `secao`: entra na semente do sorteio, e a seção 0 não muda.

## Piquetes (`src/domain/fase/piquetes.ts`)

- **Entidade da fase:** `{ "tipo": "piquete", "x": 42, "z": 101.5 }`. Se `z` for omitido, o piquete fica 0,8 m
  acima do terreno.
- **Funções:**
  - `piquetesDaFase(def, perfil)` → `{ id, x, z }[]`, com ids `piquete-<i>`;
  - `coletarPiquetes(lista, coletados, xR, zR)` → ids novos, quando estão a até 0,6 m na horizontal e 1,6 m na
    vertical do pé de Romário.
- **Inimigos:** `entidadesAtivas(def, regrasPartida)` descarta as entidades de inimigo quando
  `inimigos === false`.

## Sessão da fase (jogo, `FaseTeste.ts`)

```ts
interface Retomada {
  nivelamento: RetomadaNivelamento;
  tempoS: number;
  piquetesColetados: string[];
}
// init({ faseId, modo, dificuldade, semente, retomada? })
```
