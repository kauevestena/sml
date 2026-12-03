# Data Model: Mapa-múndi

**Feature**: `006-mapa-mundi`

## Mapa (`public/data/mapa.json`, `contracts/mapa.schema.json`)

```ts
interface NoMapa { id: string; tipo: 'base' | 'fase' | 'passagem'; mundo: number; x: number; y: number; fase?: string | null }
interface ArestaMapa { de: string; para: string; revela: { no: string; saida: 'final' | 'alternativa' } | null; pontos?: [number, number][] }
interface Mapa { largura: number; altura: number; mundos: { id: number; x0: number; x1: number }[]; nos: NoMapa[]; arestas: ArestaMapa[] }
```

Funções (`src/domain/mapa/grafo.ts`):
- `carregarMapa`;
- `arestasReveladas(mapa, { concluidas, saidas })`;
- `vizinhos`;
- `nosAlcancaveis`;
- `caminho(de, para)`;
- `vizinhoNaDirecao(no, dx, dy)`.

## Save (extensão da 004)

```ts
mapa: {
  posicao: string | null;     // nó do mapa
  concluidas: string[];       // fases
  saidas: string[];           // "faseId:final" | "faseId:alternativa"
  arestasVistas: string[];    // "de>para" já animadas
}
```

- `registrarConclusao(..., saida)` grava a saída, mas não move Romário no mapa.
- `moverNoMapa(save, no)` e `marcarArestasVistas(save, ids)`.

## Arquivo exportado

```json
{ "app": "str-super-topografo-romario", "versao": 1, "exportadoEm": "AAAA-MM-DD", "save": { … } }
```

`importarSave(texto, tipo)` devolve `ok` ou um motivo: `invalido`, `outroJogo` ou `outroSave`.

## Levantamento

- `ConfigLevantamento.rnAlternativa`.
- `Levantamento.saida`: `final`, `alternativa` ou `null`.
- `NivelamentoFase.saidaFase` e `terminaAoFechar`.
