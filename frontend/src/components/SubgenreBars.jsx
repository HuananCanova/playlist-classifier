import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { pct, subgenreColors, trackEquiv, useReveal, withAlpha } from "../charts/chartKit.js";

/*
 * A parte incerta: o mesmo tom, mais claro, com um contorno fino na cor cheia.
 * Só a transparência sumia no cartão escuro numa barra larga (rock brasileiro
 * quase todo incerto virava uma mancha cinza); o contorno mantém a forma da
 * barra e a cor do subgênero legíveis.
 */
function unsureStyle(color) {
  if (!color?.startsWith("#")) return { background: color, opacity: 0.5 };
  return { background: withAlpha(color, 0.42), boxShadow: `inset 0 0 0 1px ${withAlpha(color, 0.9)}` };
}

const LIMIT = 12;

/**
 * Barras de subgênero com a parte incerta: cada linha soma as parcelas do
 * blend das faixas, e a parte clara é a que vem de faixas incertas. O nome
 * leva à página do subgênero; a barra seleciona o filtro da tabela de faixas.
 *
 * `bars`: [{ label, confident, unsure }] em faixas-equivalentes. Sem
 * `onSelect`, a barra só mostra (análises antigas não têm blend para filtrar).
 * Cor: `colorFor` (rótulo → cor) vem da página, para cada subgênero ter a
 * mesma cor aqui e no caminho; sem ele, as barras calculam a mesma coisa com
 * `subgenreColors` — as cinco maiores com a cor do subgênero, o resto cinza.
 * `matchesFlow` diz se o caminho dos subgêneros está na tela, para o texto
 * só prometer a correspondência quando ela existe.
 *
 * Números: o principal é a porcentagem, com o mesmo arredondamento da legenda
 * do caminho; ao lado, a soma das parcelas em faixas ("2,6 faixas").
 */
export default function SubgenreBars({
  bars,
  total,
  onSelect = null,
  selected = null,
  colorFor = null,
  matchesFlow = false,
}) {
  const [revealRef, mounted] = useReveal();
  const rows = bars.slice(0, LIMIT);
  const ownColors = useMemo(
    () =>
      subgenreColors(
        [...bars].sort((a, b) => b.confident + b.unsure - (a.confident + a.unsure)).map((b) => b.label),
      ),
    [bars],
  );
  const colorOf = colorFor ?? ownColors;
  const max = Math.max(...rows.map((r) => r.confident + r.unsure), 0.01);
  const hasUnsure = rows.some((r) => r.unsure > 0);

  return (
    <section className="panel" ref={revealRef}>
      <header className="panel-head">
        <h3>Subgêneros</h3>
        <p className="panel-sub">
          Cada faixa divide uma unidade entre os subgêneros que a evidência aponta.
          {matchesFlow && " Mesmas cores e porcentagens do caminho acima."}
          {onSelect && " Clique numa barra para ver as faixas."}
        </p>
      </header>

      <ol className={`bars subbars${mounted ? " is-in" : ""}`}>
        {rows.map((r, i) => {
          const color = colorOf(r.label);
          const value = r.confident + r.unsure;
          const isSelected = selected === r.label;
          const share = pct(value, total);
          const count = trackEquiv(value);
          const text = `${share} da playlist, ${count}`;
          const body = (
            <>
              <span className="bar-track" aria-hidden="true">
                <span
                  className="bar-fill subbar-fill"
                  style={{
                    width: `${(value / max) * 100}%`,
                  }}
                >
                  <span className="subbar-part" style={{ width: `${value ? (r.confident / value) * 100 : 0}%`, background: color }} />
                  <span
                    className="subbar-part subbar-unsure"
                    style={{ width: `${value ? (r.unsure / value) * 100 : 0}%`, ...unsureStyle(color) }}
                  />
                </span>
              </span>
              <span className="bar-value" aria-hidden="true">
                <span className="tabular">{share}</span>
                <span className="bar-share subbar-count tabular">{count}</span>
              </span>
            </>
          );
          return (
            <li key={r.label} className={`bar-row subbar-row${isSelected ? " is-selected" : ""}`} style={{ "--i": i }}>
              <Link className="bar-label subbar-link" to={`/subgenero/${encodeURIComponent(r.label)}`} title={r.label}>
                {r.label}
              </Link>
              {onSelect ? (
                <button
                  type="button"
                  className="subbar-hit"
                  aria-pressed={isSelected}
                  aria-label={`${isSelected ? "Limpar filtro de" : "Filtrar por"} ${r.label}: ${text}`}
                  onClick={() => onSelect(isSelected ? null : r.label)}
                >
                  {body}
                </button>
              ) : (
                <span className="subbar-hit" role="img" aria-label={`${r.label}: ${text}`}>
                  {body}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <p className="panel-foot muted">
        {hasUnsure && "Parte clara e contornada = incerta, de faixas em que a evidência não bastou. "}
        Porcentagens sobre as {total} faixas; ao lado, a soma das parcelas em faixas.
      </p>
    </section>
  );
}
