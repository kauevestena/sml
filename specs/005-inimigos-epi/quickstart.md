# Quickstart: Bestiário brasileiro, pisão, tatu-bola e EPIs como power-ups

**Feature**: `005-inimigos-epi` (requer 001–004)

```bash
npm run dev
```

Abrir `http://localhost:5173/str/`.

| História | Como validar |
|---|---|
| US1 | Abra `?fase=teste-005&modo=speedrun&dificuldade=dificil`. Pule sobre o **quero-quero**: Romário quica e a ave foge voando. Encoste de lado num inimigo sem perneira: Romário perde 1 vida. Abra `?fase=teste-005` (Treinamento) ou Fácil/Médio: nenhum inimigo ou caixa aparece. |
| US2 | Em `teste-005` no Difícil, pise no **tatu-bola**: ele enrola por 8 s. Encoste nele para chutá-lo contra outro inimigo (afugenta) ou na direção da mira de ré (PM perturbado). Abra a caixa de **luvas de raspa**, segure Correr (X/Shift) ao encostar no tatu enrolado para carregá-lo e solte para arremessar. |
| US3 | Deixe o redemoinho do **Saci** alcançar a mira de ré: aparece o aviso didático (Veiga p. 209–210) e o próximo lance sai com alerta `PM perturbado` na caderneta. Reinicie e atravesse o redemoinho em disparada: ele se dissipa. |
| US4 | Abra as caixas de equipamento com o botão de ação (X/Shift): **perneira** absorve 1 dano (2 s piscando invulnerável sem perder vida); **repelente** faz pernilongos e marimbondos fugirem por 15 s. Abra **EPIs e Bestiário** no Título, Mapa ou Pausa nos dois idiomas para ler as fichas NR-6 e as criaturas encontradas. |

```bash
npm test -- inimigos levantamento save
npm run validar-fases
npm run e2e -- inimigos
```

