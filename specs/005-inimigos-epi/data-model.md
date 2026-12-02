# Data Model: Bestiário brasileiro, pisão, tatu-bola e EPIs como power-ups

**Feature**: `005-inimigos-epi`

## 1. Parâmetros de jogo (`public/data/inimigos.json`, `contracts/inimigos.schema.json`)

Todos os valores são parâmetros de jogo (`"tipo": "jogo"`). O intervalo normativo/didático da perturbação do PM
(`perturbacaoPmMm: [5, 30]`) permanece em `public/data/regras.json`.

| Campo | Tipo / Restrição | Valor inicial | Uso |
|---|---|---|---|
| `versaoEsquema` | `const: 1` | `1` | versão do arquivo |
| `pisaoVyPxQ` | `number < 0` | `-4.5` | velocidade vertical (px/quadro) aplicada a Romário no pisão |
| `alcanceEncontroM` | `number > 0` | `14` | distância horizontal para registrar 1º encontro no Bestiário (FR-009) |
| `epi.invulneravelS` | `number > 0` | `2` | invulnerabilidade piscando ao perder a perneira (US4.2) |
| `epi.repelenteS` | `number > 0` | `15` | duração do repelente contra insetos (FR-006, US4.3) |
| `epi.alcanceCaixaM` | `number > 0` | `1.1` | alcance horizontal para abrir caixa de equipamento (FR-007) |
| `criaturas.tatuBola` | `{ velocidadeMS, rolandoMS, enroladoS, gracaChuteS, alcanceMiraM }` (todos `> 0`) | `1.8 / 10 / 8 / 0.25 / 0.6` | US2, FR-003, FR-004 |
| `criaturas.queroQuero` | `{ gatilhoM, rasanteMS, alturaVooM, pausaS }` (`> 0`) | `9 / 6.5 / 2.6 / 1.2` | US1, FR-001 |
| `criaturas.formigueiro` | `{ larguraM }` (`> 0`) | `1.4` | FR-001 |
| `criaturas.pernilongos` | `{ gatilhoM, velocidadeMS, fugaMS, amplitudeM, frequenciaHz, alturaBaseM }` (`> 0`) | `12 / 2.2 / 5 / 0.45 / 1.2 / 1.1` | US4.3, US4.4, FR-001 |
| `criaturas.marimbondos` | `{ gatilhoM, velocidadeMS, fugaMS, alturaCasaM }` (`> 0`) | `7.5 / 3.6 / 5.5 / 2.4` | US4.3, FR-001 |
| `criaturas.saci` | `{ gatilhoM, velocidadeMS, alcanceMiraM }` (`> 0`) | `18 / 2.6 / 0.5` | US3, FR-001, FR-004 |
| `criaturas.boitata` | `{ velocidadeMS, amplitudeM, frequenciaHz, patrulhaM, alturaBaseM }` (`> 0`) | `2.8 / 0.9 / 0.8 / 8 / 1.2` | FR-001 (Mundo 2) |
| `criaturas.mulaSemCabeca` | `{ gatilhoM, velocidadeMS, arenaM, investidas, pausaS }` (`> 0`, `investidas` inteiro `>= 1`) | `11 / 7.2 / 10 / 3 / 0.8` | FR-001 (Mundo 2) |

## 2. Catálogo (`src/domain/inimigos/catalogo.ts`)

```ts
type TipoCriatura =
  | 'tatu-bola'
  | 'quero-quero'
  | 'formigueiro'
  | 'pernilongos'
  | 'marimbondos'
  | 'saci'
  | 'boitata'
  | 'mula-sem-cabeca';

type TipoEpiBasico = 'capacete' | 'camisa' | 'calca' | 'botina';
type TipoEpiComplementar = 'perneira' | 'luvas' | 'repelente';
type TipoEpi = TipoEpiBasico | TipoEpiComplementar;

interface FichaCriaturaMeta {
  readonly tipo: TipoCriatura;
  readonly mundos: readonly (1 | 2)[];
  readonly pisavel: boolean;
  readonly afugentadaPorRepelente: boolean;
  readonly afugentadaPorTatu: boolean;
  readonly meiaLarguraM: number;   // > 0
  readonly alturaM: number;        // > 0
}
```

## 3. Entidades na fase (`specs/001-fundacao-plataforma/contracts/fase.schema.json`)

- **`EntidadeFase.tipo`**: enum `['piquete', 'caixa', ...TIPOS_CRIATURA]`.
- **`EntidadeFase.x`**: `number` (obrigatório, dentro dos limites do mundo).
- **`EntidadeFase.z`**: `number` opcional (cota da base; se omitido, usa `perfil.z(x)` ou a altura padrão da espécie).
- **`EntidadeFase.props`**:
  - Para `tipo === 'caixa'`: `{ epi: 'perneira' | 'luvas' | 'repelente' }` (obrigatório).
  - Para criaturas: `{ direcao?: -1 | 1; xMin?: number; xMax?: number }` (opcional).

## 4. EPIs e caixas (`src/domain/inimigos/epi.ts`)

```ts
interface EstadoEpi {
  perneira: boolean;
  luvas: boolean;
  repelenteRestanteS: number;      // >= 0
  invulneravelRestanteS: number;   // >= 0
}

interface CaixaEquipamento {
  readonly id: string;             // "caixa-<i>"
  readonly x: number;
  readonly z: number;
  readonly epi: TipoEpiComplementar;
  aberta: boolean;
}
```

Regras de transição:
- `aplicarEpi(e, 'perneira', p)` → `perneira = true`;
- `aplicarEpi(e, 'luvas', p)` → `luvas = true`;
- `aplicarEpi(e, 'repelente', p)` → `repelenteRestanteS = p.epi.repelenteS` (`15 s`);
- `avancarEpi(e, dtS)` → decrementa `repelenteRestanteS` e `invulneravelRestanteS` até `0`;
- `sofrerDano(e, p)`:
  - se `invulneravelRestanteS > 0` → `'ignorado'`;
  - senão se `perneira` → `perneira = false`, `invulneravelRestanteS = p.epi.invulneravelS` (`2 s`), devolve `'absorvido'`;
  - senão → devolve `'derrota'`.

## 5. Criaturas e simulação (`src/domain/inimigos/criaturas.ts`)

```ts
type EstadoCriatura = 'ativa' | 'enrolada' | 'rolando' | 'carregada' | 'fugindo' | 'inativa';
type SubestadoCriatura = 'patrulha' | 'pousado' | 'rasante' | 'voltando' | 'espreita' | 'investindo' | 'pausa';

interface Criatura {
  readonly id: string;             // "criatura-<i>"
  readonly tipo: TipoCriatura;
  x: number;
  z: number;
  vx: number;                      // m/s
  vz: number;                      // m/s
  direcao: 1 | -1;
  estado: EstadoCriatura;
  subestado: SubestadoCriatura;
  readonly xOrigem: number;
  readonly zOrigem: number;
  readonly xMin: number | null;
  readonly xMax: number | null;
  tempoEstadoS: number;            // >= 0
  gracaToqueS: number;             // >= 0
  investidasRestantes: number;     // >= 0 (mula-sem-cabeça)
  readonly mirasPerturbadas: Set<number>;
}
```

Transições principais (sem estado de morte — SC-001):
- `ativa` → `enrolada` (`tatu-bola` pisado) | `fugindo` (`quero-quero` pisado, atingida por tatu rolando/carregado,
  Saci atravessado em disparada ou após perturbar mira, mula-sem-cabeça após concluir investidas, ou criatura que
  chega à borda de abismo/frente de colapso);
- `enrolada` → `carregada` (encostou com `luvas` + `correr` segurado) | `rolando` (encostou sem carregar) |
  `fugindo` (`tempoEstadoS >= enroladoS`);
- `carregada` → `rolando` (soltou `correr`) | `fugindo` (chocou-se com outra criatura);
- `rolando` → `enrolada` (pisado após `gracaToqueS`) | `fugindo` (chegou a lacuna/abismo ou frente de colapso);
- `fugindo` → `inativa` (após `1,2 s` de animação de fuga fora do caminho).

## 6. Progresso no Save (`src/domain/progresso/save.ts`, `specs/004-modos-dificuldade/contracts/save.schema.json`)

- `Save.bestiario`: `readonly TipoCriatura[]` (sem duplicatas, ordem de descoberta; padrão `[]`).
- `encontrarCriatura(save, tipo)` → `{ save, nova: boolean }`.
- `normalizarSave` aceita saves antigos sem `bestiario` (normaliza para `[]`) e descarta strings desconhecidas.

## 7. Nivelamento (`src/domain/nivelamento/levantamento.ts`, `trigonometrico.ts`, `caderneta.ts`)

- `Levantamento.perturbarRe()`: se `resultado === null` e `re.perturbacaoMm === 0`, sorteia valor uniforme em
  `regras.erro.perturbacaoPmMm` (`[5, 30] mm`, arredondado a `0,1 mm`), atualiza `this.re` e devolve o erro em mm
  (ou `null` se já estava perturbado/encerrado).
- `LanceTrigonometrico.alertas`: `readonly AlertaLance[]` (`['perturbado']` quando `pontoRe.perturbacaoMm !== 0`).

