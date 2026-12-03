import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ColumnChart from "../ColumnChart.jsx";
import styles from "./DecadePanel.module.css";

/** Faixas por década de lançamento, com a nota da faixa mais antiga. */
export default function DecadePanel({ decades, oldestTrack }) {
  // A nota da faixa mais antiga aponta a década dela no gráfico ao lado.
  const [oldestActive, setOldestActive] = useState(false);
  const oldestDecade = oldestTrack ? Math.floor(oldestTrack.year / 10) * 10 : null;

  const decadeData = useMemo(
    () => decades.map((d) => ({ key: d.decade, label: `${String(d.decade).slice(2)}s`, tooltip: `Anos ${d.decade}`, count: d.count })),
    [decades],
  );

  return (
    <section className="panel">
      <header className="panel-head">
        <h3>De que época você ouve</h3>
        <p className="panel-sub">Pelo ano de lançamento do álbum.</p>
      </header>
      <ColumnChart
        data={decadeData}
        ariaLabel="Faixas por década de lançamento"
        highlight={oldestActive ? oldestDecade : null}
        marker={oldestDecade}
      />
      {oldestTrack && (
        <p className="panel-foot muted">
          A mais antiga:{" "}
          {oldestTrack.id ? (
            // Passar o mouse ou focar acende a década dela no gráfico; o clique abre a faixa.
            <Link
              to={`/faixa/${oldestTrack.id}`}
              className={styles.oldestLink}
              onMouseEnter={() => setOldestActive(true)}
              onMouseLeave={() => setOldestActive(false)}
              onFocus={() => setOldestActive(true)}
              onBlur={() => setOldestActive(false)}
            >
              <span className={styles.oldestDot} aria-hidden="true" />
              {oldestTrack.name}
            </Link>
          ) : (
            oldestTrack.name
          )}
          , de {oldestTrack.artists.join(", ")} ({oldestTrack.year}).
        </p>
      )}
    </section>
  );
}
