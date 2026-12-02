import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { NEUTRAL, SERIES, pct, plural, useReveal } from "../charts/chartKit.js";
import { CountUp, CountUpText, SPRING } from "../charts/motion.jsx";

/**
 * Barras horizontais: a forma certa para comparar muitas categorias de nome
 * longo. Desenhadas em HTML — o rótulo nunca é cortado por um eixo de largura
 * fixa, e cada linha é um alvo de hover inteiro, não só a barra.
 *
 * `colorFor(label)` deixa a página amarrar a cor à entidade (o mesmo gênero
 * tem a mesma cor aqui e no fluxo de gêneros). Sem ele, uma série só, uma
 * cor só: pintar por valor repetiria o que o comprimento já mostra.
 *
 * `detailFor(row)` troca a porcentagem por outro texto curto (ex.: "em 4
 * playlists"), e `foot` substitui a nota de rodapé — `null` a esconde.
 * `shareOf` diz ao leitor de tela de onde é a porcentagem ("do acervo").
 *
 * `hrefFor(row)` devolve um destino para a linha (ou null): a linha inteira vira
 * link, com cursor e uma seta que aparece no hover — só as linhas que levam a
 * algum lugar dizem que são clicáveis. `thin` usa barras finas sobre um trilho
 * apagado, para painéis em que a barra é apoio e não o assunto.
 */
export default function DistributionBarChart({
  data,
  title,
  subtitle,
  total,
  limit = 10,
  unit = ["música", "músicas"],
  colorFor = null,
  detailFor = null,
  foot = undefined,
  shareOf = "da playlist",
  hrefFor = null,
  thin = false,
}) {
  const [revealRef, mounted] = useReveal();
  const [hovered, setHovered] = useState(null);

  const top = data.slice(0, limit);
  const rest = data.slice(limit);
  const restTotal = rest.reduce((sum, d) => sum + d.count, 0);
  const rows =
    restTotal > 0
      ? [...top, { label: `${rest.length} outros`, count: restTotal, isRest: true }]
      : top;
  const max = Math.max(...rows.map((r) => r.count), 1);

  return (
    <section className="panel" ref={revealRef}>
      <header className="panel-head">
        <h3>{title}</h3>
        {subtitle && <p className="panel-sub">{subtitle}</p>}
      </header>

      {rows.length === 0 ? (
        <p className="muted panel-empty">Sem dados suficientes.</p>
      ) : (
        <ol
          className={`bars${detailFor ? " bars-detail" : ""}${thin ? " bars-thin" : ""}${hrefFor ? " bars-linkable" : ""}${hovered != null ? " has-hover" : ""}${mounted ? " is-in" : ""}`}
          onMouseLeave={() => setHovered(null)}
        >
          {rows.map((r, i) => {
            const color = r.isRest ? NEUTRAL : colorFor ? colorFor(r.label) : SERIES[0];
            const share = detailFor ? (r.isRest ? null : detailFor(r)) : total ? pct(r.count, total) : null;
            const href = hrefFor && !r.isRest ? hrefFor(r) : null;
            const label = `${r.label}: ${plural(r.count, unit[0], unit[1])}${share ? `, ${share}${detailFor ? "" : ` ${shareOf}`}` : ""}`;
            return (
              // `layout`: se o ranking mudar, as linhas deslizam para o novo lugar.
              <motion.li
                layout="position"
                transition={SPRING}
                key={r.label}
                className={`bar-row${hovered === i ? " is-hover" : ""}${href ? " is-link" : ""}`}
                style={{ "--i": i }}
                onMouseEnter={() => setHovered(i)}
                // Com link, o foco é dele (um ponto de parada por linha, não dois);
                // o onFocus do React sobe do link até aqui.
                tabIndex={href ? undefined : 0}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
                aria-label={href ? undefined : label}
              >
                {/* O link cobre a linha inteira por cima; o conteúdo continua no grid. */}
                {href && <Link className="bar-hit" to={href} aria-label={`${label}. Abrir ${r.label}`} />}
                <span className="bar-label" title={r.label}>
                  {r.label}
                </span>
                <span className="bar-track" aria-hidden="true">
                  <span className="bar-fill" style={{ width: `${(r.count / max) * 100}%`, background: color }} />
                </span>
                <span className="bar-value" aria-hidden="true">
                  <span className="tabular">
                    <CountUp value={r.count} start={mounted} />
                  </span>
                  {share && (
                    <span className="bar-share tabular">
                      <CountUpText text={share} start={mounted} />
                    </span>
                  )}
                  {hrefFor && (
                    <span className="bar-go" aria-hidden="true">
                      {href ? "›" : ""}
                    </span>
                  )}
                </span>
              </motion.li>
            );
          })}
        </ol>
      )}

      {foot !== undefined ? (
        foot && <p className="panel-foot muted">{foot}</p>
      ) : total > 0 && rows.length > 0 && (
        <p className="panel-foot muted">
          Porcentagens sobre as {total} faixas. Uma faixa pode ter mais de uma tag, então a soma
          passa de 100%.
        </p>
      )}
    </section>
  );
}
