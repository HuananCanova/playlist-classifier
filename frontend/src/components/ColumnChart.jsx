import React, { useId, useMemo, useState } from "react";
import ChartTooltip from "../charts/ChartTooltip.jsx";
import { SERIES, niceMax, share, useMergedRefs, useReveal, useWidth } from "../charts/chartKit.js";
import { TweenPath } from "../charts/motion.jsx";

const HEIGHT = 190;
const PAD_TOP = 22;
const AXIS_H = 24;
// Vão entre colunas: uma fração da largura de cada uma, com piso e teto — com
// 7 décadas o vão respira, com 60 meses ele não come a coluna inteira.
const GAP_SHARE = 0.22;
const GAP_MIN = 3;
const GAP_MAX = 14;
const RADIUS = 5;
// Uma década com 6 faixas ao lado de uma com 818 teria menos de 1px: some.
// Toda coluna com valor fica pelo menos com esta altura, e o número exato
// está no tooltip — a altura mínima é sinal de "existe", não de quanto.
const MIN_H = 3;

/** Retângulo com só o topo arredondado: a base fica presa na linha de zero. */
function columnPath(x, y, w, h) {
  const r = Math.min(RADIUS, w / 2, h);
  if (h <= 0) return "";
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/**
 * Colunas para uma escala ordenada — décadas, meses. Uma série, uma cor: a
 * altura já mostra o valor, pintar por valor só repetiria a informação.
 *
 * `data`: [{ key, label, tooltip, count, major?, majorLabel? }]. `label` vai no
 * eixo (os rótulos rareiam sozinhos quando não cabem); `tooltip` é o título
 * completo do hover. Quando os rótulos ficariam tão esparsos que "mar." já não
 * diria de que ano é, o eixo passa a mostrar só as colunas `major` (ex.: janeiro)
 * com `majorLabel` (ex.: o ano).
 *
 * `highlight` (uma `key`) destaca uma coluna de fora do gráfico, como se o
 * mouse estivesse nela — ex.: a nota "a mais antiga" apontando a década dela.
 * `marker` põe um ponto sobre a coluna dessa `key`.
 */
export default function ColumnChart({ data, unit = ["faixa", "faixas"], ariaLabel, highlight = null, marker = null }) {
  const [wrapRef, width] = useWidth();
  const [revealRef, shown] = useReveal();
  const plotRef = useMergedRefs(wrapRef, revealRef);
  const uid = useId().replace(/:/g, "");
  const [hoverIndex, setHoverIndex] = useState(null);

  const model = useMemo(() => {
    if (!width || data.length === 0) return null;
    const max = niceMax(Math.max(...data.map((d) => d.count), 1));
    const plotH = HEIGHT - PAD_TOP - AXIS_H;
    const step = width / data.length;
    const gap = Math.min(GAP_MAX, Math.max(GAP_MIN, step * GAP_SHARE));
    const colW = Math.max(step - gap, 1);

    // Um rótulo a cada `every` colunas, para nenhum encostar no vizinho.
    const longest = Math.max(...data.map((d) => d.label.length));
    const every = Math.max(1, Math.ceil((longest * 7 + 10) / step));

    let ticks;
    if (every > 6 && data.some((d) => d.major)) {
      ticks = [];
      let lastX = -Infinity;
      data.forEach((d, i) => {
        const text = d.majorLabel ?? d.label;
        const x = i * step + step / 2;
        if (d.major && x - lastX >= text.length * 7 + 12) {
          ticks.push({ key: d.key, x, text, anchor: i === 0 ? "start" : "middle" });
          lastX = x;
        }
      });
    } else {
      ticks = data
        .map((d, i) => ({ key: d.key, x: i * step + step / 2, text: d.label, anchor: i === 0 && step < 30 ? "start" : "middle", i }))
        .filter((t) => t.i % every === 0);
    }

    let peak = 0;
    data.forEach((d, i) => {
      if (d.count > data[peak].count) peak = i;
    });

    const cols = data.map((d, i) => {
      const h = d.count > 0 ? Math.max(MIN_H, (d.count / max) * plotH) : 0;
      return { ...d, i, x: i * step + gap / 2, w: colW, y: PAD_TOP + plotH - h, h };
    });

    return { max, plotH, step, cols, ticks, peak };
  }, [data, width]);

  if (data.length === 0) {
    return <p className="muted panel-empty">Sem dados suficientes.</p>;
  }

  // O alvo do mouse é a fatia inteira da coluna, não a barra: a década de 6
  // faixas se lê tão fácil quanto a de 818.
  function onMove(e) {
    if (!model) return;
    const r = e.currentTarget.getBoundingClientRect();
    setHoverIndex(Math.min(data.length - 1, Math.max(0, Math.floor((e.clientX - r.left) / model.step))));
  }

  function onKey(e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const cur = hoverIndex ?? -1;
    const next = e.key === "Home" ? 0 : e.key === "End" ? data.length - 1 : cur + (e.key === "ArrowRight" ? 1 : -1);
    setHoverIndex(Math.max(0, Math.min(data.length - 1, next)));
  }

  const total = data.reduce((s, d) => s + d.count, 0);
  const highlightIndex = highlight == null ? null : data.findIndex((d) => d.key === highlight);
  const activeIndex = hoverIndex ?? (highlightIndex >= 0 ? highlightIndex : null);
  const hover = model && activeIndex != null ? model.cols[activeIndex] : null;
  const markerCol = model && marker != null ? model.cols.find((c) => c.key === marker) : null;

  return (
    <div className="colchart-wrap" ref={plotRef}>
      {model && (
        <>
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={ariaLabel}
            className={`colchart${shown ? " is-in" : ""}${hover ? " has-hover" : ""}`}
            tabIndex={0}
            onMouseMove={onMove}
            onMouseLeave={() => setHoverIndex(null)}
            onKeyDown={onKey}
            onBlur={() => setHoverIndex(null)}
          >
            <defs>
              {/* Repouso: o verde da série num degradê contido, igual em todas
                  as colunas — nenhuma parece escolhida. O hover é que acende. */}
              <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={SERIES[0]} stopOpacity={0.78} />
                <stop offset="1" stopColor={SERIES[0]} stopOpacity={0.5} />
              </linearGradient>
            </defs>
            {[0.5, 1].map((f) => (
              <g key={f} className="viz-axis">
                <line
                  x1={0}
                  x2={width}
                  y1={PAD_TOP + model.plotH * (1 - f)}
                  y2={PAD_TOP + model.plotH * (1 - f)}
                  className="colchart-grid"
                />
                <text x={0} y={PAD_TOP + model.plotH * (1 - f) - 5}>
                  {Math.round(model.max * f).toLocaleString("pt-BR")}
                </text>
              </g>
            ))}

            {model.cols.map((c) => (
              <TweenPath
                key={c.key}
                d={columnPath(c.x, c.y, c.w, c.h)}
                fill={hover?.i === c.i ? SERIES[0] : `url(#${uid}-fill)`}
                className={`colchart-col${hover?.i === c.i ? " is-hover" : ""}`}
                style={{ opacity: hover && hover.i !== c.i ? 0.4 : 1, "--i": Math.min(c.i, 40) }}
              />
            ))}

            {markerCol && markerCol.h > 0 && (
              <circle
                cx={markerCol.x + markerCol.w / 2}
                cy={markerCol.y - 7}
                r={3}
                className={`colchart-marker${hover?.i === markerCol.i ? " is-hover" : ""}`}
                aria-hidden="true"
              />
            )}

            <line x1={0} x2={width} y1={PAD_TOP + model.plotH} y2={PAD_TOP + model.plotH} className="viz-baseline" />

            {/* Rótulo direto só no pico: o resto fica no hover. */}
            {model.cols[model.peak].count > 0 && !hover && (
              <text
                x={Math.min(Math.max(model.cols[model.peak].x + model.cols[model.peak].w / 2, 14), width - 14)}
                y={model.cols[model.peak].y - 6}
                textAnchor="middle"
                className="colchart-peak"
              >
                {model.cols[model.peak].count.toLocaleString("pt-BR")}
              </text>
            )}

            <g className="viz-axis" transform={`translate(0, ${HEIGHT - 6})`}>
              {model.ticks.map((t) => (
                <text key={t.key} x={t.anchor === "start" ? t.x - model.step / 2 : t.x} textAnchor={t.anchor}>
                  {t.text}
                </text>
              ))}
            </g>
          </svg>

          <ChartTooltip
            visible={hover != null}
            x={hover ? hover.x + hover.w / 2 : 0}
            // O cartão é centrado no ponto: numa coluna baixa ele desceria por
            // cima do eixo e do que vem embaixo do gráfico (a nota da faixa mais
            // antiga, que é justamente quem acende a coluna). Fica acima da base.
            y={hover ? Math.min(Math.max(hover.y, PAD_TOP + 20), PAD_TOP + model.plotH - 58) : 0}
            width={width}
          >
            {hover && (
              <>
                <span className="viz-tooltip-kicker">{hover.tooltip ?? hover.label}</span>
                <span className="viz-tooltip-title">
                  {hover.count.toLocaleString("pt-BR")} {hover.count === 1 ? unit[0] : unit[1]}
                </span>
                {total > 0 && <span className="viz-tooltip-sub">{share(hover.count / total)} do total</span>}
                {markerCol && hover.i === markerCol.i && (
                  <span className="viz-tooltip-sub colchart-tip-marker">● a faixa mais antiga é daqui</span>
                )}
              </>
            )}
          </ChartTooltip>
        </>
      )}
    </div>
  );
}
