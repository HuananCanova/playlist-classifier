# Frontend Guidelines — Playlist Classifier

## Arquitetura & Organização
- **Tokens & Estilos:** Não adicione novas regras ao final de `src/index.css` (já está com ~76KB). Ao refatorar ou criar componentes, extraia estilos para CSS Modules (`Component.module.css`) ou organize tokens semânticos no topo de `index.css`.
- **Padrão Único de Gráficos (`src/charts/`):** Todo gráfico deve consumir helpers, paletas e tooltips de `src/charts/chartKit.js`, `src/charts/motion.jsx` e `src/charts/ChartTooltip.jsx`. Evite criar estilos de eixos/tooltips isolados em `src/components/`.
- **Consistência de Cores por Subgênero:** A paleta de subgêneros definida em `chartKit.js` deve ser determinística e compartilhada entre `GenreFlow.jsx`, `SubgenreBars.jsx`, `SubgenreList.jsx` e `TasteTimeline.jsx`.

## UX & Polimento Visual
- **Loading (`SoundRibbon.jsx` + `AnalysisLoader.jsx`):** Manter a estética de malha de ondas (`SoundRibbon`), garantindo alinhamento ótico centralizado, etapas claras de progresso e transição suave para os gráficos (`motion.jsx`).
- **Tamanho de Componentes:** Nenhum arquivo em `src/pages/` deve ultrapassar ~300 linhas. Se crescer, extrair subcomponentes para `src/components/`.