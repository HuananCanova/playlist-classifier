import React from "react";
import { Link } from "react-router-dom";

/*
 * As faixas mais fora do radar. Os estilos (.cut-*) ficam globais: a página
 * de subgênero e a lista de subgêneros usam a mesma linha.
 */
export default function DeepCuts({ tracks }) {
  return (
    <section className="panel">
      <header className="panel-head">
        <h3>Seus garimpos</h3>
        <p className="panel-sub">
          As faixas mais fora do radar que você guardou: as de menor popularidade no Spotify, entre as suas.
        </p>
      </header>
      <ol className="cut-list">
        {tracks.map((t) => (
          <li key={t.id}>
            <Link to={`/faixa/${t.id}`} className="cut-row">
              {t.image ? <img src={t.image} alt="" loading="lazy" /> : <span className="cut-art-empty" aria-hidden="true" />}
              <span className="cut-text">
                <span className="cut-name">{t.name}</span>
                <span className="cut-sub">
                  {t.artists.join(", ")}
                  {t.genre && <span className="cut-genre">{t.genre}</span>}
                </span>
              </span>
              <span className="cut-score" title="Popularidade no Spotify, de 0 a 100">
                <span className="tabular">{t.popularity}</span>
                <span className="cut-score-unit">/100</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
