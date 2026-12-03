import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { decimal, effective, nf } from "./format.js";
import styles from "./PlaylistTable.module.css";

const COLUMNS = [
  { key: "name", label: "Playlist", numeric: false },
  { key: "tracks", label: "Faixas", numeric: true },
  { key: "artists", label: "Artistas", numeric: true },
  { key: "genre_diversity", label: "Variedade", numeric: true, title: "Número efetivo de gêneros" },
];

export default function PlaylistTable({ rows, partial }) {
  const [sort, setSort] = useState({ key: "tracks", dir: -1 });

  const sorted = useMemo(() => {
    const out = [...rows];
    out.sort((a, b) => {
      const va = a[sort.key];
      const vb = b[sort.key];
      if (typeof va === "string") return va.localeCompare(vb, "pt-BR") * sort.dir;
      return ((va ?? 0) - (vb ?? 0)) * sort.dir;
    });
    return out;
  }, [rows, sort]);

  // Destaques só entre playlists com faixas suficientes para a variedade dizer algo.
  const eligible = rows.filter((r) => r.tracks >= 10 && r.top_genre);
  const eclectic = eligible.reduce((a, b) => (b.genre_diversity > (a?.genre_diversity ?? -1) ? b : a), null);
  const focused = eligible.reduce((a, b) => (b.genre_diversity < (a?.genre_diversity ?? Infinity) ? b : a), null);

  return (
    <section className="panel">
      <header className="panel-head">
        <h3>Cada playlist é um lado seu</h3>
        <p className="panel-sub">
          {eclectic && focused && eclectic.id !== focused.id ? (
            <>
              A mais eclética é <b>{eclectic.name}</b> ({effective(eclectic.genre_diversity)} gêneros efetivos); a mais
              focada é <b>{focused.name}</b>, quase toda {focused.top_genre}.
            </>
          ) : (
            "Clique no título de uma coluna para ordenar."
          )}
          {partial && " Playlists ainda não analisadas entram conforme a varredura avança."}
        </p>
      </header>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              {COLUMNS.map((c) => (
                <th
                  key={c.key}
                  className={c.numeric ? styles.num : undefined}
                  aria-sort={sort.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
                >
                  <button
                    type="button"
                    title={c.title}
                    onClick={() =>
                      setSort((s) => (s.key === c.key ? { key: c.key, dir: -s.dir } : { key: c.key, dir: c.numeric ? -1 : 1 }))
                    }
                  >
                    {c.label}
                    {sort.key === c.key && <span aria-hidden="true">{sort.dir === 1 ? " ↑" : " ↓"}</span>}
                  </button>
                </th>
              ))}
              <th>Gênero principal</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link to={`/playlists/${r.id}`} className={styles.cellName}>
                    {r.image ? <img src={r.image} alt="" loading="lazy" /> : <span className={styles.artEmpty} aria-hidden="true" />}
                    <span>{r.name}</span>
                  </Link>
                </td>
                <td className={styles.num}>{nf.format(r.tracks)}</td>
                <td className={styles.num}>{nf.format(r.artists)}</td>
                <td className={styles.num}>{r.top_genre ? decimal(r.genre_diversity) : "—"}</td>
                <td className={styles.genre}>{r.top_genre ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
