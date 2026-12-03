---
name: frontend-ui-polish
description: Rules for touching charts, colors or styles in frontend/src — the deterministic subgenre palette (chartKit.js), the shared chart primitives (ChartTooltip, motion.jsx) and the CSS Modules convention. Use before creating or restyling any chart, page section or component.
---

# Frontend UI polish

## 1. Color palette — `src/charts/chartKit.js` is the only source

- Categorical colors come from `SERIES` (6 colors, validated order). Never reorder it, never add a 7th color, never hard-code a hex in a component. Anything past the top series is `NEUTRAL` ("outros", sem tag).
- `SERIES` is mirrored as `--chart-1..6` in `index.css`. Change one, change the other.
- **Subgenres:** color with `subgenreColors(labels, limit = 5)` — pass labels already sorted by size, get back `label → color`. Deterministic: same list → same colors; each label keeps its `subgenreHome(label)` (FNV-1a hash) color unless it would clash (ΔE < 15) with a larger one. Never color by array index.
- **Genres on the profile:** color follows the genre, not the position — build one `label → SERIES[i]` map from the top `TASTE_SERIES` genres and reuse it for every chart on the page (bars, timeline, facet swatch); child tags inherit their parent genre's color.
- The same entity must have the same color in `GenreFlow`, `SubgenreBars`, `SubgenreList` and `TasteTimeline`. When a color pair is close, the label (legend, line callout, bar name) must disambiguate — never color alone.
- Other tokens: `SURFACE`, `GRID`, `INK`, `INK_MUTED`, `withAlpha(hex, a)`, `readToken("--name")` for canvas.

## 2. Shared chart primitives — don't reinvent

- **Tooltip:** `<ChartTooltip x y width>` from `src/charts/ChartTooltip.jsx` (spring-follows the point, flips near the right edge, `.viz-tooltip*` styles). No ad-hoc tooltips in `src/components/`.
- **Motion:** import from `src/charts/motion.jsx` — `EASE`, `SPRING` (positions), `MORPH` (path `d`), `useChartTransition`, `DrawPath`, `TweenPath`, `CountUp`/`CountUpText`, `waitVariants`/`pageVariants` + `HANDOFF_HOLD` (loader → content handoff). Entry tells the data's story; data changes slide; reduced-motion arrives finished.
- **Helpers in chartKit:** `useWidth` + `useReveal` (merge with `useMergedRefs`), `niceMax` for axis tops, `smoothPath` (monotone, no overshoot), `placeCallouts`, `gaussianSmooth`, and formatting via `share`/`pct`/`trackEquiv`/`plural` — never format percentages by hand (non-zero values too small to show read `<0,1%` / `<0,1 faixa`, never `0`).
- **Line labels:** floating labels from `placeCallouts` carry a color dot before the name — pass `keyWidth: CALLOUT_KEY.width` and draw the dot at the box start (see `GenreFlow.jsx`), so a label stays unambiguous where curves cross.
- **Uncertain/secondary segments:** lighter tone of the same color **plus** a thin outline in the full color (`withAlpha`), not opacity alone — opacity alone disappears on the dark card.
- **Method notes:** explain "how to read this chart / how it's counted" with `<InfoTip label="…">texto</InfoTip>` (`src/components/InfoTip.jsx`) next to the panel title — wrap the `h3` in a flex row (see `components/profile/TastePanel.module.css` `.titleTip`). It opens on hover, focus and tap, closes on Esc/outside tap, and is always wired via `aria-describedby`. Don't put that text in the panel footer or in a `title` attribute.
- Axes/legends/swatches use the global `.viz-*` classes (`.viz-axis`, `.viz-swatch`, `.viz-legend-item`).

## 3. CSS Modules convention

- **Do not append to `src/index.css`** (it's ~76 KB). New/refactored component styles go in a colocated `Component.module.css` next to `Component.jsx`; only semantic tokens (top of `index.css`) and genuinely shared primitives (`.panel`, `.hero`, `.stat`, `.coverage-*`, `.cut-*`, `.viz-*`, `.skeleton`, `.btn`) stay global.
- Class names in modules are camelCase (`.avatarEmpty` → `styles.avatarEmpty`). Mix with globals via template strings: ``className={`hero-art ${styles.avatar}`}``.
- When moving a rule out of `index.css`, first grep every `.jsx` for the class: if another page/component uses it, it stays global.
- Keep selectors single-class (+ descendant/pseudo) so specificity matches the original. `index.css` is imported **before** `App` in `main.jsx`, so modules load after the globals and win ties — keep that order.
- Use tokens (`var(--surface)`, `var(--line)`, `var(--ink-2)`, `var(--r-item)`…) — never raw hex except values copied verbatim from the migrated rule.

## 4. Brand

- `public/favicon.svg` is the official icon: browser tab (`index.html`) and navbar (`BrandMark`, which just renders that file — never redraw it inline). `public/app-icon.svg` is the rounded-square app icon. `BrandHero` (`components/brand/BrandMark.jsx`) is the large static version for hero areas (login).
- Brand green is `--green` `#1ed760`; the waves use `SERIES` violet/amber, so the logo and the charts share one palette.

## 5. Size & structure

- Files in `src/pages/` stay under ~300 lines: the page fetches data and lays out sections; sections live in `src/components/<page>/` (e.g. `components/profile/`).
- Loading uses `SoundRibbon` + `AnalysisLoader` (centered wave mesh, clear steps) and hands off to content with `waitVariants`/`pageVariants`.
